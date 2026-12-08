import { MessageSquare, Upload } from 'lucide-react';
import { getFileBadge } from '../utils/formatters';

export default function WelcomeScreen({ activeDocument, onOpenUploadModal }) {
  if (activeDocument.status !== 'indexed') {
    return (
      <div className="py-14 sm:py-24 flex flex-col items-center text-center max-w-xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-5 shadow-xs">
          <Upload className="w-7 h-7" />
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
          No document added
        </h2>
        <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
          Welcome to <span className="font-medium text-slate-800">AI-Powered Conversational RAG Assistant</span>. Upload a PDF, DOCX, or TXT document to start a conversation. Once uploaded, your document remains active across chats until you change it.
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Document (PDF, DOCX, TXT)</span>
          </button>
        </div>
      </div>
    );
  }

  const badge = getFileBadge(activeDocument.fileName);

  return (
    <div className="py-16 sm:py-24 flex flex-col items-center text-center max-w-xl mx-auto">
      <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mb-5 shadow-xs">
        <MessageSquare className="w-7 h-7" />
      </div>
      <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
        How can I help with your document?
      </h2>
      <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
        Your active document stays loaded across new chats. Type your question below to get grounded answers with expandable source references.
      </p>

      <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span className="text-slate-500">Active document:</span>
        <span
          className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border}`}
        >
          {badge.label}
        </span>
        <span className="font-semibold text-slate-800">{activeDocument.fileName}</span>
      </div>
    </div>
  );
}
