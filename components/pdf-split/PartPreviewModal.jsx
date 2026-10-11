'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FileText, X } from 'lucide-react';
import PageThumb from './PageThumb';

/** Full page-by-page preview of one planned output file. */
export default function PartPreviewModal({ part, doc, onClose }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);

  // Focus the close button on open, restore focus to the opener on close
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  // Escape closes; Tab stays inside the dialog
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault(); // keep the browser from moving focus to <body> after we restore it
        onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="part-preview-title"
        className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl border overflow-hidden"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', boxShadow: '0 20px 50px rgba(0,0,0,0.3)' }}
      >
        {/* Header */}
        <div
          className="flex items-center gap-3 px-5 py-3 border-b flex-shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <FileText size={16} strokeWidth={1.75} className="flex-shrink-0" style={{ color: 'var(--accent)' }} />
          <div className="flex-1 min-w-0">
            <h2
              id="part-preview-title"
              className="text-sm font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
              title={part.name}
            >
              {part.name}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {part.pageCount} page{part.pageCount !== 1 ? 's' : ''} · numbers show the page in the original PDF
            </p>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            aria-label="Close preview"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Pages */}
        {/* Focusable so keyboard users can scroll it (PageUp/PageDown/arrows) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Pages"
          className="overflow-y-auto p-5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
          style={{ outlineColor: 'var(--accent)' }}
        >
          <ol className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
            {part.pages.map((pageNumber, i) => (
              <li key={`${pageNumber}-${i}`} className="space-y-1.5">
                <div className="border rounded-lg p-1.5" style={{ borderColor: 'var(--border)' }}>
                  <PageThumb doc={doc} pageNumber={pageNumber} width={320} alt="" />
                </div>
                <p className="text-[11px] text-center" style={{ color: 'var(--text-secondary)' }}>
                  Page {pageNumber}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>,
    document.body
  );
}
