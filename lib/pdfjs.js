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

// Per-document render cache and scheduler. WeakMaps let a destroyed document's
// thumbnails be garbage-collected along with it.
const caches = new WeakMap(); // doc → Map<"page@width", entry>
const schedulers = new WeakMap(); // doc → { jobs: entry[], running: boolean }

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

// One render at a time, newest request first: whatever is on screen right now
// wins over pages that were requested earlier and may already be scrolled past.
async function pump(sched) {
  if (sched.running) return;
  sched.running = true;
  while (sched.jobs.length) {
    const job = sched.jobs.pop();
    if (job.cancelled) continue;
    job.started = true;
    try {
      job.resolve(await job.run());
    } catch (err) {
      job.reject(err);
    }
  }
  sched.running = false;
}

/**
 * Render one page to a JPEG data URL at the given pixel width.
 *
 * Results are cached per document. Aborting `signal` drops a render that has
 * not started yet once no other caller still wants it, so pages scrolled past
 * quickly never clog the queue.
 */
export function renderPageThumbnail(doc, pageNumber, width, signal) {
  let cache = caches.get(doc);
  if (!cache) {
    cache = new Map();
    caches.set(doc, cache);
  }
  const key = `${pageNumber}@${width}`;

  let entry = cache.get(key);
  if (!entry || entry.cancelled) {
    const created = { refs: 0, started: false, cancelled: false, run: () => renderOnce(doc, pageNumber, width) };
    created.promise = new Promise((resolve, reject) => {
      created.resolve = resolve;
      created.reject = reject;
    });
    // A failed or cancelled render leaves the cache so it can be retried
    created.promise.catch(() => { if (cache.get(key) === created) cache.delete(key); });
    cache.set(key, created);

    let sched = schedulers.get(doc);
    if (!sched) {
      sched = { jobs: [], running: false };
      schedulers.set(doc, sched);
    }
    sched.jobs.push(created);
    pump(sched);
    entry = created;
  }

  const job = entry;
  job.refs++;
  signal?.addEventListener('abort', () => {
    job.refs--;
    if (job.refs === 0 && !job.started && !job.cancelled) {
      job.cancelled = true;
      // Evict now (not in a later microtask) so an immediate re-request schedules a fresh render
      if (cache.get(key) === job) cache.delete(key);
      job.reject(new DOMException('Render no longer needed', 'AbortError'));
    }
  }, { once: true });
  return job.promise;
}
