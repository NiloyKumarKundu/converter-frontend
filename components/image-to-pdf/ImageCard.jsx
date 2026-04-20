'use client';

import { useEffect, useState } from 'react';
import { X, ImageIcon } from 'lucide-react';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function ImageCard({ file, index, onRemove, isDragOverlay = false }) {
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const ext = file.name.split('.').pop().toUpperCase();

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
      {/* Image preview — square crop */}
      <div className="relative w-full" style={{ paddingTop: '100%' }}>
        <div className="absolute inset-0">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={file.name}
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center animate-pulse"
              style={{ background: 'var(--bg-tertiary)' }}
            >
              <ImageIcon size={24} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)' }} />
            </div>
          )}
        </div>

        {/* Order badge */}
        <div
          className="absolute top-2 left-2 w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold z-10"
          style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
        >
          {index + 1}
        </div>

        {/* Format chip */}
        <div
          className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-semibold z-10"
          style={{
            background: 'rgba(0,0,0,0.52)',
            color: '#fff',
            backdropFilter: 'blur(4px)',
          }}
        >
          {ext}
        </div>

        {/* Remove button — appears on hover */}
        {!isDragOverlay && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="absolute top-2 right-2 z-10 w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: 'rgba(239,68,68,0.9)', color: '#fff' }}
            title="Remove"
          >
            <X size={12} strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-1.5">
          <ImageIcon size={11} strokeWidth={1.75} className="flex-shrink-0" style={{ color: 'var(--accent)' }} />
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
