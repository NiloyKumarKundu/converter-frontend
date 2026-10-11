// Client-side mirror of the backend split rules (backend app/services/pdf_split.py).
// Used for validation and the live preview only — the backend stays authoritative.
// Keep this file free of `@/` imports so it can be loaded by a plain Node script.

export const SPLIT_LIMITS = { maxPages: 2000, maxOutputs: 2000, maxRangesLength: 1000 }; // keep in sync with backend

const MAX_STEM_LENGTH = 80;

// Whitespace is ASCII space/tab only — matches the backend exactly.
const trimWs = (s) => s.replace(/^[ \t]+|[ \t]+$/g, '');
// Page numbers are capped at 6 digits (far above maxPages) so parseInt never loses precision.
const TOKEN_RE = /^([1-9][0-9]{0,5})[ \t]*(?:-[ \t]*([1-9][0-9]{0,5})?)?$/;
const EVERY_N_RE = /^[0-9]{1,6}$/;
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS_RE = /[\x00-\x1f\x7f/\\:*?"<>|]/g;

const fail = (code, message) => ({ ok: false, code, message });

/**
 * Parse "1-3, 5, 8-" → { ok: true, ranges: [[1, 3], [5, 5], [8, null]] } (1-based, inclusive).
 * null marks an open-ended range. Page-count bounds are checked by planSplit.
 */
export function parsePageRanges(text) {
  const raw = text ?? '';
  if (!trimWs(raw)) return fail('MISSING_RANGES', 'Enter at least one page range, e.g. 1-3, 5.');
  // Count code points, not UTF-16 units, to match Python's len()
  if (Array.from(raw).length > SPLIT_LIMITS.maxRangesLength) {
    return fail('INVALID_RANGE_SYNTAX', `Page ranges must be at most ${SPLIT_LIMITS.maxRangesLength} characters.`);
  }

  const tokens = raw.replace(/[–—]/g, '-').split(',');
  if (tokens.length > 1 && !trimWs(tokens[tokens.length - 1])) tokens.pop(); // allow one trailing comma

  const ranges = [];
  for (const rawToken of tokens) {
    const token = trimWs(rawToken);
    const match = TOKEN_RE.exec(token);
    if (!match) {
      return fail('INVALID_RANGE_SYNTAX', `'${token || '(empty)'}' is not a valid page or range. Use e.g. 1-3, 5, 8-.`);
    }
    const start = parseInt(match[1], 10);
    let end;
    if (match[2]) end = parseInt(match[2], 10);
    else if (token.includes('-')) end = null;
    else end = start;
    if (end !== null && start > end) {
      return fail('REVERSED_RANGE', `Range '${token}' is reversed — write it as ${end}-${start}.`);
    }
    ranges.push([start, end]);
  }
  return { ok: true, ranges };
}

/** Parse the fixed-mode chunk size: a plain positive integer (max 6 digits). */
export function parseEveryN(text) {
  const value = trimWs(String(text ?? ''));
  if (!EVERY_N_RE.test(value) || parseInt(value, 10) < 1) {
    return fail('INVALID_CHUNK_SIZE', 'Pages per file must be a whole number of at least 1.');
  }
  return { ok: true, value: parseInt(value, 10) };
}

/** Derive a filesystem-safe base name from the uploaded filename. */
export function safeStem(fileName) {
  let stem = fileName ?? '';
  if (stem.toLowerCase().endsWith('.pdf')) stem = stem.slice(0, -4);
  stem = stem.replace(UNSAFE_CHARS_RE, '');
  // Only ASCII spaces are collapsed/trimmed (controls are already stripped) — matches the backend exactly
  stem = stem.replace(/ +/g, ' ').replace(/^ +| +$/g, '');
  // Slice by code points (not UTF-16 units) to match Python
  stem = Array.from(stem).slice(0, MAX_STEM_LENGTH).join('').replace(/^ +| +$/g, '');
  return stem || 'document';
}

const pageSpan = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

function partName(stem, first, last, pad) {
  const p = (n) => String(n).padStart(pad, '0');
  return first === last ? `${stem}_p${p(first)}.pdf` : `${stem}_p${p(first)}-${p(last)}.pdf`;
}

function resolve(ranges, pageCount) {
  const resolved = [];
  for (const [start, rawEnd] of ranges) {
    const end = rawEnd === null ? pageCount : rawEnd;
    if (start > pageCount || end > pageCount) {
      const page = start > pageCount ? start : end;
      return fail('PAGE_OUT_OF_RANGE', `Page ${page} does not exist — this PDF has ${pageCount} pages.`);
    }
    resolved.push([start, end]);
  }
  return { ok: true, resolved };
}

const NOTHING_TO_SPLIT = fail(
  'NOTHING_TO_SPLIT',
  'This selection would produce a copy of the original PDF — choose fewer pages or a smaller chunk size.'
);

/**
 * Plan the output files for a split request, in the same check order as the backend.
 *
 * Returns { ok: true, parts: [{ name, pageCount, pages }], isZip, downloadName }
 *         (pages = 1-based source page numbers, in output order — drives the visual preview)
 *       | { ok: true, parts: null }            — input valid, page count unknown
 *       | { ok: false, code, message }
 */
export function planSplit({ mode, pageCount, fileName, rangesText, everyN }) {
  // 1. Input syntax
  let ranges = null;
  let chunk = null;
  if (mode === 'ranges' || mode === 'extract') {
    const parsed = parsePageRanges(rangesText);
    if (!parsed.ok) return parsed;
    ranges = parsed.ranges;
  } else if (mode === 'fixed') {
    const parsed = parseEveryN(everyN);
    if (!parsed.ok) return parsed;
    chunk = parsed.value;
  } else if (mode === 'burst') {
    chunk = 1;
  } else {
    return fail('INVALID_MODE', `Unknown split mode '${mode}'.`);
  }

  if (pageCount == null) return { ok: true, parts: null };

  // 2. Page-count checks
  if (pageCount === 0) return fail('EMPTY_PDF', 'The PDF has no pages.');
  if (pageCount === 1) return fail('SINGLE_PAGE_PDF', 'This PDF has only one page — there is nothing to split.');
  if (pageCount > SPLIT_LIMITS.maxPages) {
    return fail('TOO_MANY_PAGES', `This PDF has ${pageCount} pages — the maximum is ${SPLIT_LIMITS.maxPages}.`);
  }

  // 3–4. Bounds + nothing-to-split
  const stem = safeStem(fileName);
  const pad = String(pageCount).length;
  const parts = [];

  if (mode === 'ranges') {
    const r = resolve(ranges, pageCount);
    if (!r.ok) return r;
    const seen = new Set();
    for (const [start, end] of r.resolved) {
      const key = `${start}-${end}`;
      if (seen.has(key)) continue;
      seen.add(key);
      parts.push({ name: partName(stem, start, end, pad), pageCount: end - start + 1, pages: pageSpan(start, end) });
    }
    if (parts.length === 1 && parts[0].pageCount === pageCount) return NOTHING_TO_SPLIT;
  } else if (mode === 'extract') {
    const r = resolve(ranges, pageCount);
    if (!r.ok) return r;
    const selected = new Set();
    for (const [start, end] of r.resolved) for (let p = start; p <= end; p++) selected.add(p);
    if (selected.size === pageCount) return NOTHING_TO_SPLIT;
    const pages = [...selected].sort((a, b) => a - b);
    parts.push({ name: `${stem}_extracted.pdf`, pageCount: pages.length, pages });
  } else {
    if (chunk >= pageCount) return NOTHING_TO_SPLIT;
    for (let first = 1; first <= pageCount; first += chunk) {
      const last = Math.min(first + chunk - 1, pageCount);
      parts.push({ name: partName(stem, first, last, pad), pageCount: last - first + 1, pages: pageSpan(first, last) });
    }
  }

  // 5. Output count
  if (parts.length > SPLIT_LIMITS.maxOutputs) {
    return fail('TOO_MANY_OUTPUTS', `This would create ${parts.length} files — the maximum is ${SPLIT_LIMITS.maxOutputs}.`);
  }

  const isZip = parts.length > 1;
  return { ok: true, parts, isZip, downloadName: isZip ? `${stem}_split.zip` : parts[0].name };
}
