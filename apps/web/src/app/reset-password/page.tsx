'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/brand/auth-shell';
import { useLinkToken } from '@/lib/use-link-token';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function ResetPasswordPage() {
  const token = useLinkToken();
  return <ResetPasswordContent key={token} token={token} />;
}

function ResetPasswordContent({ token }: { token: string | null | undefined }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Reset failed');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (token === undefined) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--surface-lowest)' }} />
    );
  }

  if (!token) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: 'var(--surface-lowest)' }}
      >
        <div className="text-center flex flex-col gap-4">
          <p className="text-[0.875rem]" style={{ color: 'var(--error)' }}>
            Reopen the original password recovery link to continue.
          </p>
          <Link href="/forgot-password" className="text-[0.875rem] underline underline-offset-4"
            style={{ color: 'var(--primary)' }}>
            Request a new reset link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AuthShell subtitle="Choose a strong password for your account" maxWidthClass="max-w-[400px]">
          <div className="space-y-1 text-center">
            <h1 className="text-[1.25rem] font-semibold" style={{ color: 'var(--on-surface)', letterSpacing: '-0.01em' }}>
              Set new password
            </h1>
          </div>

          {success ? (
            <div className="flex flex-col gap-4 text-center">
              <div className="px-4 py-3 text-[0.8125rem] rounded-[10px]"
                style={{ background: 'rgba(34,197,94,0.14)', color: 'var(--status-green)' }}>
                Password has been reset successfully.
              </div>
              <Link href="/login" className="text-[0.875rem] underline underline-offset-4"
                style={{ color: 'var(--primary)' }}>
                Sign in with your new password
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="px-4 py-3 text-[0.8125rem] rounded-[10px]"
                  style={{ background: 'rgba(147,0,10,0.3)', color: 'var(--error)' }}>
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label className="text-[0.6875rem] font-semibold uppercase"
                  style={{ color: 'var(--on-surface-variant)', letterSpacing: '0.05em' }}>
                  New Password
                </label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-4 text-[0.875rem] outline-none rounded-[10px]"
                  style={{
                    background: 'var(--surface-container)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--on-surface)',
                  }}
                  required minLength={8} />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[0.6875rem] font-semibold uppercase"
                  style={{ color: 'var(--on-surface-variant)', letterSpacing: '0.05em' }}>
                  Confirm Password
                </label>
                <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-4 text-[0.875rem] outline-none rounded-[10px]"
                  style={{
                    background: 'var(--surface-container)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--on-surface)',
                  }}
                  required minLength={8} />
              </div>

              <button type="submit" disabled={loading}
                className="w-full h-11 font-semibold text-[0.875rem] mt-2 disabled:opacity-50 active:scale-[0.98] rounded-[10px] hover:bg-[#ff6207] transition-colors"
                style={{
                  background: 'var(--primary-container)',
                  color: '#FFFFFF',
                  border: 'none',
                }}>
                {loading ? 'Resetting...' : 'Reset password'}
              </button>
            </form>
          )}
    </AuthShell>
  );
}
