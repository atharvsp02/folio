'use client';

import Link from 'next/link';
import { AuthShell } from '@/components/brand/auth-shell';

export default function ForgotPasswordPage() {
  return (
    <AuthShell maxWidthClass="max-w-[420px]">
      <h1 className="text-[1.25rem] font-semibold leading-tight" style={{ color: 'var(--on-surface)' }}>
        Ask your admin for a recovery link
      </h1>

      <p className="text-[0.875rem] leading-relaxed" style={{ color: 'var(--on-surface-variant)' }}>
        Self-hosted Folio doesn&apos;t send password emails. To reset your password, ask any owner or admin in your workspace to open <strong style={{ color: 'var(--on-surface)' }}>Settings → People</strong>, open your name, choose <strong style={{ color: 'var(--on-surface)' }}>Recovery link</strong> under Admin actions, and share the link it generates.
      </p>

      <p className="text-[0.8125rem] leading-relaxed" style={{ color: 'var(--on-surface-variant)' }}>
        Recovery links expire after 24 hours and work once. You&apos;ll be asked to set a new password before signing in.
      </p>

      <Link
        href="/login"
        className="w-full h-11 font-semibold text-[0.875rem] mt-2 active:scale-[0.98] flex items-center justify-center rounded-[10px] hover:bg-[#ff6207] transition-colors"
        style={{ background: 'var(--primary-container)', color: '#FFFFFF' }}
      >
        Back to sign in
      </Link>
    </AuthShell>
  );
}
