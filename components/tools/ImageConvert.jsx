'use client';

import { useState, useCallback } from 'react';
import DropZone from '@/components/ui/DropZone';
import {
  ImageIcon,
  X,
  RefreshCw,
  Loader2,
  Download,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { convertImage } from '@/lib/api';

const FORMATS = [
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
  { value: 'gif', label: 'GIF' },
  { value: 'bmp', label: 'BMP' },
];

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function ImageConvert() {
  const [files, setFiles] = useState([]);
  const [format, setFormat] = useState('webp');
  const [quality, setQuality] = useState(85);
  const [status, setStatus] = useState('idle');
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);

  const onDrop = useCallback((accepted) => {
    setFiles((prev) => [
      ...prev,
      ...accepted.map((f, i) => ({ file: f, id: `${Date.now()}-${i}` })),
    ]);
  }, []);

  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const reset = () => {
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setFiles([]);
    setStatus('idle');
    setResults([]);
    setError(null);
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setStatus('loading');
    setError(null);
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setResults([]);

    try {
      const converted = await convertImage(files.map((f) => f.file), format, quality);
      setResults(converted);
      setStatus('success');
    } catch (err) {
      setError(err.message || 'Conversion failed. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Convert Images
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Convert images between JPEG, PNG, WebP, GIF, and BMP formats.
        </p>
      </div>

      {/* Drop Zone */}
      <DropZone
        onDrop={onDrop}
        accept={{ 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tiff'] }}
        label="Drag & drop image files here"
        hint="JPEG, PNG, WebP, GIF, BMP, TIFF supported"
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
              {files.length} image{files.length !== 1 ? 's' : ''} selected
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
            {files.map(({ file, id }) => (
              <li
                key={id}
                className="flex items-center gap-3 px-4 py-3 border-b last:border-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: 'var(--bg-tertiary)' }}
                >
                  <ImageIcon size={14} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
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

      {/* Options */}
      {files.length > 0 && (
        <div
          className="rounded-xl border p-5 space-y-5"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Conversion Options
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Format */}
            <div className="space-y-2">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Output Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-primary)',
                }}
              >
                {FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Quality */}
            <div className="space-y-2">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Quality — <span style={{ color: 'var(--accent)' }}>{quality}%</span>
              </label>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full mt-1"
              />
              <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                <span>Smaller file</span>
                <span>Best quality</span>
              </div>
            </div>
          </div>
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

      {/* Results */}
      {status === 'success' && results.length > 0 && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{ borderColor: 'var(--success-border)', background: 'var(--bg-secondary)' }}
        >
          <div
            className="flex items-center gap-2 px-4 py-3 border-b"
            style={{ borderColor: 'var(--success-border)', background: 'var(--success-bg)' }}
          >
            <CheckCircle2 size={15} style={{ color: 'var(--success-text)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--success-text)' }}>
              {results.length} file{results.length !== 1 ? 's' : ''} converted successfully
            </span>
          </div>
          <ul>
            {results.map((result, i) => (
              <li
                key={i}
                className="flex items-center justify-between px-4 py-3 border-b last:border-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <p className="text-sm truncate flex-1 mr-4" style={{ color: 'var(--text-primary)' }}>
                  {result.name}
                </p>
                <a
                  href={result.url}
                  download={result.name}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold text-white flex-shrink-0"
                  style={{ background: 'var(--accent)' }}
                >
                  <Download size={12} />
                  Download
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Action */}
      <div>
        <button
          onClick={handleConvert}
          disabled={files.length === 0 || status === 'loading'}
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
              Converting…
            </>
          ) : (
            <>
              <RefreshCw size={15} />
              Convert to {FORMATS.find((f) => f.value === format)?.label}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
