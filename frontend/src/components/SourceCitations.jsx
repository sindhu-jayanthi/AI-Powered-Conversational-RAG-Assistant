import { useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import { getFileBadge } from '../utils/formatters';

export default function SourceCitations({ sources = [], defaultExpanded = true }) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-3.5 pt-3 border-t border-slate-200/80">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 hover:text-indigo-700 transition-colors py-0.5 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-indigo-600" />
          <span>Source References ({sources.length})</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
          <span>{isExpanded ? 'Hide' : 'Show'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {isExpanded && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {sources.map((src, index) => {
            const fileName = src.file_name || 'Unknown';
            const badge = getFileBadge(fileName);
            const hasPage = src.page !== null && src.page !== undefined;
            const pageText = hasPage ? `Page ${src.page}` : 'Full document';

            return (
              <div
                key={`${fileName}-${src.page ?? 'full'}-${index}`}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 shadow-xs text-xs"
              >
                <span
                  className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border}`}
                >
                  {badge.label}
                </span>
                <span
                  className="font-medium text-slate-800 max-w-[220px] truncate"
                  title={fileName}
                >
                  {fileName}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-indigo-700 font-medium bg-indigo-50 px-1.5 py-0.5 rounded">
                  {pageText}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
