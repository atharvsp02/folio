import type { ReactNode } from 'react';
import Link from 'next/link';
import { Logo } from './logo';

type AuthShellProps = {
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  topSlot?: ReactNode;
};

/**
 * Shared Obsidian & Fire-Orange authentication shell matching the Folio landing aesthetic.
 */
export function AuthShell({
  subtitle,
  children,
  footer,
  maxWidthClass = 'max-w-[420px]',
  topSlot,
}: AuthShellProps) {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 py-12 relative overflow-hidden"
      style={{ background: 'var(--surface-lowest)' }}
    >
      {/* Obsidian horizon ambient glow matching landing dividers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] -z-10"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% -10%, rgba(249, 69, 0, 0.2) 0%, rgba(255, 133, 47, 0.06) 45%, transparent 80%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[280px] -z-10"
        style={{
          background:
            'radial-gradient(ellipse 55% 65% at 50% 110%, rgba(249, 69, 0, 0.12) 0%, transparent 75%)',
        }}
      />

      <main className={`w-full ${maxWidthClass} flex flex-col items-center gap-7 relative z-10`}>
        {/* Brand lockup matching the landing navbar */}
        <div className="flex flex-col items-center gap-3 text-center">
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 rounded-[14px] border transition-colors hover:border-white/[0.16]"
            style={{
              background: 'var(--surface-container-low)',
              borderColor: 'var(--border-default)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.24)',
            }}
          >
            <Logo variant="wordmark" priority />
          </Link>
          {subtitle && (
            <p className="text-[0.875rem] font-normal" style={{ color: 'var(--on-surface-variant)' }}>
              {subtitle}
            </p>
          )}
        </div>

        {topSlot}

        {/* Primary Obsidian Card */}
        <div
          className="w-full p-7 sm:p-8 flex flex-col gap-6 rounded-[16px]"
          style={{
            background: 'var(--surface-dim)',
            border: '1px solid var(--border-default)',
            boxShadow: '0 24px 60px -16px rgba(0, 0, 0, 0.55)',
          }}
        >
          {children}
        </div>

        {footer && (
          <div className="flex flex-col items-center gap-2 text-[0.875rem]" style={{ color: 'var(--outline)' }}>
            {footer}
          </div>
        )}
      </main>
    </div>
  );
}
