'use client';

import { ListOrdered, Rows3, FileOutput, Files } from 'lucide-react';

export const SPLIT_MODES = [
  {
    id: 'ranges',
    icon: ListOrdered,
    label: 'Custom ranges',
    description: 'Each range you enter becomes its own PDF.',
    color: '#6366f1',
  },
  {
    id: 'fixed',
    icon: Rows3,
    label: 'Fixed size',
    description: 'A new PDF every N pages.',
    color: '#8b5cf6',
  },
  {
    id: 'extract',
    icon: FileOutput,
    label: 'Extract pages',
    description: 'Pull selected pages into a single PDF.',
    color: '#10b981',
  },
  {
    id: 'burst',
    icon: Files,
    label: 'Every page',
    description: 'One PDF for each page.',
    color: '#f59e0b',
  },
];

export default function SplitModeSelector({ mode, onChange, disabled }) {
  // Radio-group keyboard pattern: one tab stop, arrow keys move (and select) within the group
  const handleKeyDown = (e) => {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    const index = SPLIT_MODES.findIndex((m) => m.id === mode);
    const next = SPLIT_MODES[(index + delta + SPLIT_MODES.length) % SPLIT_MODES.length];
    onChange(next.id);
    e.currentTarget.querySelector(`[data-mode="${next.id}"]`)?.focus();
  };

  return (
    <div className="space-y-1.5">
      <p id="split-mode-label" className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        Split mode
      </p>
      <div
        role="radiogroup"
        aria-labelledby="split-mode-label"
        onKeyDown={disabled ? undefined : handleKeyDown}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {SPLIT_MODES.map(({ id, icon: Icon, label, description, color }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              data-mode={id}
              onClick={() => onChange(id)}
              disabled={disabled}
              className="text-left rounded-xl border-2 p-3 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: active ? color : 'var(--border)',
                background: active ? color + '0d' : 'var(--bg-secondary)',
                outlineColor: 'var(--accent)',
              }}
              onMouseEnter={(e) => {
                if (!active && !e.currentTarget.disabled) e.currentTarget.style.borderColor = color + '66';
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.borderColor = 'var(--border)';
              }}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: active ? color + '22' : 'var(--bg-tertiary)' }}
                >
                  <Icon size={15} strokeWidth={1.75} style={{ color: active ? color : 'var(--text-secondary)' }} />
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold" style={{ color: active ? color : 'var(--text-primary)' }}>
                      {label}
                    </p>
                    {/* Radio indicator */}
                    <div
                      className="ml-auto w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                      style={{ borderColor: active ? color : 'var(--border)' }}
                    >
                      {active && <div className="w-2 h-2 rounded-full" style={{ background: color }} />}
                    </div>
                  </div>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
