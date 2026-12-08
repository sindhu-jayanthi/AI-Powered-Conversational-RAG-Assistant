import { useRef, useState } from 'react';
import { ArrowRight, Paperclip } from 'lucide-react';

export default function MessageInput({
  activeDocument,
  hasActiveSession = false,
  isGenerating,
  onSendMessage,
  onOpenUploadModal,
  onMissingSessionDocument,
}) {
  const [question, setQuestion] = useState('');
  const textareaRef = useRef(null);

  const resizeTextarea = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const handleChange = (event) => {
    setQuestion(event.target.value);
    resizeTextarea(event.target);
  };

  const submitQuestion = () => {
    const trimmed = question.trim();
    if (!trimmed || isGenerating) return;

    if (activeDocument.status !== 'indexed') {
      if (hasActiveSession && typeof onMissingSessionDocument === 'function') {
        onMissingSessionDocument();
        return;
      }
      onOpenUploadModal();
      return;
    }

    onSendMessage(trimmed);
    setQuestion('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitQuestion();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitQuestion();
    }
  };

  const placeholder =
    activeDocument.status === 'indexed'
      ? `Ask a question about ${activeDocument.fileName}...`
      : 'Upload a document first to ask questions...';

  const statusHint =
    activeDocument.status === 'indexed'
      ? `Active doc: ${activeDocument.fileName}`
      : activeDocument.status === 'uploading'
      ? `Indexing ${activeDocument.fileName}...`
      : activeDocument.status === 'error'
      ? 'Document indexing failed — please re-upload'
      : 'No document added';

  return (
    <div className="border-t border-slate-200 bg-white px-4 sm:px-8 py-3.5 shrink-0">
      <div className="max-w-3xl mx-auto space-y-1.5">
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 bg-slate-50 border border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 rounded-2xl p-2 shadow-xs transition-all"
        >
          <button
            type="button"
            onClick={onOpenUploadModal}
            title="Upload or change active document"
            aria-label="Upload or change active document"
            className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-white transition-colors shrink-0 cursor-pointer"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={question}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isGenerating}
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 resize-none focus:outline-none py-2 px-1 max-h-32 leading-relaxed disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isGenerating || !question.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-medium shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <span>Send</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
          <span>Enter to send &middot; Shift+Enter for new line</span>
          <span className="text-slate-500">{statusHint}</span>
        </div>
      </div>
    </div>
  );
}
