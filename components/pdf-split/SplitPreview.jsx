'use client';

import { useState } from 'react';
import { AlertTriangle, FileArchive, FileText, Info, Eye } from 'lucide-react';
import PageThumb from './PageThumb';
import PartPreviewModal from './PartPreviewModal';

const MAX_CARDS = 24;

/** "1, 2, 3, 7, 9, 10" → "1–3, 7, 9–10" (truncated for long, scattered selections). */
function formatPages(pages) {
  const runs = [];
  for (const p of pages) {
    const last = runs[runs.length - 1];
    if (last && p === last[1] + 1) last[1] = p;
    else runs.push([p, p]);
  }
  const text = runs.slice(0, 4).map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  return runs.length > 4 ? `${text}, …` : text;
}

function statusText(plan) {
  if (!plan) return '';
  if (!plan.ok) return plan.message;
  if (!plan.parts) return 'Page count unavailable — the exact output will be determined on upload.';
  if (plan.isZip) return `This will create ${plan.parts.length} files in a ZIP.`;
  const n = plan.parts[0].pageCount;
  return `This will create 1 PDF with ${n} page${n !== 1 ? 's' : ''}.`;
}

export default function SplitPreview({ plan, doc }) {
  return (
    <>
      {/* Always-mounted, text-only live region: announces the outcome without reading out every card */}
      <p className="sr-only" aria-live="polite">{statusText(plan)}</p>
      {plan && <PreviewBody plan={plan} doc={doc} />}
    </>
  );
}

function PreviewBody({ plan, doc }) {
  const [openName, setOpenName] = useState(null);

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
  const shown = parts.slice(0, MAX_CARDS);
  const hidden = parts.length - shown.length;
  const SummaryIcon = isZip ? FileArchive : FileText;
  // A part that no longer exists in the current plan closes the dialog
  const openPart = openName ? parts.find((p) => p.name === openName) : null;

  return (
    <div className="rounded-xl px-3 py-3 space-y-3" style={{ background: 'var(--bg-tertiary)' }}>
      <div className="flex items-center gap-2 flex-wrap">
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
        {doc && (
          <span className="text-[11px] ml-auto" style={{ color: 'var(--text-tertiary)' }}>
            Click a file to preview its pages
          </span>
        )}
      </div>

      <ul className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}>
        {shown.map((part, index) => (
          <li key={part.name}>
            <PartCard part={part} index={index} doc={doc} onOpen={() => setOpenName(part.name)} />
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
          + {hidden} more file{hidden !== 1 ? 's' : ''} not shown
        </p>
      )}

      {openPart && doc && (
        <PartPreviewModal part={openPart} doc={doc} onClose={() => setOpenName(null)} />
      )}
    </div>
  );
}

// Cards are ~120–160 CSS px wide; render sharp on high-density screens without overdoing it
const thumbWidth =
  typeof window !== 'undefined' && window.devicePixelRatio > 2 ? 400 : 320;

function PartCard({ part, index, doc, onOpen }) {
  const stacked = part.pageCount > 1;
  const label = `Preview ${part.name}, ${part.pageCount} page${part.pageCount !== 1 ? 's' : ''}: pages ${formatPages(part.pages)}`;

  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!doc}
      aria-label={label}
      title={part.name}
      className="group w-full text-left rounded-xl border p-2 transition-all disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', outlineColor: 'var(--accent)' }}
      onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.borderColor = 'var(--accent)'; }}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      {/* Thumbnail — a paper "stack" behind it signals a multi-page file */}
      {/* Constant offset room keeps single- and multi-page cards aligned */}
      <div className="relative" style={{ marginRight: 6, marginBottom: 6 }}>
        {stacked && (
          <>
            <div
              className="absolute inset-0 rounded-md border"
              style={{ transform: 'translate(6px, 6px)', background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            />
            <div
              className="absolute inset-0 rounded-md border"
              style={{ transform: 'translate(3px, 3px)', background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            />
          </>
        )}
        <div className="relative rounded-md border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <PageThumb doc={doc} pageNumber={part.pages[0]} width={thumbWidth} alt="" />

          {/* Order badge */}
          <div
            className="absolute top-1.5 left-1.5 min-w-[20px] h-5 px-1 rounded flex items-center justify-center text-[10px] font-bold"
            style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
          >
            {index + 1}
          </div>

          {/* Page count chip */}
          <div
            className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-medium"
            style={{ background: 'rgba(0,0,0,0.55)', color: '#fff', backdropFilter: 'blur(4px)' }}
          >
            {part.pageCount}p
          </div>

          {/* Hover affordance */}
          {doc && (
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: 'rgba(0,0,0,0.25)' }}>
              <Eye size={18} color="#fff" strokeWidth={2} />
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] font-medium truncate mt-2" style={{ color: 'var(--text-primary)' }}>
        {part.name}
      </p>
      <p className="text-[10px] truncate" style={{ color: 'var(--text-tertiary)' }}>
        p. {formatPages(part.pages)}
      </p>
    </button>
  );
}
