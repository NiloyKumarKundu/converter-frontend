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
