'use client';

import {
  Download,
  FileText,
  FileArchive,
  RotateCcw,
  CheckCircle2,
  X,
  Files,
  BookOpen,
  HardDrive,
  FileDown,
  Scissors,
} from 'lucide-react';
import { SPLIT_MODES } from './SplitModeSelector';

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

export default function SplitResultPanel({ result, onDismiss, onSplitAgain, isSplitting }) {
  const { downloadUrl, filename, mode, outputCount, outputPages, originalSize, outputSize, isZip } = result;
  const modeLabel = SPLIT_MODES.find((m) => m.id === mode)?.label ?? mode;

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
            Split complete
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
        {/* File icon */}
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: isZip ? '#f59e0b22' : '#fef2f2' }}
        >
          {isZip
            ? <FileArchive size={22} strokeWidth={1.75} style={{ color: '#f59e0b' }} />
            : <FileText size={22} strokeWidth={1.75} style={{ color: '#dc2626' }} />
          }
        </div>

        {/* File info */}
        <div className="flex flex-col gap-2 flex-1 min-w-0">
          <p
            className="font-semibold text-sm leading-none truncate"
            style={{ color: 'var(--text-primary)' }}
            title={filename}
          >
            {filename}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <StatChip icon={Files} label={`${outputCount} file${outputCount !== 1 ? 's' : ''}`} />
            {outputPages > 0 && (
              <StatChip icon={BookOpen} label={`${outputPages} page${outputPages !== 1 ? 's' : ''}`} />
            )}
            <StatChip icon={HardDrive} label={`Original ${formatSize(originalSize)}`} />
            <StatChip icon={FileDown} label={`Output ${formatSize(outputSize)}`} />
            <StatChip icon={Scissors} label={modeLabel} accent />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Split again — subtle */}
          <button
            onClick={onSplitAgain}
            disabled={isSplitting}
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
            Split again
          </button>

          {/* Download — primary */}
          <a
            href={downloadUrl}
            download={filename}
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
