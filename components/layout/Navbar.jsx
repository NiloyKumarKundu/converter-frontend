'use client';

import { Menu, ChevronRight, Bell } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';

export default function Navbar({ pageTitle, onMenuClick }) {
  return (
    <header
      className="flex-shrink-0 flex items-center justify-between px-4 border-b"
      style={{
        height: 'var(--navbar-height)',
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border)',
      }}
    >
      {/* Left */}
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg transition-colors"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>

        {pageTitle && (
          <nav className="hidden sm:flex items-center gap-1.5 text-sm">
            <span style={{ color: 'var(--text-tertiary)' }}>Converter</span>
            <ChevronRight size={13} style={{ color: 'var(--text-tertiary)' }} />
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {pageTitle}
            </span>
          </nav>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        <button
          className="relative p-2 rounded-lg transition-colors"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          aria-label="Notifications"
        >
          <Bell size={18} strokeWidth={1.75} />
          <span
            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
            style={{ background: 'var(--accent)' }}
          />
        </button>

        <ThemeToggle />

        {/* Avatar */}
        <div
          className="w-7 h-7 rounded-full ml-1 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
          style={{ background: 'var(--accent)' }}
          title="Profile"
        >
          C
        </div>
      </div>
    </header>
  );
}
