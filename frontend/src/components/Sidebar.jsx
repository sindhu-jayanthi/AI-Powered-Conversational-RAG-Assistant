import { MessageSquare, Plus } from 'lucide-react';
import { formatSessionDate } from '../utils/formatters';

export default function Sidebar({
  sessions,
  activeSessionId,
  isCollapsed,
  isLoadingSessions,
  isCreatingSession,
  isGenerating,
  onNewChat,
  onSelectSession,
  onCloseMobile,
}) {
  return (
    <>
      {/* Mobile Backdrop */}
      {!isCollapsed && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 top-14 bg-slate-900/30 z-20 md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-72 shrink-0 bg-slate-50 border-r border-slate-200 flex flex-col min-h-0 overflow-hidden transition-all duration-200 z-30 md:h-full ${
          isCollapsed
            ? 'hidden'
            : 'fixed top-14 bottom-0 left-0 md:static md:flex'
        }`}
      >
        {/* New Chat Button (never resets uploaded document) */}
        <div className="p-3.5 border-b border-slate-200/80 shrink-0">
          <button
            type="button"
            onClick={onNewChat}
            disabled={isCreatingSession || isGenerating}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isCreatingSession ? 'Creating Chat...' : 'New Chat'}</span>
          </button>
        </div>

        {/* Chat History List */}
        <div className="flex-1 min-h-0 overflow-y-auto light-scroll p-3">
          <div className="px-2 pb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Chat History
            </span>
            <span className="text-xs text-slate-400">{sessions.length}</span>
          </div>

          {isLoadingSessions ? (
            <div className="px-2 py-4 space-y-2">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-12 rounded-xl bg-slate-200/60 animate-pulse" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500">
              No conversations yet. Start a new chat or ask a question below.
            </p>
          ) : (
            <ul className="space-y-1">
              {sessions.map((session) => {
                const isActive = session.session_id === activeSessionId;
                return (
                  <li key={session.session_id}>
                    <button
                      type="button"
                      onClick={() => onSelectSession(session.session_id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white text-indigo-700 border border-indigo-200 shadow-xs font-medium'
                          : 'text-slate-700 hover:bg-slate-200/60 border border-transparent'
                      }`}
                    >
                      <MessageSquare
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isActive ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs truncate ${
                            isActive ? 'text-indigo-900 font-semibold' : 'text-slate-700'
                          }`}
                          title={session.title}
                        >
                          {session.title || 'New Chat'}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatSessionDate(session.created_at) || 'Active'}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
