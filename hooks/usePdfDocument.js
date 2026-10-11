'use client';

import { useEffect, useState } from 'react';
import { loadPdfjs } from '@/lib/pdfjs';

/**
 * Load a PDF File with pdfjs once and keep the document for page rendering.
 *
 * Returns { doc, pageCount, loading, error }. Everything is tagged with the file
 * it was loaded for, so a newly selected file never sees the previous document.
 * The document is destroyed when the file changes or the component unmounts.
 */
export function usePdfDocument(file) {
  const [state, setState] = useState({ file: null, doc: null, error: false });

  useEffect(() => {
    if (!file) return;

    let cancelled = false;
    let task = null;

    (async () => {
      try {
        const pdfjs = await loadPdfjs();
        const data = await file.arrayBuffer();
        if (cancelled) return;
        task = pdfjs.getDocument({ data });
        const doc = await task.promise;
        if (!cancelled) setState({ file, doc, error: false });
      } catch {
        if (!cancelled) setState({ file, doc: null, error: true });
      }
    })();

    return () => {
      cancelled = true;
      if (task) task.destroy(); // also destroys the loaded document
    };
  }, [file]);

  const current = !!file && state.file === file;
  return {
    doc: current ? state.doc : null,
    pageCount: current && state.doc ? state.doc.numPages : null,
    loading: !!file && !current,
    error: current && state.error,
  };
}
