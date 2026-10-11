'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useDropzone } from 'react-dropzone';
import SplitModeSelector from '@/components/pdf-split/SplitModeSelector';
import SplitPreview from '@/components/pdf-split/SplitPreview';
import SplitResultPanel from '@/components/pdf-split/SplitResultPanel';
import PageThumb from '@/components/pdf-split/PageThumb';
import { usePdfDocument } from '@/hooks/usePdfDocument';
import { planSplit } from '@/lib/pageRanges';
import { splitPdf } from '@/lib/api';
import {
  UploadCloud,
  FileText,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Scissors,
  X,
} from 'lucide-react';

function formatSize(bytes) {
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

const inputStyle = { background: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' };

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyDropZone({ getInputProps, isDragActive }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-150"
      style={{
        minHeight: 300,
        borderColor: isDragActive ? 'var(--accent)' : 'var(--border)',
        background: isDragActive ? 'var(--accent-light)' : 'transparent',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'var(--accent)';
        e.currentTarget.style.background = 'var(--accent-light)';
      }}
      onMouseLeave={(e) => {
        if (!isDragActive) {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.background = 'transparent';
        }
      }}
    >
      <input {...getInputProps()} />

      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: isDragActive ? 'var(--accent)' : 'var(--bg-tertiary)' }}
      >
        <UploadCloud
          size={28}
          strokeWidth={1.5}
          style={{ color: isDragActive ? 'white' : 'var(--text-secondary)' }}
        />
      </div>

      <p className="text-base font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
        {isDragActive ? 'Drop PDF here' : 'Drag & drop a PDF file'}
      </p>
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
        or{' '}
        <span className="font-medium underline underline-offset-2" style={{ color: 'var(--accent)' }}>
          click to browse
        </span>
      </p>
      <p className="text-xs mt-4" style={{ color: 'var(--text-tertiary)' }}>
        PDF files only · one file · max 100 MB
      </p>
    </div>
  );
}

// ── Selected-file card ──────────────────────────────────────────────────────────

function FileCard({ file, doc, pageCount, onRemove, disabled }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl border"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
    >
      {doc ? (
        <div className="w-10 flex-shrink-0 border rounded" style={{ borderColor: 'var(--border)' }}>
          <PageThumb doc={doc} pageNumber={1} width={96} alt={`Page 1 of ${file.name}`} rounded="rounded" />
        </div>
      ) : (
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: '#fef2f2' }}
        >
          <FileText size={20} strokeWidth={1.75} style={{ color: '#dc2626' }} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }} title={file.name}>
          {file.name}
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {pageCount ? `${pageCount} page${pageCount !== 1 ? 's' : ''} · ` : ''}
          {formatSize(file.size)}
        </p>
      </div>
      <button
        onClick={onRemove}
        disabled={disabled}
        className="flex-shrink-0 p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ color: 'var(--text-tertiary)' }}
        onMouseEnter={(e) => {
          if (!e.currentTarget.disabled) {
            e.currentTarget.style.color = '#ef4444';
            e.currentTarget.style.background = 'var(--bg-tertiary)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'var(--text-tertiary)';
          e.currentTarget.style.background = 'transparent';
        }}
        aria-label="Remove file"
      >
        <X size={16} strokeWidth={2} />
      </button>
    </div>
  );
}

// ── Mode-specific inputs ────────────────────────────────────────────────────────

function RangesInput({ mode, value, onChange, disabled, invalid }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="split-ranges" className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        {mode === 'extract' ? 'Pages to extract' : 'Page ranges'}
      </label>
      <input
        id="split-ranges"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="e.g. 1-3, 5, 8-"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? 'split-validation split-ranges-help' : 'split-ranges-help'}
        className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-colors disabled:opacity-50"
        style={inputStyle}
        onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
        onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
      />
      <p id="split-ranges-help" className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
        {mode === 'extract'
          ? 'Selected pages are combined into one PDF, in document order. "8-" means page 8 to the end.'
          : 'Use commas to separate ranges — each range becomes its own PDF. "8-" means page 8 to the end.'}
      </p>
    </div>
  );
}

