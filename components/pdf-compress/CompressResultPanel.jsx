'use client';

import {
  Download,
  FileText,
  RotateCcw,
  CheckCircle2,
  X,
  HardDrive,
  FileDown,
  TrendingDown,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';

function formatSize(bytes) {
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function StatChip({ icon: Icon, label, accent }) {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
      style={
        accent
          ? { background: 'var(--accent-light)', color: 'var(--accent)' }
          : { background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }
      }
    >
      <Icon size={12} strokeWidth={2} />
      {label}
    </div>
  );
}

export default function CompressResultPanel({ result, onDismiss, onCompressAgain, isCompressing }) {
  const { downloadUrl, originalSize, outputSize, pageCount, targetReached } = result;
  const reduction =
    originalSize > 0 ? Math.round((1 - outputSize / originalSize) * 100) : 0;
  const reductionLabel = reduction > 0 ? `${reduction}%` : '< 1%';

  return (
    <div
      className="rounded-2xl overflow-hidden border animate-fade-in"
      style={{ borderColor: 'var(--success-border)' }}
    >
      {/* ── Header strip ── */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{ background: 'var(--success-bg)', borderBottom: '1px solid var(--success-border)' }}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 size={15} strokeWidth={2.25} style={{ color: 'var(--success-text)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--success-text)' }}>
            Compression complete
          </span>
        </div>

        <button
          onClick={onDismiss}
          className="p-1 rounded-md transition-colors"
          style={{ color: 'var(--success-text)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.08)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          aria-label="Dismiss"
        >
          <X size={14} strokeWidth={2} />
        </button>
      </div>

      {/* ── Body ── */}
      <div
        className="flex items-center gap-5 px-5 py-4 flex-wrap"
        style={{ background: 'var(--bg-secondary)' }}
      >
        {/* PDF icon */}
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: '#fef2f2' }}
        >
          <FileText size={22} strokeWidth={1.75} style={{ color: '#dc2626' }} />
        </div>

        {/* File info */}
        <div className="flex flex-col gap-2 flex-1 min-w-0">
          <p className="font-semibold text-sm leading-none" style={{ color: 'var(--text-primary)' }}>
            compressed.pdf
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <StatChip icon={HardDrive} label={`Original ${formatSize(originalSize)}`} />
            <StatChip icon={FileDown} label={`Compressed ${formatSize(outputSize)}`} />
            <StatChip icon={TrendingDown} label={`Reduced ${reductionLabel}`} accent />
            {pageCount > 0 && (
              <StatChip icon={BookOpen} label={`${pageCount} page${pageCount !== 1 ? 's' : ''}`} />
            )}
          </div>

          {/* Target-not-reached warning */}
          {!targetReached && (
            <div
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full w-fit"
              style={{ background: '#fef3c722', color: '#92400e', border: '1px solid #f59e0b44' }}
            >
              <AlertTriangle size={11} strokeWidth={2} style={{ color: '#f59e0b' }} />
              Target not fully reached — smallest achievable result returned
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Compress again — subtle */}
          <button
            onClick={onCompressAgain}
            disabled={isCompressing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text-secondary)',
              background: 'transparent',
            }}
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) e.currentTarget.style.borderColor = 'var(--accent)';
            }}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
          >
            <RotateCcw size={12} strokeWidth={2.25} />
            Compress again
          </button>

          {/* Download — primary */}
          <a
            href={downloadUrl}
            download="compressed.pdf"
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--accent)' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
          >
            <Download size={14} strokeWidth={2.25} />
            Download
          </a>
        </div>
      </div>
    </div>
  );
}
