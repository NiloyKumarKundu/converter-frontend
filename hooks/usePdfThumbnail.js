'use client';

import { useEffect, useState } from 'react';

let workerConfigured = false;

export function usePdfThumbnail(file) {
  // Results are tagged with the file they belong to, so a newly selected file never
  // shows the previous file's thumbnail or page count (not even for one render).
  const [thumb, setThumb] = useState({ file: null, dataUrl: null });
  const [counted, setCounted] = useState({ file: null, pageCount: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!file) return;

    let cancelled = false;
    setLoading(true);
    setError(false);

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');

        if (!workerConfigured) {
          pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
          workerConfigured = true;
        }

        const buffer = await file.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buffer }).promise;

        if (cancelled) return;
        setCounted({ file, pageCount: doc.numPages });

        const page = await doc.getPage(1);

        // Render at a fixed width so all thumbnails are the same size
        const THUMB_WIDTH = 320;
        const viewport = page.getViewport({ scale: 1 });
        const scale = THUMB_WIDTH / viewport.width;
        const scaled = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = scaled.width;
        canvas.height = scaled.height;

        const ctx = canvas.getContext('2d');
        // White background (PDFs with transparent bg look odd otherwise)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport: scaled }).promise;

        if (!cancelled) {
          setThumb({ file, dataUrl: canvas.toDataURL('image/jpeg', 0.88) });
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file]);

  const dataUrl = file && thumb.file === file ? thumb.dataUrl : null;
  // null = unknown (loading, failed, or not yet counted for this file)
  const pageCount = file && counted.file === file ? counted.pageCount : null;

  return { dataUrl, pageCount, loading, error };
}
