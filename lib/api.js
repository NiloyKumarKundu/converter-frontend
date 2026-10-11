const API_BASE =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8000/api/v1';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = data.detail;
    // Backend returns detail as { code, message } object
    if (detail && typeof detail === 'object') {
      const err = new Error(detail.message || `Request failed with status ${res.status}`);
      err.code = detail.code;
      err.status = res.status;
      throw err;
    }
    const err = new Error(typeof detail === 'string' ? detail : `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

export async function checkHealth() {
  const res = await request('/health');
  return res.json();
}

export async function mergePdfs(files) {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  const res = await request('/pdf-merge/merge', { method: 'POST', body: form });
  // Read headers before consuming the body stream
  const totalPages = parseInt(res.headers.get('X-Merge-Total-Pages') || '0', 10);
  const blob = await res.blob();
  const downloadUrl = URL.createObjectURL(blob);
  // fileCount: use files.length directly — we know what we sent,
  // and it's more reliable than the CORS-exposed header.
  return { blob, downloadUrl, totalPages, fileCount: files.length };
}

/**
 * Convert images to PDF.
 *
 * mode = 'combined' → returns { blob, downloadUrl, pageCount, fileCount }
 *                      (single application/pdf download)
 *
 * mode = 'individual' → returns { blob, downloadUrl, fileCount }
 *                       (application/zip when fileCount > 1, application/pdf when fileCount === 1)
 */
export async function convertImagesToPdf(files, mode) {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));

  const endpoint = mode === 'combined'
    ? '/image-to-pdf/convert/combined'
    : '/image-to-pdf/convert/individual';

  const res = await request(endpoint, { method: 'POST', body: form });

  const fileCount = parseInt(res.headers.get('X-Convert-File-Count') || String(files.length), 10);
  const pageCount = parseInt(res.headers.get('X-Convert-Page-Count') || '0', 10);
  const blob = await res.blob();
  const downloadUrl = URL.createObjectURL(blob);

  return { blob, downloadUrl, fileCount, pageCount };
}

/**
 * Compress a PDF down to a target size (in bytes).
 *
 * Returns { blob, downloadUrl, originalSize, outputSize, pageCount, targetReached }.
 * targetReached === false means the target was too aggressive and the smallest
 * achievable result was returned instead (still a valid download).
 */
export async function compressPdf(file, targetSizeBytes) {
  const form = new FormData();
  form.append('file', file);
  form.append('target_size_bytes', String(targetSizeBytes));

  const res = await request('/pdf-compress/compress', { method: 'POST', body: form });

  // Read headers before consuming the body stream
  const originalSize = parseInt(res.headers.get('X-Compress-Original-Size') || String(file.size), 10);
  const outputSize = parseInt(res.headers.get('X-Compress-Output-Size') || '0', 10);
  const pageCount = parseInt(res.headers.get('X-Compress-Page-Count') || '0', 10);
  const targetReached = res.headers.get('X-Compress-Target-Reached') === 'true';
  const blob = await res.blob();
  const downloadUrl = URL.createObjectURL(blob);

  return { blob, downloadUrl, originalSize, outputSize, pageCount, targetReached };
}

/**
 * Split a PDF.
 *
 * mode = 'ranges' | 'extract' → pass `ranges` (e.g. "1-3, 5, 8-")
 * mode = 'fixed'              → pass `everyN` (pages per file)
 * mode = 'burst'              → no options
 *
 * Returns { blob, downloadUrl, filename, mode, sourcePages, outputCount,
 * outputPages, originalSize, outputSize, isZip }. The response is a single PDF
 * when the split produces one file, otherwise a ZIP archive.
 */
export async function splitPdf(file, { mode, ranges, everyN } = {}) {
  const form = new FormData();
  form.append('file', file);
  form.append('mode', mode);
  if (mode === 'ranges' || mode === 'extract') form.append('ranges', ranges ?? '');
  if (mode === 'fixed') form.append('every_n', String(everyN ?? ''));

  const res = await request('/pdf-split/split', { method: 'POST', body: form });

  // Read headers before consuming the body stream
  const isZip = (res.headers.get('Content-Type') || '').includes('zip');
  let filename = '';
  try {
    filename = decodeURIComponent(res.headers.get('X-Split-Filename') || '');
  } catch {
    filename = '';
  }
  if (!filename) filename = isZip ? 'split.zip' : 'split.pdf';
  const sourcePages = parseInt(res.headers.get('X-Split-Source-Pages') || '0', 10);
  const outputCount = parseInt(res.headers.get('X-Split-Output-Count') || '0', 10);
  const outputPages = parseInt(res.headers.get('X-Split-Output-Pages') || '0', 10);
  const originalSize = parseInt(res.headers.get('X-Split-Original-Size') || String(file.size), 10);
  const blob = await res.blob();
  const outputSize = parseInt(res.headers.get('X-Split-Output-Size') || String(blob.size), 10);
  const downloadUrl = URL.createObjectURL(blob);

  return {
    blob,
    downloadUrl,
    filename,
    mode: res.headers.get('X-Split-Mode') || mode,
    sourcePages,
    outputCount,
    outputPages,
    originalSize,
    outputSize,
    isZip,
  };
}

export async function convertImage(files, format, quality) {
  return Promise.all(
    files.map(async (file) => {
      const form = new FormData();
      form.append('file', file);
      form.append('format', format);
      form.append('quality', String(quality));
      const res = await request('/image/convert', { method: 'POST', body: form });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const name = file.name.replace(/\.[^.]+$/, `.${format}`);
      return { name, url };
    })
  );
}
