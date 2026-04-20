'use client';

import { Layers2, Files } from 'lucide-react';

const MODES = [
  {
    id: 'combined',
    icon: Layers2,
    label: 'Combined PDF',
    description: 'All images merged into a single PDF document, in the order shown.',
    exampleInput: '1.jpg, 2.jpg, 3.jpg',
    exampleOutput: 'combined.pdf',
    color: '#6366f1',
  },
  {
    id: 'individual',
    icon: Files,
    label: 'Individual PDFs',
    description: 'Each image is converted into its own separate PDF file.',
    exampleInput: '1.jpg, 2.jpg, 3.jpg',
    exampleOutput: '1.pdf,  2.pdf,  3.pdf',
    color: '#8b5cf6',
  },
];

export default function ModeSelector({ mode, onChange }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {MODES.map(({ id, icon: Icon, label, description, exampleInput, exampleOutput, color }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className="text-left rounded-xl border-2 p-4 transition-all duration-150"
            style={{
              borderColor: active ? color : 'var(--border)',
              background: active ? color + '0d' : 'var(--bg-secondary)',
            }}
            onMouseEnter={(e) => {
              if (!active) e.currentTarget.style.borderColor = color + '66';
            }}
            onMouseLeave={(e) => {
              if (!active) e.currentTarget.style.borderColor = 'var(--border)';
            }}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: active ? color + '22' : 'var(--bg-tertiary)' }}
              >
                <Icon size={17} strokeWidth={1.75} style={{ color: active ? color : 'var(--text-secondary)' }} />
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: active ? color : 'var(--text-primary)' }}
                  >
                    {label}
                  </p>
                  {/* Radio indicator */}
                  <div
                    className="ml-auto w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                    style={{
                      borderColor: active ? color : 'var(--border)',
                      background: 'transparent',
                    }}
                  >
                    {active && (
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ background: color }}
                      />
                    )}
                  </div>
                </div>

                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {description}
                </p>

                {/* Example */}
                <div
                  className="mt-3 rounded-lg px-3 py-2 text-[10px] font-mono space-y-0.5"
                  style={{ background: 'var(--bg-tertiary)' }}
                >
                  <p style={{ color: 'var(--text-tertiary)' }}>
                    Input:{'  '}<span style={{ color: 'var(--text-secondary)' }}>{exampleInput}</span>
                  </p>
                  <p style={{ color: 'var(--text-tertiary)' }}>
                    Output: <span style={{ color: active ? color : 'var(--text-secondary)', fontWeight: 600 }}>{exampleOutput}</span>
                  </p>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
