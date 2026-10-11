'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import {
  LayoutDashboard,
  FileStack,
  Minimize2,
  Scissors,
  ImagePlay,
  ImageDown,
  Settings,
  HelpCircle,
  Repeat2,
  ChevronRight,
} from 'lucide-react';

const NAV = [
  {
    label: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
  },
  {
    group: 'PDF Tools',
    items: [
      { label: 'Merge PDFs', href: '/pdf-merge', icon: FileStack },
      { label: 'Compress PDF', href: '/pdf-compress', icon: Minimize2 },
      { label: 'Split PDF', href: '/pdf-split', icon: Scissors },
    ],
  },
  {
    group: 'Image Tools',
    items: [
      { label: 'Convert Image', href: '/image-convert', icon: ImagePlay },
      { label: 'Image to PDF', href: '/image-to-pdf', icon: ImageDown },
    ],
  },
];

function NavItem({ item, pathname }) {
  const isActive = pathname === item.href;
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={clsx(
        'group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all',
        isActive ? 'shadow-sm' : ''
      )}
      style={
        isActive
          ? {
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-foreground)',
            }
          : {
              color: 'var(--text-secondary)',
            }
      }
      onMouseEnter={(e) => {
        if (!isActive) e.currentTarget.style.background = 'var(--bg-tertiary)';
      }}
      onMouseLeave={(e) => {
        if (!isActive) e.currentTarget.style.background = 'transparent';
      }}
    >
      <Icon size={15} strokeWidth={isActive ? 2.25 : 1.75} className="flex-shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {isActive && <ChevronRight size={13} className="opacity-60 flex-shrink-0" />}
    </Link>
  );
}

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 md:hidden"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={clsx(
          'flex-shrink-0 flex flex-col h-full border-r z-30 transition-all duration-200 ease-in-out overflow-hidden',
          'fixed md:relative',
          open ? 'translate-x-0' : '-translate-x-full md:-translate-x-0 md:w-0'
        )}
        style={{
          width: 'var(--sidebar-width)',
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center gap-3 px-4 h-14 border-b flex-shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div
            className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--accent)' }}
          >
            <Repeat2 size={14} color="white" strokeWidth={2.5} />
          </div>
          <span
            className="font-bold text-[15px] tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Converter
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV.map((item, i) => {
            if (item.href) {
              return <NavItem key={i} item={item} pathname={pathname} />;
            }
            return (
              <div key={i} className="space-y-0.5">
                <p
                  className="px-3 text-[10px] font-semibold uppercase tracking-widest mb-2"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  {item.group}
                </p>
                {item.items.map((sub, j) => (
                  <NavItem key={j} item={sub} pathname={pathname} />
                ))}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div
          className="px-3 py-4 border-t space-y-0.5 flex-shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          {[
            { label: 'Settings', href: '/settings', icon: Settings },
            { label: 'Help & Support', href: '/help', icon: HelpCircle },
          ].map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Icon size={15} strokeWidth={1.75} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </aside>
    </>
  );
}