function EveryNInput({ value, onChange, disabled, invalid, pageCount }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="split-every-n" className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        Pages per file
      </label>
      <input
        id="split-every-n"
        type="number"
        min="1"
        {...(pageCount ? { max: Math.max(pageCount - 1, 1) } : {})}
        step="1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? 'split-validation' : undefined}
        className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-colors disabled:opacity-50"
        style={inputStyle}
        onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
        onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
      />
    </div>
  );
}

// ── Split button ────────────────────────────────────────────────────────────────

function SplitButton({ status, canSplit, onClick }) {
  const isLoading = status === 'loading';

  return (
    <button
      onClick={onClick}
      disabled={!canSplit || isLoading}
      className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: 'var(--accent)' }}
      onMouseEnter={(e) => { if (canSplit && !isLoading) e.currentTarget.style.background = 'var(--accent-hover)'; }}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
    >
      {isLoading ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          Splitting…
        </>
      ) : (
        <>
          <Scissors size={15} />
          Split PDF
        </>
      )}
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PdfSplitPage() {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('ranges');
  const [rangesText, setRangesText] = useState('');
  const [everyN, setEveryN] = useState('2');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [fileRejection, setFileRejection] = useState(null);
  const rejectionTimerRef = useRef(null);
  const downloadUrlRef = useRef(null);
  const mountedRef = useRef(true);

  // One pdfjs document per file: page count, file-card thumbnail and the visual split preview
  const { doc, pageCount } = usePdfDocument(file);
  const knownPages = pageCount > 0 ? pageCount : null;
  const isLoading = status === 'loading';

  // Clean up the auto-dismiss timer and any live blob URL on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
      if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    };
  }, []);

  const dismissResult = useCallback(() => {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = null;
    setResult(null);
    setStatus('idle');
    setApiError(null);
  }, []);

  const dismissRejection = () => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    setFileRejection(null);
  };

  const onDrop = useCallback((accepted) => {
    const pdf = accepted.find((f) => f.type === 'application/pdf');
    if (!pdf) return;
    setFile(pdf);
    setRangesText('');
    // Replacing the file invalidates any prior result
    dismissResult();
  }, [dismissResult]);

  const onDropRejected = useCallback((rejections) => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    setFileRejection(
      `"${rejections[0]?.file.name ?? 'File'}" is not a PDF — only PDF files are supported here.`
    );
    rejectionTimerRef.current = setTimeout(() => setFileRejection(null), 5000);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    multiple: false,
    noClick: !!file,
    noKeyboard: !!file,
  });

  const removeFile = () => {
    setFile(null);
    setRangesText('');
    dismissResult();
  };

  // Any option change makes a previous result stale
  const changeOption = (setter) => (value) => {
    setter(value);
    if (status === 'success' || status === 'error') dismissResult();
  };

  const plan = useMemo(
    () => (file ? planSplit({ mode, pageCount: knownPages, fileName: file.name, rangesText, everyN }) : null),
    [file, mode, knownPages, rangesText, everyN]
  );

  // Don't nag about an empty range field — but still surface page-count blockers.
  let displayPlan = plan;
  if (plan && !plan.ok && plan.code === 'MISSING_RANGES') {
    const blocked = knownPages === 1 || knownPages > 2000;
    displayPlan = blocked ? planSplit({ mode: 'burst', pageCount: knownPages, fileName: file.name }) : null;
  }
  const inputInvalid = !!displayPlan && !displayPlan.ok;
  const canSplit = !!plan?.ok && !isLoading;

  const handleSplit = async () => {
    if (!file || !plan?.ok || isLoading) return;
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = null;
    setStatus('loading');
    setResult(null);
    setApiError(null);

    try {
      const res = await splitPdf(file, { mode, ranges: rangesText, everyN });
      // Left the page mid-request — nothing will ever show or revoke this URL
      if (!mountedRef.current) {
        URL.revokeObjectURL(res.downloadUrl);
        return;
      }
      downloadUrlRef.current = res.downloadUrl;
      setResult(res);
      setStatus('success');
    } catch (err) {
      if (!mountedRef.current) return;
      setApiError({ code: err.code || 'SPLIT_FAILED', message: err.message || 'Split failed. Please try again.' });
      setStatus('error');
    }
  };

  return (
    <AppLayout pageTitle="Split PDF">
      <div {...(file ? {} : getRootProps())} className="max-w-2xl mx-auto space-y-5">
        {file && <input {...getInputProps()} />}

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Split PDF
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Split a PDF into separate files by page ranges, fixed-size chunks, or one file per page.
          </p>
        </div>

        {/* ── Unsupported file warning ── */}
        {fileRejection && (
          <div
            className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm"
            style={{ background: '#fef3c722', borderColor: '#f59e0b66', color: '#92400e' }}
          >
            <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" strokeWidth={2} style={{ color: '#f59e0b' }} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold" style={{ color: '#b45309' }}>Unsupported file format</p>
              <p className="text-xs mt-0.5" style={{ color: '#92400e', opacity: 0.9 }}>{fileRejection}</p>
            </div>
            <button
              onClick={dismissRejection}
              className="flex-shrink-0 p-1 rounded transition-colors"
              style={{ color: '#b45309' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.06)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              aria-label="Dismiss"
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* ── Upload / file ── */}
        {file ? (
          <FileCard
            file={file}
            doc={doc}
            pageCount={knownPages}
            onRemove={removeFile}
            disabled={isLoading}
          />
        ) : (
          <EmptyDropZone getInputProps={getInputProps} isDragActive={isDragActive} />
        )}

        {/* ── Options + action (only once a file is chosen) ── */}
        {file && (
          <>
            <SplitModeSelector mode={mode} onChange={changeOption(setMode)} disabled={isLoading} />

            {(mode === 'ranges' || mode === 'extract') && (
              <RangesInput
                mode={mode}
                value={rangesText}
                onChange={changeOption(setRangesText)}
                disabled={isLoading}
                invalid={inputInvalid}
              />
            )}

            {mode === 'fixed' && (
              <EveryNInput
                value={everyN}
                onChange={changeOption(setEveryN)}
                disabled={isLoading}
                invalid={inputInvalid}
                pageCount={knownPages}
              />
            )}

            {mode === 'burst' && knownPages !== 1 && (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Creates one PDF per page{knownPages ? ` — ${knownPages} files in a ZIP` : ''}.
              </p>
            )}

            <SplitPreview plan={displayPlan} doc={doc} />

            <SplitButton status={status} canSplit={canSplit} onClick={handleSplit} />
          </>
        )}

        {/* ── Error banner ── */}
        {status === 'error' && apiError && (
          <div
            role="alert"
            className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm animate-fade-in"
            style={{ background: 'var(--error-bg)', borderColor: 'var(--error-border)', color: 'var(--error-text)' }}
          >
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5" strokeWidth={2} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{apiError.code.replace(/_/g, ' ')}</p>
              <p className="text-xs mt-0.5 opacity-80">{apiError.message}</p>
            </div>
            <button
              onClick={() => { setApiError(null); setStatus('idle'); }}
              className="flex-shrink-0 p-1 rounded transition-colors"
              style={{ color: 'var(--error-text)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              aria-label="Dismiss error"
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* ── Result panel ── */}
        {/* Live region stays mounted so the result is announced when it appears */}
        <div aria-live="polite">
          {status === 'success' && result && (
            <SplitResultPanel
              result={result}
              onDismiss={dismissResult}
              onSplitAgain={handleSplit}
              isSplitting={isLoading}
            />
          )}
        </div>
      </div>
    </AppLayout>
  );
}
