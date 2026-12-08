import { useEffect, useRef } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import MessageBubble, { TypingIndicator } from './MessageBubble';
import WelcomeScreen from './WelcomeScreen';

export default function ChatWindow({
  activeSessionId,
  messages,
  activeDocument,
  isLoadingMessages,
  isGenerating,
  errorMessage,
  onOpenUploadModal,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || isLoadingMessages) return;

    const scrollToBottom = () => {
      el.scrollTop = el.scrollHeight;
    };

    scrollToBottom();
    const frameId = requestAnimationFrame(scrollToBottom);
    return () => cancelAnimationFrame(frameId);
  }, [activeSessionId, messages, isGenerating, isLoadingMessages]);

  let latestAiIndex = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'ai' && !messages[i].isError) {
      latestAiIndex = i;
      break;
    }
  }

  return (
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto light-scroll px-4 sm:px-8 py-6">
      <div className="max-w-3xl mx-auto">
        {errorMessage && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoadingMessages ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <span className="text-xs font-medium">Loading conversation history...</span>
          </div>
        ) : messages.length === 0 && !isGenerating ? (
          <WelcomeScreen
            activeDocument={activeDocument}
            onOpenUploadModal={onOpenUploadModal}
          />
        ) : (
          <div className="space-y-6">
            {messages.map((message, index) => (
              <MessageBubble
                key={`${message.role}-${index}`}
                message={message}
                isLatestAi={index === latestAiIndex}
              />
            ))}
            {isGenerating && <TypingIndicator />}
          </div>
        )}
      </div>
    </div>
  );
}
