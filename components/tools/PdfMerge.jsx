'use client';

import { useState, useCallback } from 'react';
import DropZone from '@/components/ui/DropZone';
import { FileText, X, GripVertical, Layers, Loader2, Download, AlertCircle, CheckCircle2 } from 'lucide-react';
import { mergePdfs } from '@/lib/api';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function PdfMerge() {
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState('idle');
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback((accepted) => {
    setFiles((prev) => [
      ...prev,
      ...accepted.map((f, i) => ({ file: f, id: `${Date.now()}-${i}` })),
    ]);
  }, []);

  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const reset = () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFiles([]);
    setStatus('idle');
    setDownloadUrl(null);
    setError(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) return;
    setStatus('loading');
    setError(null);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);

    try {
      const blob = await mergePdfs(files.map((f) => f.file));
      setDownloadUrl(URL.createObjectURL(blob));
      setStatus('success');
    } catch (err) {
      setError(err.message || 'Merge failed. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Merge PDFs
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Combine multiple PDF files into a single document. Drag to reorder before merging.
        </p>
      </div>

      {/* Drop Zone */}
      <DropZone
        onDrop={onDrop}
        accept={{ 'application/pdf': ['.pdf'] }}
        label="Drag & drop PDF files here"
        hint="Multiple files supported • PDF only"
      />

      {/* File List */}
      {files.length > 0 && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 border-b"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {files.length} file{files.length !== 1 ? 's' : ''} queued
            </span>
            <button
              onClick={reset}
              className="text-xs px-2.5 py-1 rounded-md transition-colors"
              style={{ color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
            >
              Clear all
            </button>
          </div>

          <ul>
            {files.map(({ file, id }, index) => (
              <li
                key={id}
                className="flex items-center gap-3 px-4 py-3 border-b last:border-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <GripVertical size={14} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)' }} />

                <span
                  className="w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  {index + 1}
                </span>

                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--bg-tertiary)' }}
                >
                  <FileText size={14} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {file.name}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {formatSize(file.size)}
                  </p>
                </div>

                <button
                  onClick={() => removeFile(id)}
                  className="p-1.5 rounded-lg transition-colors flex-shrink-0"
                  style={{ color: 'var(--text-tertiary)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-tertiary)')}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Error */}
      {status === 'error' && (
        <div
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm border"
          style={{
            background: 'var(--error-bg)',
            color: 'var(--error-text)',
            borderColor: 'var(--error-border)',
          }}
        >
          <AlertCircle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Success */}
      {status === 'success' && (
        <div
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm border"
          style={{
            background: 'var(--success-bg)',
            color: 'var(--success-text)',
            borderColor: 'var(--success-border)',
          }}
        >
          <CheckCircle2 size={16} className="flex-shrink-0" />
          Merge complete! Your file is ready to download.
        </div>
      )}

      {/* Hint */}
      {files.length === 1 && (
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Add at least 1 more PDF to enable merging.
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleMerge}
          disabled={files.length < 2 || status === 'loading'}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: 'var(--accent)' }}
          onMouseEnter={(e) => {
            if (!e.currentTarget.disabled) e.currentTarget.style.background = 'var(--accent-hover)';
          }}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
        >
          {status === 'loading' ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Merging…
            </>
          ) : (
            <>
              <Layers size={15} />
              Merge {files.length > 0 ? `${files.length} PDFs` : 'PDFs'}
            </>
          )}
        </button>

        {status === 'success' && downloadUrl && (
          <a
            href={downloadUrl}
            download="merged.pdf"
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
            style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
          >
            <Download size={15} />
            Download Result
          </a>
        )}
      </div>
    </div>
  );
}
