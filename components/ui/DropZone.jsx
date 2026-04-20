'use client';

import { useDropzone } from 'react-dropzone';
import { UploadCloud } from 'lucide-react';
import clsx from 'clsx';

export default function DropZone({ onDrop, accept, maxFiles, label, hint }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxFiles,
  });

  return (
    <div
      {...getRootProps()}
      className={clsx(
        'relative border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-150'
      )}
      style={{
        borderColor: isDragActive ? 'var(--accent)' : 'var(--border)',
        background: isDragActive ? 'var(--accent-light)' : 'transparent',
      }}
      onMouseEnter={(e) => {
        if (!isDragActive) {
          e.currentTarget.style.borderColor = 'var(--accent)';
          e.currentTarget.style.background = 'var(--accent-light)';
        }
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
        className="w-12 h-12 rounded-full flex items-center justify-center mb-4 transition-colors"
        style={{
          background: isDragActive ? 'var(--accent)' : 'var(--bg-tertiary)',
        }}
      >
        <UploadCloud
          size={22}
          strokeWidth={1.75}
          style={{ color: isDragActive ? 'white' : 'var(--text-secondary)' }}
        />
      </div>

      <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
        {isDragActive ? 'Drop files here' : label ?? 'Drag & drop files here'}
      </p>
      <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
        {hint ?? 'or click to browse'}
      </p>
    </div>
  );
}
