'use client';

import { AlertTriangle, FileArchive, FileText, Info } from 'lucide-react';

const MAX_ROWS = 20;

export default function SplitPreview({ plan }) {
  return (
    <div aria-live="polite">
      {plan && <PreviewBody plan={plan} />}
    </div>
  );
}

function PreviewBody({ plan }) {
  if (!plan.ok) {
    return (
      <div id="split-validation" className="flex items-center gap-1.5 text-xs" style={{ color: '#b45309' }}>
        <AlertTriangle size={12} strokeWidth={2} className="flex-shrink-0" style={{ color: '#f59e0b' }} />
        {plan.message}
      </div>
    );
  }

  if (!plan.parts) {
    return (
      <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <Info size={12} strokeWidth={2} className="flex-shrink-0" />
        Page count unavailable — the exact output will be determined on upload.
      </div>
    );
  }

  const { parts, isZip } = plan;
  const totalPages = parts.reduce((acc, p) => acc + p.pageCount, 0);
  const shown = parts.slice(0, MAX_ROWS);
  const hidden = parts.length - shown.length;
  const SummaryIcon = isZip ? FileArchive : FileText;

  return (
    <div className="rounded-lg px-3 py-2.5 space-y-2" style={{ background: 'var(--bg-tertiary)' }}>
      <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <SummaryIcon size={13} strokeWidth={1.75} className="flex-shrink-0" style={{ color: 'var(--accent)' }} />
        {isZip ? (
          <span>
            This will create <strong style={{ color: 'var(--text-primary)' }}>{parts.length} files</strong> (ZIP)
          </span>
        ) : (
          <span>
            This will create <strong style={{ color: 'var(--text-primary)' }}>1 PDF</strong> · {totalPages} page
            {totalPages !== 1 ? 's' : ''}
          </span>
        )}
      </p>

      <ul className="text-[11px] font-mono space-y-0.5 max-h-48 overflow-y-auto">
        {shown.map((part) => (
          <li key={part.name} className="flex items-center gap-2">
            <span className="truncate" style={{ color: 'var(--text-primary)' }} title={part.name}>
              {part.name}
            </span>
            <span className="flex-shrink-0" style={{ color: 'var(--text-tertiary)' }}>
              — {part.pageCount} page{part.pageCount !== 1 ? 's' : ''}
            </span>
          </li>
        ))}
        {hidden > 0 && (
          <li style={{ color: 'var(--text-tertiary)' }}>+ {hidden} more</li>
        )}
      </ul>
    </div>
  );
}
