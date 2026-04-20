'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useDropzone } from 'react-dropzone';
import dynamic from 'next/dynamic';
const PdfGrid = dynamic(() => import('@/components/pdf-merge/PdfGrid'), { ssr: false });
import MergeResultPanel from '@/components/pdf-merge/MergeResultPanel';
import { mergePdfs } from '@/lib/api';
import {
  UploadCloud,
  Trash2,
  Layers,
  FileText,
  ArrowUpDown,
  Loader2,
  AlertCircle,
  AlertTriangle,
  X,
} from 'lucide-react';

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
        {isDragActive ? 'Drop PDFs here' : 'Drag & drop PDF files'}
      </p>
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
        or{' '}
        <span className="font-medium underline underline-offset-2" style={{ color: 'var(--accent)' }}>
          click to browse
        </span>
      </p>
      <p className="text-xs mt-4" style={{ color: 'var(--text-tertiary)' }}>
        PDF files only · 2–20 files · max 50 MB per file
      </p>
    </div>
  );
}

// ── Merge button ──────────────────────────────────────────────────────────────

function MergeButton({ itemCount, status, onClick }) {
  const isLoading = status === 'loading';
  const canMerge = itemCount >= 2 && !isLoading;

  return (
    <button
      onClick={onClick}
      disabled={!canMerge}
      className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: 'var(--accent)', minWidth: 120, justifyContent: 'center' }}
      onMouseEnter={(e) => { if (canMerge) e.currentTarget.style.background = 'var(--accent-hover)'; }}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
      title={itemCount < 2 ? 'Add at least 2 PDFs to merge' : undefined}
    >
      {isLoading ? (
        <>
          <Loader2 size={14} className="animate-spin" />
          Merging…
        </>
      ) : (
        <>
          <Layers size={14} />
          {itemCount >= 2 ? `Merge ${itemCount} PDFs` : 'Merge PDFs'}
        </>
      )}
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PdfMergePage() {
  const [items, setItems] = useState([]);
  const [mergeStatus, setMergeStatus] = useState('idle'); // idle | loading | success | error
  const [mergeResult, setMergeResult] = useState(null);
  const [mergeError, setMergeError] = useState(null);
  const [fileRejection, setFileRejection] = useState(null);
  const rejectionTimerRef = useRef(null);

  // Clear stale result whenever the user edits the list or reorders
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    if (mergeStatus === 'success' || mergeStatus === 'error') {
      dismissResult();
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clean up the auto-dismiss timer on unmount
  useEffect(() => () => { if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current); }, []);

  const dismissResult = () => {
    if (mergeResult?.downloadUrl) URL.revokeObjectURL(mergeResult.downloadUrl);
    setMergeStatus('idle');
    setMergeResult(null);
    setMergeError(null);
  };

  const dismissRejection = () => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    setFileRejection(null);
  };

  const onDrop = useCallback((accepted) => {
    const newItems = accepted
      .filter((f) => f.type === 'application/pdf')
      .map((f, i) => ({ id: `${Date.now()}-${i}`, file: f }));
    setItems((prev) => [...prev, ...newItems]);
  }, []);

  const onDropRejected = useCallback((rejections) => {
    if (rejectionTimerRef.current) clearTimeout(rejectionTimerRef.current);
    const count = rejections.length;
    const message = count === 1
      ? `"${rejections[0].file.name}" is not a PDF — only PDF files are supported here.`
      : `${count} files were skipped — only PDF files are supported here.`;
    setFileRejection(message);
    rejectionTimerRef.current = setTimeout(() => setFileRejection(null), 5000);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { 'application/pdf': ['.pdf'] },
    noClick: items.length > 0,
    noKeyboard: items.length > 0,
  });

  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id));

  const clearAll = () => {
    dismissResult();
    setItems([]);
  };

  const handleMerge = async () => {
    if (items.length < 2 || mergeStatus === 'loading') return;
    if (mergeResult?.downloadUrl) URL.revokeObjectURL(mergeResult.downloadUrl);
    setMergeStatus('loading');
    setMergeResult(null);
    setMergeError(null);

    try {
      const result = await mergePdfs(items.map((i) => i.file));
      setMergeResult(result);
      setMergeStatus('success');
    } catch (err) {
      setMergeError({ code: err.code || 'MERGE_FAILED', message: err.message || 'Merge failed. Please try again.' });
      setMergeStatus('error');
    }
  };

  const hasFiles = items.length > 0;

  return (
    <AppLayout pageTitle="Merge PDFs">
      <div {...(hasFiles ? {} : getRootProps())} className="max-w-5xl mx-auto space-y-5">
        {hasFiles && <input {...getInputProps()} />}

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Merge PDFs
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Upload PDFs, arrange them in the order you want, then merge.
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
          <EmptyDropZone
            getRootProps={() => ({})}
            getInputProps={getInputProps}
            isDragActive={isDragActive}
          />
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
                <FileText size={14} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
                <span style={{ color: 'var(--text-primary)' }}>
                  <span className="font-semibold">{items.length}</span>
                  {' '}PDF{items.length !== 1 ? 's' : ''}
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

              <div className="flex-1" />

              <button
                onClick={clearAll}
                disabled={mergeStatus === 'loading'}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
              >
                <Trash2 size={13} strokeWidth={1.75} />
                Clear all
              </button>

              <MergeButton
                itemCount={items.length}
                status={mergeStatus}
                onClick={handleMerge}
              />
            </div>

            {/* ── Error banner ── */}
            {mergeStatus === 'error' && mergeError && (
              <div
                className="flex items-start gap-3 px-4 py-3 rounded-xl border text-sm animate-fade-in"
                style={{
                  background: 'var(--error-bg)',
                  borderColor: 'var(--error-border)',
                  color: 'var(--error-text)',
                }}
              >
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" strokeWidth={2} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{mergeError.code.replace(/_/g, ' ')}</p>
                  <p className="text-xs mt-0.5 opacity-80">{mergeError.message}</p>
                </div>
                <button
                  onClick={dismissResult}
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
            {mergeStatus === 'success' && mergeResult && (
              <MergeResultPanel
                result={mergeResult}
                onDismiss={dismissResult}
                onMergeAgain={handleMerge}
                isMerging={mergeStatus === 'loading'}
              />
            )}

            {/* ── Sortable grid ── */}
            <PdfGrid
              items={items}
              onReorder={setItems}
              onRemove={removeItem}
              onAddMore={open}
              onDrop={onDrop}
              onDropRejected={onDropRejected}
            />

            <p className="text-xs pb-4" style={{ color: 'var(--text-tertiary)' }}>
              Numbered badges show the final merge order. Drag any card to change its position.
            </p>
          </>
        )}
      </div>
    </AppLayout>
  );
}
