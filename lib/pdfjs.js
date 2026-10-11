// Shared pdfjs-dist loader + page rendering helpers (client-side only).

let workerConfigured = false;

/** Lazily import pdfjs-dist and point it at the CDN worker (once). */
export async function loadPdfjs() {
  const pdfjs = await import('pdfjs-dist');
  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
    workerConfigured = true;
  }
  return pdfjs;
}

// Per-document render cache and queue. WeakMaps let a destroyed document's
// thumbnails be garbage-collected along with it.
const caches = new WeakMap(); // doc → Map<"page@width", Promise<{ url, aspect }>>
const queues = new WeakMap(); // doc → tail of the render queue

async function renderOnce(doc, pageNumber, width) {
  const page = await doc.getPage(pageNumber);
  try {
    // getViewport applies the page's own /Rotate, so rotated pages preview as they will print
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    // White background (PDFs with transparent bg look odd otherwise)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    return { url: canvas.toDataURL('image/jpeg', 0.85), aspect: viewport.height / viewport.width };
  } finally {
    page.cleanup();
  }
}

/**
 * Render one page to a JPEG data URL at the given pixel width.
 * Results are cached per document; renders run one at a time so a large
 * preview never floods the worker or blocks the UI.
 */
export function renderPageThumbnail(doc, pageNumber, width) {
  let cache = caches.get(doc);
  if (!cache) {
    cache = new Map();
    caches.set(doc, cache);
  }
  const key = `${pageNumber}@${width}`;
  if (!cache.has(key)) {
    const tail = queues.get(doc) || Promise.resolve();
    const job = tail.then(() => renderOnce(doc, pageNumber, width));
    queues.set(doc, job.catch(() => {}));
    job.catch(() => cache.delete(key)); // allow a retry after a failure
    cache.set(key, job);
  }
  return cache.get(key);
}
