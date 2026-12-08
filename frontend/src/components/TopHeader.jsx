import { BookOpen, Loader2, PanelLeft, Upload } from 'lucide-react';
import { getFileBadge } from '../utils/formatters';

export default function TopHeader({ activeDocument, onToggleSidebar, onOpenUploadModal }) {
  const badge = getFileBadge(activeDocument.fileName);

  return (
    <header className="h-14 px-3 sm:px-5 border-b border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Sidebar Toggle + App Logo & Name */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          title="Toggle sidebar"
          aria-label="Toggle sidebar"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
        >
          <PanelLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <BookOpen className="w-4 h-4" />
          </div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
            AI-Powered Conversational RAG Assistant
          </h1>
        </div>
      </div>

      {/* Right: Single Active Document Status + Upload / Change Document Button */}
      <div className="flex items-center gap-2 shrink-0 max-w-[60%]">
        {activeDocument.status === 'none' && (
          <>
            <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="font-medium whitespace-nowrap">No document added</span>
            </div>
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </>
        )}

        {activeDocument.status === 'uploading' && (
          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs max-w-full">
            <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin shrink-0" />
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border} shrink-0`}
            >
              {badge.label}
            </span>
            <span className="font-medium text-indigo-900 truncate max-w-[110px] sm:max-w-[200px]">
              {activeDocument.fileName}
            </span>
            <span className="text-indigo-700 whitespace-nowrap hidden sm:inline">
              {activeDocument.phase === 'indexing' ? 'Indexing...' : `Uploading ${activeDocument.progress ?? 0}%`}
            </span>
          </div>
        )}

        {activeDocument.status === 'error' && (
          <>
            <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="font-medium whitespace-nowrap">Indexing failed</span>
            </div>
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </>
        )}

        {activeDocument.status === 'indexed' && (
          <>
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs max-w-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Indexed" />
              <span
                className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border} shrink-0`}
              >
                {badge.label}
              </span>
              <span
                className="font-medium text-slate-800 truncate max-w-[100px] sm:max-w-[200px]"
                title={activeDocument.fileName}
              >
                {activeDocument.fileName}
              </span>
              <span className="text-emerald-700 font-medium whitespace-nowrap hidden md:inline">
                &middot; Indexed
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-indigo-300 text-xs font-medium text-slate-700 hover:text-indigo-700 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Change Document</span>
              <span className="sm:hidden">Change</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
