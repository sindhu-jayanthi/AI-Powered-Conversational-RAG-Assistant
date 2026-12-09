import { useCallback, useEffect, useRef, useState } from 'react';
import ChatWindow from './components/ChatWindow';
import DocumentUploadModal from './components/DocumentUploadModal';
import MessageInput from './components/MessageInput';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';
import {
  createSession,
  fetchSessionMessages,
  fetchSessions,
  sendChatQuestion,
  uploadDocument,
} from './services/api';

const ACTIVE_DOC_STORAGE_KEY = 'rag_active_document_v1';
const SELECTED_SESSION_STORAGE_KEY = 'rag_selected_session_id_v1';
const SOURCES_CACHE_KEY = 'rag_message_sources_v1';

const EMPTY_DOCUMENT = {
  status: 'none',
  fileName: '',
  storedFileName: '',
  documentId: '',
  totalChunks: 0,
  progress: 0,
  phase: 'idle',
  message: '',
  errorMessage: '',
};

const INITIAL_UPLOAD_STATE = {
  ...EMPTY_DOCUMENT,
  status: 'idle',
};

const INSUFFICIENT_CONTEXT_PATTERNS = [
  /\bi\s+(?:do\s+not|don't)\s+have\s+(?:enough|sufficient)\s+information\b/i,
  /\b(?:do\s+not|don't)\s+have\s+(?:enough|sufficient)\s+information\s+in\s+the\s+provided\s+context\b/i,
  /\b(?:not\s+enough|insufficient)\s+information\s+in\s+the\s+provided\s+context\b/i,
  /\bnot\s+available\s+in\s+the\s+provided\s+context\b/i,
  /\bprovided\s+context\s+does\s+not\s+(?:contain|include|provide|mention|have)\b/i,
  /\bno\s+information\s+(?:available\s+|found\s+)?in\s+the\s+provided\s+context\b/i,
  /\b(?:cannot|can't|unable\s+to)\s+answer\s+(?:this|that|the)\s+question\s+(?:based\s+on|from|using)\s+the\s+provided\s+context\b/i,
];

function isInsufficientContextAnswer(answer = '') {
  if (typeof answer !== 'string' || !answer.trim()) return false;
  return INSUFFICIENT_CONTEXT_PATTERNS.some((pattern) => pattern.test(answer));
}

function hasDocumentFields(record) {
  if (!record || typeof record !== 'object') return false;
  return (
    'document_id' in record ||
    'document_filename' in record ||
    'document_name' in record ||
    'file_name' in record ||
    'filename' in record ||
    'original_filename' in record ||
    'document' in record
  );
}

function extractDocumentFromRecord(record) {
  if (!record || typeof record !== 'object') return null;

  const nestedDoc = record.document && typeof record.document === 'object' ? record.document : null;

  const documentId =
    record.document_id ??
    nestedDoc?.document_id ??
    nestedDoc?.id ??
    '';

  const fileName =
    record.original_filename ??
    nestedDoc?.original_filename ??
    record.document_name ??
    nestedDoc?.document_name ??
    record.document_filename ??
    nestedDoc?.document_filename ??
    record.file_name ??
    nestedDoc?.file_name ??
    record.filename ??
    nestedDoc?.filename ??
    '';

  if (!fileName) {
    return null;
  }

  return {
    ...EMPTY_DOCUMENT,
    status: 'indexed',
    fileName: String(fileName),
    documentId: documentId ? String(documentId) : '',
  };
}

function dedupeSessions(sessionList = []) {
  const seen = new Set();
  const result = [];
  for (const session of sessionList) {
    if (!session?.session_id || seen.has(session.session_id)) continue;
    seen.add(session.session_id);
    result.push(session);
  }
  return result;
}

function normalizeSessionList(sessionList = [], sessionDocsMap = {}) {
  const uniqueSessions = dedupeSessions(sessionList);
  for (const session of uniqueSessions) {
    if (hasDocumentFields(session)) {
      const doc = extractDocumentFromRecord(session);
      if (doc) {
        sessionDocsMap[session.session_id] = doc;
      } else {
        delete sessionDocsMap[session.session_id];
      }
    }
  }
  return uniqueSessions;
}

function resolveSessionDocument(session, sessionDocsMap = {}) {
  if (!session) return EMPTY_DOCUMENT;
  if (hasDocumentFields(session)) {
    return extractDocumentFromRecord(session) || EMPTY_DOCUMENT;
  }
  return sessionDocsMap[session.session_id] || EMPTY_DOCUMENT;
}

function loadStoredDocument() {
  try {
    const raw = localStorage.getItem(ACTIVE_DOC_STORAGE_KEY);
    if (!raw) return EMPTY_DOCUMENT;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.status === 'indexed' && parsed.fileName) {
      return { ...EMPTY_DOCUMENT, ...parsed };
    }
    return EMPTY_DOCUMENT;
  } catch {
    return EMPTY_DOCUMENT;
  }
}

function saveStoredDocument(doc) {
  try {
    if (doc.status === 'indexed' && doc.fileName) {
      localStorage.setItem(
        ACTIVE_DOC_STORAGE_KEY,
        JSON.stringify({
          status: 'indexed',
          fileName: doc.fileName,
          storedFileName: doc.storedFileName || '',
          documentId: doc.documentId || '',
          totalChunks: doc.totalChunks || 0,
          message: doc.message || '',
        })
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

function loadCachedSources() {
  try {
    const raw = localStorage.getItem(SOURCES_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveCachedSources(sessionId, messageIndex, sources) {
  if (!sessionId || !Array.isArray(sources) || sources.length === 0) return;
  try {
    const cache = loadCachedSources();
    cache[sessionId] = cache[sessionId] || {};
    cache[sessionId][String(messageIndex)] = sources;
    localStorage.setItem(SOURCES_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage errors
  }
}

function loadStoredSessionId() {
  try {
    return localStorage.getItem(SELECTED_SESSION_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function saveStoredSessionId(sessionId) {
  if (!sessionId) return;
  try {
    localStorage.setItem(SELECTED_SESSION_STORAGE_KEY, String(sessionId));
  } catch {
    // Ignore storage errors
  }
}

function clearStoredSessionId() {
  try {
    localStorage.removeItem(SELECTED_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [activeDocument, setActiveDocument] = useState(loadStoredDocument);
  const [uploadState, setUploadState] = useState(INITIAL_UPLOAD_STATE);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [selectedSessionDocument, setSelectedSessionDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => window.innerWidth < 768);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [chatError, setChatError] = useState('');

  const isSendingRef = useRef(false);
  const latestSessionRequestRef = useRef(0);
  const sessionDocsRef = useRef({});

  const displayedDocument = activeSessionId
    ? selectedSessionDocument || EMPTY_DOCUMENT
    : activeDocument;

  const modalDocument =
    uploadState.status !== 'idle' ? uploadState : displayedDocument;

  const refreshSessions = useCallback(async () => {
    const data = await fetchSessions();
    const list = normalizeSessionList(data.sessions || [], sessionDocsRef.current);
    setSessions(list);
    return list;
  }, []);

  const loadMessagesForSession = useCallback(async (sessionId, requestId) => {
    setIsLoadingMessages(true);
    setChatError('');
    try {
      const data = await fetchSessionMessages(sessionId);
      if (requestId !== latestSessionRequestRef.current) return;

      const cachedForSession = loadCachedSources()[sessionId] || {};
      const loadedMessages = (data.messages || []).map((msg, idx) => {
        const isInsufficientContext =
          msg.role === 'ai' &&
          (msg.status === 'insufficient_context' ||
            msg.insufficient_context === true ||
            isInsufficientContextAnswer(msg.content));
        return {
          role: msg.role,
          content: msg.content,
          insufficientContext: isInsufficientContext,
          sources: isInsufficientContext
            ? []
            : Array.isArray(msg.sources) && msg.sources.length > 0
            ? msg.sources
            : cachedForSession[String(idx)] || [],
        };
      });
      setMessages(loadedMessages);

      if (hasDocumentFields(data)) {
        const docFromMessages = extractDocumentFromRecord(data) || EMPTY_DOCUMENT;
        setSelectedSessionDocument(docFromMessages);
        if (docFromMessages.status === 'indexed') {
          sessionDocsRef.current[sessionId] = docFromMessages;
        } else {
          delete sessionDocsRef.current[sessionId];
        }
        setSessions((prev) =>
          prev.map((session) =>
            session.session_id === sessionId
              ? {
                  ...session,
                  ...(data.title ? { title: data.title } : {}),
                  document_id: data.document_id ?? (docFromMessages.documentId || null),
                  document_name: data.document_name ?? (docFromMessages.fileName || null),
                }
              : session
          )
        );
      }
    } catch (error) {
      if (requestId !== latestSessionRequestRef.current) return;
      setChatError(error.message || 'Unable to load conversation messages.');
      setMessages([]);
    } finally {
      if (requestId === latestSessionRequestRef.current) {
        setIsLoadingMessages(false);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function init() {
      setIsLoadingSessions(true);
      try {
        const data = await fetchSessions();
        if (!isMounted) return;
        const list = normalizeSessionList(data.sessions || [], sessionDocsRef.current);
        setSessions(list);

        if (list.length > 0) {
          const storedSessionId = loadStoredSessionId();
          const initialSession =
            (storedSessionId && list.find((s) => s.session_id === storedSessionId)) ||
            list[0];
          const requestId = ++latestSessionRequestRef.current;
          saveStoredSessionId(initialSession.session_id);
          setActiveSessionId(initialSession.session_id);
          setSelectedSessionDocument(
            resolveSessionDocument(initialSession, sessionDocsRef.current)
          );
          await loadMessagesForSession(initialSession.session_id, requestId);
        } else {
          clearStoredSessionId();
        }
      } catch (error) {
        if (isMounted) {
          setChatError(error.message || 'Unable to connect to the backend API.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingSessions(false);
        }
      }
    }

    init();
    return () => {
      isMounted = false;
    };
  }, [loadMessagesForSession]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsSidebarCollapsed(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNewChat = () => {
    if (isGenerating || isCreatingSession || isSendingRef.current) return;
    latestSessionRequestRef.current += 1;
    clearStoredSessionId();
    setChatError('');
    setIsLoadingMessages(false);
    setActiveSessionId(null);
    setSelectedSessionDocument(null);
    setMessages([]);
    if (window.innerWidth < 768) setIsSidebarCollapsed(true);
  };

  const handleSelectSession = async (sessionId) => {
    if (
      isGenerating ||
      isCreatingSession ||
      isSendingRef.current ||
      sessionId === activeSessionId
    ) {
      if (window.innerWidth < 768) setIsSidebarCollapsed(true);
      return;
    }

    const requestId = ++latestSessionRequestRef.current;
    const targetSession = sessions.find((s) => s.session_id === sessionId);
    saveStoredSessionId(sessionId);
    setActiveSessionId(sessionId);
    setSelectedSessionDocument(
      resolveSessionDocument(targetSession, sessionDocsRef.current)
    );
    if (window.innerWidth < 768) setIsSidebarCollapsed(true);
    await loadMessagesForSession(sessionId, requestId);
  };

  const handleUploadFile = async (file) => {
    setChatError('');
    setUploadState({
      ...EMPTY_DOCUMENT,
      status: 'uploading',
      fileName: file.name,
      progress: 0,
      phase: 'uploading',
    });

    try {
      const response = await uploadDocument(file, {
        onProgress: (percent) => {
          setUploadState((prev) => ({
            ...prev,
            progress: percent,
          }));
        },
        onPhaseChange: (phase) => {
          setUploadState((prev) => ({
            ...prev,
            phase,
          }));
        },
      });

      const documentId =
        response?.document_id ||
        response?.result?.document_id ||
        '';
      const fileName =
        response?.original_filename ||
        response?.filename ||
        response?.file_name ||
        response?.result?.original_filename ||
        response?.result?.file_name ||
        file.name;

      const uploadedDoc = {
        ...EMPTY_DOCUMENT,
        status: 'indexed',
        fileName: String(fileName),
        storedFileName: response?.result?.file_name || '',
        documentId: documentId ? String(documentId) : '',
        totalChunks: response?.result?.total_chunks || 0,
        progress: 100,
        phase: 'done',
        message:
          response?.result?.message ||
          response?.message ||
          'Document successfully indexed in ChromaDB',
      };

      setActiveDocument(uploadedDoc);
      saveStoredDocument(uploadedDoc);
      setUploadState(uploadedDoc);

      // Open a genuinely new blank conversation in frontend state (session created on first message)
      latestSessionRequestRef.current += 1;
      clearStoredSessionId();
      setIsLoadingMessages(false);
      setActiveSessionId(null);
      setSelectedSessionDocument(null);
      setMessages([]);
    } catch (error) {
      setUploadState({
        ...EMPTY_DOCUMENT,
        status: 'error',
        fileName: file.name,
        errorMessage: error.message || 'Document processing failed.',
      });
    }
  };

  const handleSendMessage = async (question) => {
    if (isSendingRef.current || isGenerating || isCreatingSession) return;
    isSendingRef.current = true;
    setChatError('');

    const docForNewSession = activeDocument;
    const isNewConversation = !activeSessionId;
    const currentMessageCount = messages.length;
    let targetSessionId = activeSessionId;
    let sessionCreatedNow = false;

    try {
      if (isNewConversation) {
        setIsCreatingSession(true);
        setIsGenerating(true);

        if (
          docForNewSession.status !== 'indexed' ||
          !docForNewSession.documentId ||
          !docForNewSession.fileName
        ) {
          throw new Error('Please upload and index a document first.');
        }

        const created = await createSession({
          documentId: docForNewSession.documentId,
          documentName: docForNewSession.fileName,
        });

        targetSessionId = created.session_id;
        sessionCreatedNow = true;

        const rawCreatedDoc = hasDocumentFields(created)
          ? extractDocumentFromRecord(created) || EMPTY_DOCUMENT
          : docForNewSession.status === 'indexed'
          ? docForNewSession
          : EMPTY_DOCUMENT;

        const createdDoc =
          rawCreatedDoc.status === 'indexed' &&
          docForNewSession.status === 'indexed' &&
          docForNewSession.fileName &&
          docForNewSession.storedFileName &&
          rawCreatedDoc.fileName === docForNewSession.storedFileName &&
          docForNewSession.fileName !== docForNewSession.storedFileName
            ? { ...rawCreatedDoc, fileName: docForNewSession.fileName }
            : rawCreatedDoc;

        if (createdDoc.status === 'indexed') {
          sessionDocsRef.current[targetSessionId] = createdDoc;
        }

        const newSession = {
          ...created,
          session_id: targetSessionId,
          title: created.title || 'New Chat',
          created_at: created.created_at || new Date().toISOString(),
          ...(createdDoc.status === 'indexed'
            ? {
                document_id: created.document_id ?? (createdDoc.documentId || null),
                document_name: created.document_name ?? createdDoc.fileName,
              }
            : {}),
        };

        latestSessionRequestRef.current += 1;
        saveStoredSessionId(targetSessionId);
        setActiveSessionId(targetSessionId);
        setSelectedSessionDocument(createdDoc);
        setSessions((prev) => dedupeSessions([newSession, ...prev]));
        setIsCreatingSession(false);
      } else {
        setIsGenerating(true);
      }

      const userMsg = { role: 'human', content: question };
      const aiMessageIndex = currentMessageCount + 1;
      setMessages((prev) => [...prev, userMsg]);

      try {
        const response = await sendChatQuestion({
          sessionId: targetSessionId,
          question,
        });

        const responseDoc = hasDocumentFields(response)
          ? extractDocumentFromRecord(response) || EMPTY_DOCUMENT
          : null;

        if (responseDoc) {
          setSelectedSessionDocument(responseDoc);
          if (responseDoc.status === 'indexed') {
            sessionDocsRef.current[targetSessionId] = responseDoc;
          } else {
            delete sessionDocsRef.current[targetSessionId];
          }
        }

        if (response.title || responseDoc) {
          setSessions((prev) =>
            prev.map((session) =>
              session.session_id === targetSessionId
                ? {
                    ...session,
                    ...(response.title ? { title: response.title } : {}),
                    ...(responseDoc
                      ? {
                          document_id: response.document_id ?? (responseDoc.documentId || null),
                          document_name: response.document_name ?? (responseDoc.fileName || null),
                        }
                      : {}),
                  }
                : session
            )
          );
        }

        const hasEmptySources =
          !Array.isArray(response.sources) || response.sources.length === 0;
        const isInsufficientContext =
          hasEmptySources ||
          response.status === 'insufficient_context' ||
          response.insufficient_context === true ||
          isInsufficientContextAnswer(response.answer);

        const sources =
          !isInsufficientContext && Array.isArray(response.sources)
            ? response.sources
            : [];
        saveCachedSources(targetSessionId, aiMessageIndex, sources);

        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            content: response.answer || '',
            sources,
            insufficientContext: isInsufficientContext,
          },
        ]);
      } catch (error) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            content: error.message || 'Unable to process your question.',
            isError: true,
          },
        ]);
      }

      if (sessionCreatedNow) {
        try {
          await refreshSessions();
        } catch {
          // Keep optimistically added session if refresh fails transiently
        }
      }
    } catch (error) {
      setChatError(error.message || 'Unable to create a chat session.');
    } finally {
      isSendingRef.current = false;
      setIsCreatingSession(false);
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-white text-slate-900 antialiased h-screen flex flex-col overflow-hidden">
      <TopHeader
        activeDocument={displayedDocument}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        onOpenUploadModal={() => {
          setUploadState(INITIAL_UPLOAD_STATE);
          setIsUploadModalOpen(true);
        }}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          isCollapsed={isSidebarCollapsed}
          isLoadingSessions={isLoadingSessions}
          isCreatingSession={isCreatingSession}
          isGenerating={isGenerating}
          onNewChat={handleNewChat}
          onSelectSession={handleSelectSession}
          onCloseMobile={() => setIsSidebarCollapsed(true)}
        />

        <main className="flex-1 flex flex-col bg-white min-w-0 min-h-0 overflow-hidden relative">
          <ChatWindow
            activeSessionId={activeSessionId}
            messages={messages}
            activeDocument={displayedDocument}
            isLoadingMessages={isLoadingMessages}
            isGenerating={isGenerating}
            errorMessage={chatError}
            onOpenUploadModal={() => {
              setUploadState(INITIAL_UPLOAD_STATE);
              setIsUploadModalOpen(true);
            }}
          />

          <MessageInput
            activeDocument={displayedDocument}
            hasActiveSession={Boolean(activeSessionId)}
            isGenerating={isGenerating || isCreatingSession}
            onSendMessage={handleSendMessage}
            onOpenUploadModal={() => {
              setUploadState(INITIAL_UPLOAD_STATE);
              setIsUploadModalOpen(true);
            }}
            onMissingSessionDocument={() => {
              setChatError(
                'This conversation does not have an associated document. Upload a document or start a New Chat to ask questions.'
              );
            }}
          />
        </main>
      </div>

      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        activeDocument={modalDocument}
        onUploadFile={handleUploadFile}
        onClose={() => {
          if (uploadState.status !== 'uploading') {
            setIsUploadModalOpen(false);
            setUploadState(INITIAL_UPLOAD_STATE);
          }
        }}
      />
    </div>
  );
}
