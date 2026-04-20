'use client';

import { usePdfThumbnail } from '@/hooks/usePdfThumbnail';
import { FileText, X, GripVertical, File } from 'lucide-react';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function ThumbnailSkeleton() {
  return (
    <div
      className="w-full h-full rounded-t-xl animate-pulse"
      style={{ background: 'var(--bg-tertiary)' }}
    />
  );
}

function ThumbnailError() {
  return (
    <div
      className="w-full h-full rounded-t-xl flex flex-col items-center justify-center gap-2"
      style={{ background: 'var(--bg-tertiary)' }}
    >
      <File size={32} strokeWidth={1.25} style={{ color: 'var(--text-tertiary)' }} />
      <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
        Preview unavailable
      </span>
    </div>
  );
}

export default function PdfCard({ file, index, onRemove, isDragOverlay = false }) {
  const { dataUrl, pageCount, loading, error } = usePdfThumbnail(file);

  return (
    <div
      className="group relative flex flex-col rounded-xl overflow-hidden select-none"
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        boxShadow: isDragOverlay
          ? '0 20px 40px rgba(0,0,0,0.18)'
          : '0 1px 3px rgba(0,0,0,0.06)',
        cursor: isDragOverlay ? 'grabbing' : 'grab',
      }}
    >
      {/* Thumbnail area — A4 aspect ratio ≈ 1 : 1.414 */}
      <div className="relative w-full" style={{ paddingTop: '141.4%' }}>
        <div className="absolute inset-0">
          {loading && <ThumbnailSkeleton />}
          {error && !loading && <ThumbnailError />}
          {!loading && !error && dataUrl && (
            <img
              src={dataUrl}
              alt={`Page 1 of ${file.name}`}
              className="w-full h-full object-cover rounded-t-xl"
              draggable={false}
            />
          )}
        </div>

        {/* Order badge */}
        <div
          className="absolute top-2 left-2 w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold z-10"
          style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
        >
          {index + 1}
        </div>

        {/* Page count chip */}
        {!loading && !error && pageCount > 0 && (
          <div
            className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-medium z-10"
            style={{
              background: 'rgba(0,0,0,0.55)',
              color: '#fff',
              backdropFilter: 'blur(4px)',
            }}
          >
            {pageCount}p
          </div>
        )}

        {/* Remove button — visible on hover */}
        {!isDragOverlay && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="absolute top-2 right-2 z-10 w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: 'rgba(239,68,68,0.9)', color: '#fff' }}
            title="Remove"
          >
            <X size={12} strokeWidth={2.5} />
          </button>
        )}

        {/* Drag grip indicator — visible on hover */}
        {!isDragOverlay && (
          <div
            className="absolute top-2 right-2 z-10 w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-0 transition-opacity pointer-events-none"
            style={{ background: 'rgba(0,0,0,0.35)', color: '#fff' }}
          >
            <GripVertical size={12} />
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="px-3 py-2.5 border-t"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5">
          <FileText size={12} strokeWidth={1.75} className="flex-shrink-0" style={{ color: 'var(--accent)' }} />
          <p
            className="text-[11px] font-medium truncate flex-1"
            style={{ color: 'var(--text-primary)' }}
            title={file.name}
          >
            {file.name}
          </p>
        </div>
        <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
          {formatSize(file.size)}
        </p>
      </div>
    </div>
  );
}
