'use client';

import { useState, useEffect, useRef } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import {
  FileStack,
  Minimize2,
  Scissors,
  ImagePlay,
  ImageDown,
  Zap,
  Clock,
  BarChart3,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const TOOLS = [
  {
    title: 'PDF Merge',
    description: 'Combine multiple PDF files into a single, clean document in seconds.',
    icon: FileStack,
    href: '/pdf-merge',
    accentColor: '#6366f1',
    features: ['Drag & drop reorder', 'Up to 20 files', '50 MB per file', 'One-click download'],
    formats: ['PDF'],
  },
  {
    title: 'PDF Compress',
    description: 'Reduce a PDF to a target size — set it in KB, MB, or GB and download the smaller file.',
    icon: Minimize2,
    href: '/pdf-compress',
    accentColor: '#10b981',
    features: ['Custom target size', 'KB / MB / GB units', 'Lossless + lossy passes', 'Best-effort guarantee'],
    formats: ['PDF'],
  },
  {
    title: 'PDF Split',
    description: 'Split a PDF by page ranges, fixed-size chunks, or one file per page — or extract just the pages you need.',
    icon: Scissors,
    href: '/pdf-split',
    accentColor: '#f59e0b',
    features: ['Custom page ranges', 'Fixed-size chunks', 'Extract pages', 'One file per page'],
    formats: ['PDF'],
  },
  {
    title: 'Image Convert',
    description: 'Convert images between JPEG, PNG, WebP, GIF, and BMP with quality control.',
    icon: ImagePlay,
    href: '/image-convert',
    accentColor: '#8b5cf6',
    features: ['Quality control slider', 'Batch convert', 'Multiple formats', 'ZIP download'],
    formats: ['JPEG', 'PNG', 'WebP', 'GIF', 'BMP'],
  },
  {
    title: 'Image to PDF',
    description: 'Turn images into PDFs — one combined document or individual files per image.',
    icon: ImageDown,
    href: '/image-to-pdf',
    accentColor: '#06b6d4',
    features: ['Combined or individual', 'Drag to reorder', 'Auto page sizing', 'TIFF support'],
    formats: ['JPEG', 'PNG', 'WebP', 'GIF', 'BMP', 'TIFF'],
  },
];

const STATS = [
  { label: 'Tools Available', value: 5, display: '5', icon: Zap },
  { label: 'Avg. Process Time', value: null, display: '< 2s', icon: Clock },
  { label: 'Formats Supported', value: null, display: '6+', icon: BarChart3 },
];

function useCountUp(target, duration = 800, enabled = false) {
  const [count, setCount] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!enabled || target === null) return;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration, enabled]);

  return count;
}

function StatCard({ stat, index, visible }) {
  const animated = useCountUp(stat.value, 700, visible && stat.value !== null);
  const displayValue = stat.value !== null ? String(animated) : stat.display;

  return (
    <div
      className="rounded-xl border p-4 flex items-center gap-4"
      style={{
        borderColor: 'var(--border)',
        background: 'var(--bg-secondary)',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(12px)',
        transition: `opacity 400ms ease ${index * 80}ms, transform 400ms ease ${index * 80}ms`,
      }}
    >
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'var(--accent-light)' }}
      >
        <stat.icon size={18} strokeWidth={1.75} style={{ color: 'var(--accent)' }} />
      </div>
      <div>
        <p className="text-xl font-bold leading-none" style={{ color: 'var(--text-primary)' }}>
          {displayValue}
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
          {stat.label}
        </p>
      </div>
    </div>
  );
}

function ToolCard({ tool, index, visible }) {
  const [hovered, setHovered] = useState(false);
  const { title, description, icon: Icon, href, accentColor, features, formats } = tool;

  return (
    <Link
      href={href}
      className="group rounded-xl border flex flex-col gap-4 transition-all overflow-hidden"
      style={{
        borderColor: hovered ? accentColor + '66' : 'var(--border)',
        background: 'var(--bg-secondary)',
        boxShadow: hovered ? `0 4px 24px ${accentColor}18` : 'none',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(16px)',
        transition: `opacity 450ms ease ${index * 100 + 200}ms, transform 450ms ease ${index * 100 + 200}ms, border-color 200ms ease, box-shadow 200ms ease`,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Accent bar */}
      <div
        style={{
          height: 3,
          background: accentColor,
          opacity: hovered ? 1 : 0,
          transition: 'opacity 200ms ease',
        }}
      />

      <div className="px-5 pb-5 flex flex-col gap-4 flex-1">
        {/* Header row */}
        <div className="flex items-start justify-between">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{
              background: hovered ? accentColor + '28' : accentColor + '18',
              transition: 'background 200ms ease',
            }}
          >
            <Icon
              size={18}
              strokeWidth={1.75}
              style={{ color: accentColor }}
            />
          </div>
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
          >
            Available
          </span>
        </div>

        {/* Title + description */}
        <div className="space-y-1">
          <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        </div>

        {/* Feature list — expands on hover */}
        <div
          style={{
            maxHeight: hovered ? 120 : 0,
            opacity: hovered ? 1 : 0,
            overflow: 'hidden',
            transition: 'max-height 280ms ease, opacity 220ms ease',
          }}
        >
          <ul className="space-y-1.5">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={11} strokeWidth={2.5} style={{ color: accentColor, flexShrink: 0 }} />
                {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Format pills */}
        <div
          style={{
            maxHeight: hovered ? 40 : 0,
            opacity: hovered ? 1 : 0,
            overflow: 'hidden',
            transition: 'max-height 280ms ease 40ms, opacity 220ms ease 40ms',
          }}
        >
          <div className="flex flex-wrap gap-1">
            {formats.map((fmt) => (
              <span
                key={fmt}
                className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                style={{ background: accentColor + '18', color: accentColor }}
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div
          className="flex items-center gap-1 text-xs font-medium mt-auto"
          style={{ color: accentColor }}
        >
          Open tool
          <ArrowRight
            size={12}
            style={{
              transform: hovered ? 'translateX(4px)' : 'translateX(0)',
              transition: 'transform 200ms ease',
            }}
          />
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  return (
    <AppLayout pageTitle="Dashboard">
      <div className="max-w-4xl mx-auto space-y-10">

        {/* Hero */}
        <div
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(10px)',
            transition: 'opacity 350ms ease, transform 350ms ease',
          }}
        >
          <h1
            className="text-[26px] font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Welcome to Converter
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Fast, professional file conversion tools — all in one place.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STATS.map((stat, i) => (
            <StatCard key={stat.label} stat={stat} index={i} visible={visible} />
          ))}
        </div>

        {/* Tools */}
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-widest mb-4"
            style={{
              color: 'var(--text-tertiary)',
              opacity: visible ? 1 : 0,
              transition: 'opacity 400ms ease 150ms',
            }}
          >
            Available Tools
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TOOLS.map((tool, i) => (
              <ToolCard key={tool.title} tool={tool} index={i} visible={visible} />
            ))}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
