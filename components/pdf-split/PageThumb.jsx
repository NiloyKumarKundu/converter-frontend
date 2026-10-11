'use client';

import { useEffect, useRef, useState } from 'react';
import { File as FileIcon } from 'lucide-react';
import { renderPageThumbnail } from '@/lib/pdfjs';

/** Nearest scrolling ancestor — IntersectionObserver's rootMargin only applies against an explicit root. */
function scrollParent(el) {
  let node = el.parentElement;
  while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
  return node;
}

/**
 * One PDF page, rendered lazily (only once scrolled near the viewport) and
 * letterboxed into an A4-ratio box so landscape/rotated pages read correctly.
 * `width` is the render width in device pixels — use ~2× the CSS width.
 */
export default function PageThumb({ doc, pageNumber, width = 240, alt, className = '', rounded = 'rounded-md' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState(null); // { doc, key, url } | { doc, key, error }
  const key = `${pageNumber}@${width}`;

  // Keep tracking visibility until this page has rendered, so a page that is
  // scrolled past before its turn drops out of the render queue again.
  const done = !!(result && result.doc === doc && result.key === key);

  useEffect(() => {
    const el = ref.current;
    if (!el || done) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries[entries.length - 1].isIntersecting),
      { root: scrollParent(el), rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [done]);

  useEffect(() => {
    if (!doc || !visible || done) return;
    const ctrl = new AbortController();
    renderPageThumbnail(doc, pageNumber, width, ctrl.signal)
      .then((r) => { if (!ctrl.signal.aborted) setResult({ doc, key, url: r.url }); })
      .catch(() => { if (!ctrl.signal.aborted) setResult({ doc, key, error: true }); });
    return () => ctrl.abort();
  }, [doc, pageNumber, width, visible, key, done]);

  // Ignore a result that belongs to a previous document or page
  const current = result && result.doc === doc && result.key === key ? result : null;
  const failed = !doc || current?.error;

  return (
    <div
      ref={ref}
      className={`relative w-full overflow-hidden ${rounded} ${className}`}
      style={{ paddingTop: '141.4%', background: 'var(--bg-tertiary)' }}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        {current?.url ? (
          <img
            src={current.url}
            alt={alt ?? `Page ${pageNumber}`}
            className="max-w-full max-h-full object-contain shadow-sm"
            draggable={false}
          />
        ) : failed ? (
          <FileIcon size={22} strokeWidth={1.25} style={{ color: 'var(--text-tertiary)' }} aria-hidden="true" />
        ) : (
          <div className="w-full h-full animate-pulse" style={{ background: 'var(--bg-tertiary)' }} />
        )}
      </div>
    </div>
  );
}
