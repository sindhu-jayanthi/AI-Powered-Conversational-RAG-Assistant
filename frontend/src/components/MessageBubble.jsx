import { AlertCircle, Lightbulb } from 'lucide-react';
import { renderFormattedText } from '../utils/formatters';
import SourceCitations from './SourceCitations';

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
        <Lightbulb className="w-4 h-4" />
      </div>
      <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-xs inline-flex items-center gap-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="typing-dot w-2 h-2 rounded-full bg-indigo-500" />
          <span className="typing-dot w-2 h-2 rounded-full bg-indigo-500" />
          <span className="typing-dot w-2 h-2 rounded-full bg-indigo-500" />
        </div>
        <span className="text-xs font-medium text-slate-500">
          Retrieving context &amp; generating answer...
        </span>
      </div>
    </div>
  );
}

export default function MessageBubble({ message, isLatestAi }) {
  if (message.role === 'human') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%] bg-indigo-600 text-white px-4 py-3 rounded-2xl rounded-br-sm shadow-xs text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0 bg-rose-50 border border-rose-200 rounded-2xl rounded-tl-sm px-4 py-3.5 text-sm text-rose-900">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
        <Lightbulb className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0 bg-slate-50 border border-slate-200/90 rounded-2xl rounded-tl-sm px-4 py-3.5 shadow-xs">
        <div className="text-sm text-slate-800 leading-relaxed">
          {renderFormattedText(message.content)}
        </div>
        {!message.insufficientContext && (
          <SourceCitations sources={message.sources} defaultExpanded={Boolean(isLatestAi)} />
        )}
      </div>
    </div>
  );
}
