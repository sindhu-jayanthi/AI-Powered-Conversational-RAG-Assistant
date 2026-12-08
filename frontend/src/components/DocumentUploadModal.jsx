import { useRef, useState } from 'react';
import { Check, FileText, Loader2, Upload, X } from 'lucide-react';
import { getFileBadge } from '../utils/formatters';

const SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt'];

function hasSupportedExtension(fileName = '') {
  const lower = fileName.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export default function DocumentUploadModal({
  isOpen,
  activeDocument,
  onUploadFile,
  onClose,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const isUploading = activeDocument.status === 'uploading';
  const modalTitle =
    activeDocument.status === 'indexed' ? 'Change Active Document' : 'Upload Document';

  const handleSelectedFile = (file) => {
    if (!file || isUploading) return;
    setLocalError('');

    if (!hasSupportedExtension(file.name)) {
      setLocalError(`"${file.name}" is not supported. Only PDF, TXT and DOCX files are supported.`);
      return;
    }

    if (file.size === 0) {
      setLocalError(`"${file.name}" is empty. Please choose a valid document.`);
      return;
    }

    onUploadFile(file);
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      handleSelectedFile(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleSelectedFile(file);
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    setLocalError('');
    onClose();
  };

  const badge = getFileBadge(activeDocument.fileName);
  const displayError = localError || (activeDocument.status === 'error' ? activeDocument.errorMessage : '');

  return (
    <div
      className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="upload-modal-title" className="text-sm font-semibold text-slate-900">
                {modalTitle}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Active document persists across all chat sessions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            aria-label="Close upload modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {/* Drag & Drop Zone */}
          <div
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isUploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
              isUploading
                ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-70'
                : isDragging
                ? 'border-indigo-500 bg-indigo-50/50 cursor-pointer'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/80 cursor-pointer'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-2.5">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Drag &amp; drop a file here, or{' '}
              <span className="text-indigo-600 underline underline-offset-2">browse</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports one active document at a time across all chats
            </p>

            {/* Supported Format Indicators */}
            <div className="mt-3.5 flex items-center justify-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                PDF
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-medium">
                DOCX
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                TXT
              </span>
            </div>
          </div>

          {/* 4 Upload States */}
          {displayError ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-2">
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <X className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-rose-900">
                    Upload or indexing failed
                  </p>
                  <p className="text-xs text-rose-800 mt-0.5">{displayError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalError('');
                      fileInputRef.current?.click();
                    }}
                    className="mt-2 inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-rose-200 hover:bg-rose-100 text-xs font-medium text-rose-700 transition-colors cursor-pointer"
                  >
                    Try another file
                  </button>
                </div>
              </div>
            </div>
          ) : activeDocument.status === 'uploading' ? (
            <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border} text-xs shrink-0`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-xs font-semibold text-indigo-950 truncate">
                    {activeDocument.fileName}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 shrink-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {activeDocument.phase === 'indexing'
                    ? 'Indexing...'
                    : `${activeDocument.progress ?? 0}%`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-indigo-100 rounded-full overflow-hidden">
                {activeDocument.phase === 'indexing' ? (
                  <div className="indeterminate-bar h-full w-2/5 bg-indigo-600 rounded-full" />
                ) : (
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-150"
                    style={{ width: `${activeDocument.progress ?? 10}%` }}
                  />
                )}
              </div>
              <p className="text-xs text-indigo-800">
                {activeDocument.phase === 'indexing'
                  ? 'Parsing pages, splitting into chunks, and saving embeddings in ChromaDB...'
                  : 'Uploading file to backend...'}
              </p>
            </div>
          ) : activeDocument.status === 'indexed' ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-1.5">
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-emerald-900">
                    {activeDocument.message || 'Document successfully indexed'}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-emerald-800">
                    <span
                      className={`px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text} border ${badge.border}`}
                    >
                      {badge.label}
                    </span>
                    <span className="font-medium">{activeDocument.fileName}</span>
                    {activeDocument.totalChunks > 0 && (
                      <span>&middot; {activeDocument.totalChunks} chunks ready in ChromaDB</span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-700 mt-1">
                    This document stays active across all new and existing chats until changed.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-200/70 text-slate-500 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800">No document added</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a PDF, DOCX, or TXT file above to index it for your conversations.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
          >
            {activeDocument.status === 'indexed' ? 'Continue to Chat' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
