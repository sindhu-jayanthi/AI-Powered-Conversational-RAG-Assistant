import React from 'react';

export function getFileBadge(fileName = '') {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return {
      label: 'PDF',
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
    };
  }
  if (lower.endsWith('.docx')) {
    return {
      label: 'DOCX',
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-200',
    };
  }
  return {
    label: 'TXT',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
  };
}

export function formatSessionDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays > 1 && diffDays < 7) {
    return `${diffDays} days ago`;
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function renderInlineFormatting(text, keyPrefix) {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-indigo-700 font-mono text-xs"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function renderFormattedText(content = '') {
  const paragraphs = content.split(/\n\n+/);

  return paragraphs.map((para, pIndex) => {
    const lines = para.split('\n');
    return (
      <p key={`p-${pIndex}`} className={pIndex > 0 ? 'mt-2.5' : ''}>
        {lines.map((line, lIndex) => (
          <React.Fragment key={`l-${pIndex}-${lIndex}`}>
            {lIndex > 0 && <br />}
            {renderInlineFormatting(line, `${pIndex}-${lIndex}`)}
          </React.Fragment>
        ))}
      </p>
    );
  });
}
