'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useDropzone } from 'react-dropzone';
import dynamic from 'next/dynamic';
const ImageGrid = dynamic(() => import('@/components/image-to-pdf/ImageGrid'), { ssr: false });
import ModeSelector from '@/components/image-to-pdf/ModeSelector';
import { convertImagesToPdf } from '@/lib/api';
import {
  UploadCloud,
  Trash2,
  ImageDown,
  ImageIcon,
  ArrowUpDown,
  Layers2,
  Files,
  CheckCircle2,
  X,
  AlertCircle,
  AlertTriangle,
  Download,
  RefreshCw,
  FileArchive,
} from 'lucide-react';

const ACCEPTED = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/bmp': ['.bmp'],
  'image/tiff': ['.tiff', '.tif'],
};

function formatSize(bytes) {
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function totalSize(items) {
  return items.reduce((acc, i) => acc + i.file.size, 0);
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyDropZone({ getRootProps, getInputProps, isDragActive }) {
  return (
    <div
      {...getRootProps()}
      className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-150"
      style={{
        minHeight: 340,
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
        {isDragActive ? 'Drop images here' : 'Drag & drop images'}
      </p>
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
        or{' '}
        <span className="font-medium underline underline-offset-2" style={{ color: 'var(--accent)' }}>
          click to browse
        </span>
      </p>
      <p className="text-xs mt-4" style={{ color: 'var(--text-tertiary)' }}>
        JPEG · PNG · WebP · GIF · BMP · TIFF
      </p>
    </div>
  );
}

// ── Convert button ────────────────────────────────────────────────────────────

function ConvertButton({ itemCount, mode, loading, onClick }) {
  const ready = itemCount >= 1 && !loading;
  const label = loading
    ? 'Converting…'
    : !itemCount
    ? 'Convert to PDF'
    : mode === 'combined'
    ? 'Convert to 1 PDF'
    : `Convert to ${itemCount} PDF${itemCount !== 1 ? 's' : ''}`;

  return (
    <button
      disabled={!ready}
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: 'var(--accent)', minWidth: 148, justifyContent: 'center' }}
      onMouseEnter={(e) => { if (ready) e.currentTarget.style.background = 'var(--accent-hover)'; }}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
    >
      {loading ? (
        <RefreshCw size={14} strokeWidth={2} className="animate-spin" />
      ) : (
        <ImageDown size={14} strokeWidth={2} />
      )}
      {label}
    </button>
  );
}

// ── Result panel ──────────────────────────────────────────────────────────────

function ResultPanel({ result, mode, onDismiss, onConvertAgain }) {
  const isCombined = mode === 'combined';
  const isZip = !isCombined && result.fileCount > 1;
  const filename = isCombined
    ? 'images.pdf'
    : result.fileCount === 1
    ? 'converted.pdf'
    : 'converted_pdfs.zip';

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ borderColor: '#22c55e66', background: 'var(--bg-secondary)' }}
    >
      {/* Green header */}
      <div
        className="flex items-center justify-between px-4 py-2.5"
        style={{ background: '#22c55e18' }}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 size={15} strokeWidth={2} style={{ color: '#22c55e' }} />
          <span className="text-sm font-semibold" style={{ color: '#22c55e' }}>
            Conversion successful
          </span>
        </div>
        <button
          onClick={onDismiss}
          className="rounded p-0.5 transition-colors"
          style={{ color: 'var(--text-tertiary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-tertiary)')}
        >
          <X size={14} />
        </button>
      </div>

      {/* Body */}
      <div className="px-4 py-4 flex items-center gap-4 flex-wrap">
        {/* File icon */}
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: isZip ? '#f59e0b22' : '#ef444422' }}
        >
          {isZip
            ? <FileArchive size={20} strokeWidth={1.75} style={{ color: '#f59e0b' }} />
            : <ImageDown size={20} strokeWidth={1.75} style={{ color: '#ef4444' }} />
          }
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {filename}
          </p>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
            >
              {result.fileCount} image{result.fileCount !== 1 ? 's' : ''} converted
            </span>
            {isCombined && result.pageCount > 0 && (
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
              >
                {result.pageCount} page{result.pageCount !== 1 ? 's' : ''}
              </span>
            )}
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
            >
              {isZip ? 'ZIP archive' : 'PDF'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={onConvertAgain}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
              background: 'transparent',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <RefreshCw size={13} strokeWidth={1.75} />
            Convert again
          </button>

          <a
            href={result.downloadUrl}
            download={filename}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-white transition-all"
            style={{ background: 'var(--accent)' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
          >
            <Download size={13} strokeWidth={2} />
            Download
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ImageToPdfPage() {
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState('combined');
  const [convertStatus, setConvertStatus] = useState('idle'); // idle | loading | success | error
  const [convertResult, setConvertResult] = useState(null);
  const [convertError, setConvertError] = useState(null);
  const [fileRejection, setFileRejection] = useState(null);
  const isFirstRender = useRef(true);
  const rejectionTimerRef = useRef(null);

  // Clean up the auto-dismiss timer on unmount
  useEffect(() => () => { if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current); }, []);

  const onDrop = useCallback((accepted) => {
    const newItems = accepted.map((f, i) => ({ id: `${Date.now()}-${i}`, file: f }));
    setItems((prev) => {
      const next = [...prev, ...newItems];
      // Clear stale result when new files are added
      if (!isFirstRender.current) {
        setConvertStatus('idle');
        setConvertResult(null);
        setConvertError(null);
      }
      isFirstRender.current = false;
      return next;
    });
  }, []);

  const onDropRejected = useCallback((rejections) => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    const count = rejections.length;
    const message = count === 1
      ? `"${rejections[0].file.name}" is not a supported image — accepted formats are JPEG, PNG, WebP, GIF, BMP, and TIFF.`
      : `${count} files were skipped — only image files are supported (JPEG, PNG, WebP, GIF, BMP, TIFF).`;
    setFileRejection(message);
    rejectionTimerRef.current = setTimeout(() => setFileRejection(null), 5000);
  }, []);

  const dismissRejection = () => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    setFileRejection(null);
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: ACCEPTED,
    noClick: items.length > 0,
    noKeyboard: items.length > 0,
  });

  const removeItem = (id) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (next.length === 0) {
        setConvertStatus('idle');
        setConvertResult(null);
        setConvertError(null);
      }
      return next;
    });
  };

  const clearAll = () => {
    setItems([]);
    setConvertStatus('idle');
    setConvertResult(null);
    setConvertError(null);
  };

  const handleConvert = async () => {
    setConvertStatus('loading');
    setConvertError(null);
    setConvertResult(null);
    try {
      const files = items.map((i) => i.file);
      const result = await convertImagesToPdf(files, mode);
      setConvertResult(result);
      setConvertStatus('success');
    } catch (err) {
      setConvertError({ code: err.code || 'ERROR', message: err.message || 'Conversion failed.' });
      setConvertStatus('error');
    }
  };

  const hasFiles = items.length > 0;
  const isLoading = convertStatus === 'loading';

  return (
    <AppLayout pageTitle="Image to PDF">
      <div className="max-w-5xl mx-auto space-y-5">
        {hasFiles && <input {...getInputProps()} />}

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Image to PDF
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Convert images to PDF — combine them all into one document, or get a separate PDF for each.
          </p>
        </div>

        {/* ── Unsupported file warning ── */}
        {fileRejection && (
          <div
            className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm"
            style={{
              background: '#fef3c722',
              borderColor: '#f59e0b66',
              color: '#92400e',
            }}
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

        {/* ── Empty state ── */}
        {!hasFiles && (
          <EmptyDropZone getRootProps={getRootProps} getInputProps={getInputProps} isDragActive={isDragActive} />
        )}

        {/* ── Files loaded ── */}
        {hasFiles && (
          <>
            {/* Info / action bar */}
            <div
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm flex-wrap gap-y-2"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-2">
                <ImageIcon size={14} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
                <span style={{ color: 'var(--text-primary)' }}>
                  <span className="font-semibold">{items.length}</span>
                  {' '}image{items.length !== 1 ? 's' : ''}
                </span>
              </div>

              <span style={{ color: 'var(--border)' }}>·</span>

              <span style={{ color: 'var(--text-secondary)' }}>
                {formatSize(totalSize(items))} total
              </span>

              <span className="hidden sm:inline" style={{ color: 'var(--border)' }}>·</span>

              <div className="hidden sm:flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                <ArrowUpDown size={13} strokeWidth={1.75} />
                <span>Drag to reorder</span>
              </div>

              {/* Active mode pill */}
              <div
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
              >
                {mode === 'combined'
                  ? <><Layers2 size={11} /> Combined</>
                  : <><Files size={11} /> Individual</>
                }
              </div>

              <div className="flex-1" />

              <button
                onClick={clearAll}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors"
                style={{ color: 'var(--text-tertiary)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.background = 'var(--bg-tertiary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-tertiary)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <Trash2 size={13} strokeWidth={1.75} />
                Clear all
              </button>

              <ConvertButton
                itemCount={items.length}
                mode={mode}
                loading={isLoading}
                onClick={handleConvert}
              />
            </div>

            {/* ── Error banner ── */}
            {convertStatus === 'error' && convertError && (
              <div
                className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm"
                style={{
                  background: 'var(--error-bg)',
                  borderColor: 'var(--error-border)',
                  color: 'var(--error-text)',
                }}
              >
                <AlertCircle size={15} strokeWidth={1.75} className="flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  {convertError.code && (
                    <span className="font-mono text-xs opacity-70 mr-2">[{convertError.code}]</span>
                  )}
                  {convertError.message}
                </div>
                <button
                  onClick={() => setConvertStatus('idle')}
                  className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* ── Result panel ── */}
            {convertStatus === 'success' && convertResult && (
              <ResultPanel
                result={convertResult}
                mode={mode}
                onDismiss={() => setConvertStatus('idle')}
                onConvertAgain={clearAll}
              />
            )}

            {/* ── Mode selector ── */}
            <ModeSelector mode={mode} onChange={(m) => {
              setMode(m);
              setConvertStatus('idle');
              setConvertResult(null);
              setConvertError(null);
            }} />

            {/* ── Image grid ── */}
            <ImageGrid
              items={items}
              onReorder={setItems}
              onRemove={removeItem}
              onAddMore={open}
              onDrop={onDrop}
              onDropRejected={onDropRejected}
            />

            {/* Bottom hint */}
            <p className="text-xs pb-4" style={{ color: 'var(--text-tertiary)' }}>
              {mode === 'combined'
                ? 'Numbered badges show the page order in the combined PDF. Drag any card to change it.'
                : 'Each image will be saved as its own PDF file. Drag to reorder if needed.'}
            </p>
          </>
        )}
      </div>
    </AppLayout>
  );
}
