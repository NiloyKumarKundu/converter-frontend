'use client';

import { useEffect, useRef, useState } from 'react';
import { File } from 'lucide-react';
import { renderPageThumbnail } from '@/lib/pdfjs';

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

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!doc || !visible) return;
    let cancelled = false;
    renderPageThumbnail(doc, pageNumber, width)
      .then((r) => { if (!cancelled) setResult({ doc, key, url: r.url }); })
      .catch(() => { if (!cancelled) setResult({ doc, key, error: true }); });
    return () => { cancelled = true; };
  }, [doc, pageNumber, width, visible, key]);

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
          <File size={22} strokeWidth={1.25} style={{ color: 'var(--text-tertiary)' }} aria-hidden="true" />
        ) : (
          <div className="w-full h-full animate-pulse" style={{ background: 'var(--bg-tertiary)' }} />
        )}
      </div>
    </div>
  );
}
