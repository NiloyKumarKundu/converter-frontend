'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useDropzone } from 'react-dropzone';
import CompressResultPanel from '@/components/pdf-compress/CompressResultPanel';
import { compressPdf } from '@/lib/api';
import {
  UploadCloud,
  FileText,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Minimize2,
  X,
} from 'lucide-react';

const MIN_TARGET_BYTES = 10 * 1024; // keep in sync with backend _MIN_TARGET_BYTES

function formatSize(bytes) {
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function parseTargetBytes(value, unit) {
  const n = parseFloat(value);
  if (!value || isNaN(n) || n <= 0) return null;
  const multipliers = { KB: 1024, MB: 1048576, GB: 1073741824 };
  return Math.floor(n * multipliers[unit]);
}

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

function FileCard({ file, onRemove, disabled }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl border"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
    >
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: '#fef2f2' }}
      >
        <FileText size={20} strokeWidth={1.75} style={{ color: '#dc2626' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }} title={file.name}>
          {file.name}
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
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

// ── Size target input ───────────────────────────────────────────────────────────

function SizeTargetInput({ value, unit, onChange, onUnitChange, disabled }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        Target size
      </label>
      <div className="flex gap-2">
        <input
          type="number"
          min="1"
          step="any"
          placeholder="e.g. 1"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none transition-colors disabled:opacity-50"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
        />
        <select
          value={unit}
          onChange={(e) => onUnitChange(e.target.value)}
          disabled={disabled}
          className="px-3 py-2 rounded-lg border text-sm outline-none transition-colors disabled:opacity-50"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)', minWidth: 76 }}
        >
          <option value="KB">KB</option>
          <option value="MB">MB</option>
          <option value="GB">GB</option>
        </select>
      </div>
    </div>
  );
}

// ── Compress button ─────────────────────────────────────────────────────────────

function CompressButton({ status, canCompress, onClick }) {
  const isLoading = status === 'loading';

  return (
    <button
      onClick={onClick}
      disabled={!canCompress || isLoading}
      className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: 'var(--accent)' }}
      onMouseEnter={(e) => { if (canCompress && !isLoading) e.currentTarget.style.background = 'var(--accent-hover)'; }}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
    >
      {isLoading ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          Compressing…
        </>
      ) : (
        <>
          <Minimize2 size={15} />
          Compress PDF
        </>
      )}
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PdfCompressPage() {
  const [file, setFile] = useState(null);
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('MB');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [result, setResult] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [fileRejection, setFileRejection] = useState(null);
  const rejectionTimerRef = useRef(null);

  useEffect(() => () => { if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current); }, []);

  const dismissResult = useCallback(() => {
    setResult((prev) => {
      if (prev?.downloadUrl) URL.revokeObjectURL(prev.downloadUrl);
      return null;
    });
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
    // Replacing the file invalidates any prior result
    setResult((prev) => {
      if (prev?.downloadUrl) URL.revokeObjectURL(prev.downloadUrl);
      return null;
    });
    setStatus('idle');
    setApiError(null);
  }, []);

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
    dismissResult();
  };

  const targetBytes = parseTargetBytes(targetValue, targetUnit);

  // Inline validation warning (client-side, mirrors backend rules)
  let validationWarning = null;
  if (file && targetBytes !== null) {
    if (targetBytes >= file.size) {
      validationWarning = `Target must be smaller than the original file (${formatSize(file.size)}).`;
    } else if (targetBytes < MIN_TARGET_BYTES) {
      validationWarning = `Minimum target is ${MIN_TARGET_BYTES / 1024} KB.`;
    }
  }

  const canCompress =
    file !== null &&
    targetBytes !== null &&
    targetBytes >= MIN_TARGET_BYTES &&
    targetBytes < file.size &&
    status !== 'loading';

  const handleCompress = async () => {
    if (!canCompress) return;
    if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    setStatus('loading');
    setResult(null);
    setApiError(null);

    try {
      const res = await compressPdf(file, targetBytes);
      setResult(res);
      setStatus('success');
    } catch (err) {
      setApiError({ code: err.code || 'COMPRESS_FAILED', message: err.message || 'Compression failed. Please try again.' });
      setStatus('error');
    }
  };

  return (
    <AppLayout pageTitle="Compress PDF">
      <div {...(file ? {} : getRootProps())} className="max-w-2xl mx-auto space-y-5">
        {file && <input {...getInputProps()} />}

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Compress PDF
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Upload a PDF and set a target size — we&apos;ll shrink it to fit, in KB, MB, or GB.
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
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* ── Upload / file ── */}
        {file ? (
          <FileCard file={file} onRemove={removeFile} disabled={status === 'loading'} />
        ) : (
          <EmptyDropZone getInputProps={getInputProps} isDragActive={isDragActive} />
        )}

        {/* ── Target size + action (only once a file is chosen) ── */}
        {file && (
          <>
            <SizeTargetInput
              value={targetValue}
              unit={targetUnit}
              onChange={setTargetValue}
              onUnitChange={setTargetUnit}
              disabled={status === 'loading'}
            />

            {validationWarning && (
              <div className="flex items-center gap-1.5 text-xs" style={{ color: '#b45309' }}>
                <AlertTriangle size={12} strokeWidth={2} style={{ color: '#f59e0b' }} />
                {validationWarning}
              </div>
            )}

            <CompressButton status={status} canCompress={canCompress} onClick={handleCompress} />
          </>
        )}

        {/* ── Error banner ── */}
        {status === 'error' && apiError && (
          <div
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
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* ── Result panel ── */}
        {status === 'success' && result && (
          <CompressResultPanel
            result={result}
            onDismiss={dismissResult}
            onCompressAgain={handleCompress}
            isCompressing={status === 'loading'}
          />
        )}
      </div>
    </AppLayout>
  );
}
