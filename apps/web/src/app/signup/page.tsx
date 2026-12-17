'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useLinkToken } from '@/lib/use-link-token';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '@/components/brand/auth-shell';

export default function SignupPage() {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [loadStarterWorkspace, setLoadStarterWorkspace] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [passwordError, setPasswordError] = useState('');

  // Memory belongs above the theme hydration remount; failures retain it.
  const setupToken = useLinkToken();

  // Pre-check: does a workspace already exist?
  const [workspaceCheck, setWorkspaceCheck] = useState<'loading' | 'exists' | 'free'>('loading');
  // Self-hosted with the anonymous install ping on: this screen says so. If
  // the check fails, the server may still send it, so say so then too (but
  // not on a hosted setup link, where it is never sent).
  const [installPing, setInstallPing] = useState<'on' | 'off' | 'unknown'>('unknown');

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    fetch(`${apiUrl}/api/auth/has-workspace`)
      .then(async (r) => ({ ok: r.ok, data: await r.json() as { hasWorkspace?: unknown; install_ping?: unknown } | null }))
      .then(({ ok, data }) => {
        setWorkspaceCheck(data?.hasWorkspace ? 'exists' : 'free');
        // Only a good answer can say the ping is off; an error or an odd body is unknown.
        const answered = ok && typeof data?.hasWorkspace === 'boolean';
        setInstallPing(!answered ? 'unknown' : data?.install_ping === true ? 'on' : 'off');
      })
      .catch(() => {
        // On fetch error, fall through to free — the POST will catch it anyway
        setWorkspaceCheck('free');
        setInstallPing('unknown');
      });
  }, []);

  const isDisabled = loading || workspaceCheck === 'loading' || workspaceCheck === 'exists';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPasswordError('');
    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      await signup(name, email, password, orgName, setupToken || undefined, {
        loadStarterWorkspace,
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    background: 'var(--surface-container)',
    border: '1px solid var(--border-strong)',
    borderRadius: '0.625rem',
    color: 'var(--on-surface)',
  };

  const inputDisabledStyle = {
    ...inputStyle,
    opacity: 0.45,
    cursor: 'not-allowed',
  };

  const labelStyle = {
    color: 'var(--on-surface-variant)',
    letterSpacing: '0.05em',
  };

  return (
    <AuthShell
      subtitle="Create your workspace"
      maxWidthClass="max-w-[400px]"
      footer={(
        <p>
          Already have an account?{' '}
          <Link href="/login" className="underline underline-offset-4" style={{ color: 'var(--primary)' }}>
            Sign in
          </Link>
        </p>
      )}
    >
          {/* Workspace-exists banner */}
          {/* Opened from a hosted setup link: the self-hosted wording below would be wrong. */}
          {workspaceCheck === 'exists' && setupToken && (
            <div className="px-4 py-3 text-[0.8125rem] rounded-[10px] leading-relaxed"
              style={{ background: 'rgba(249,69,0,0.08)', color: 'var(--on-surface-variant)', border: '1px solid var(--ghost-border)' }}>
              <strong style={{ color: 'var(--on-surface)' }}>This workspace has already been set up.</strong>
              {' '}If you set it up, <Link href="/login" className="underline underline-offset-4" style={{ color: 'var(--primary)' }}>sign in</Link>.
              {' '}Otherwise, ask the workspace owner for an invite.
            </div>
          )}
          {workspaceCheck === 'exists' && !setupToken && (
            <div className="px-4 py-3 text-[0.8125rem] rounded-[10px] leading-relaxed"
              style={{ background: 'rgba(249,69,0,0.08)', color: 'var(--on-surface-variant)', border: '1px solid var(--ghost-border)' }}>
              <strong style={{ color: 'var(--on-surface)' }}>This Folio workspace is already set up.</strong>
              {' '}Ask your administrator for an invite — self-hosted Folio hosts a single workspace per deployment.
              {' '}This is a current product limitation, not a license restriction.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="px-4 py-3 text-[0.8125rem] rounded-lg"
                style={{ background: 'rgba(147,0,10,0.3)', color: 'var(--error)' }}>
                {error}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label className="text-[0.6875rem] font-semibold uppercase" style={labelStyle}>
                Your Name
              </label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="Full name"
                autoComplete="name"
                autoFocus
                className="w-full h-11 px-4 text-[0.875rem] outline-none"
                style={isDisabled ? inputDisabledStyle : inputStyle}
                disabled={isDisabled}
                required />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[0.6875rem] font-semibold uppercase" style={labelStyle}>
                Email Address
              </label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                inputMode="email"
                className="w-full h-11 px-4 text-[0.875rem] outline-none"
                style={isDisabled ? inputDisabledStyle : inputStyle}
                disabled={isDisabled}
                required />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[0.6875rem] font-semibold uppercase" style={labelStyle}>
                Password
              </label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setPasswordError(''); }}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="w-full h-11 px-4 pr-10 text-[0.875rem] outline-none"
                  style={{
                    ...(isDisabled ? inputDisabledStyle : inputStyle),
                    ...(passwordError ? { borderColor: 'var(--error)' } : {}),
                  }}
                  disabled={isDisabled}
                  minLength={8}
                  required />
                <button type="button" onClick={() => setShowPw(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ color: 'var(--on-surface-variant)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwordError && (
                <span className="text-[0.75rem]" style={{ color: 'var(--error)' }}>{passwordError}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[0.6875rem] font-semibold uppercase" style={labelStyle}>
                Workspace Name
              </label>
              <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)}
                placeholder="Your team or company"
                autoComplete="organization"
                className="w-full h-11 px-4 text-[0.875rem] outline-none"
                style={isDisabled ? inputDisabledStyle : inputStyle}
                disabled={isDisabled}
                required />
            </div>

            <label
              className="flex items-start gap-2.5 text-[0.8125rem] leading-5 cursor-pointer select-none"
              style={{ color: 'var(--on-surface-variant)' }}
            >
              <input
                type="checkbox"
                checked={loadStarterWorkspace}
                onChange={(e) => setLoadStarterWorkspace(e.target.checked)}
                disabled={isDisabled}
                className="mt-0.5 h-4 w-4 rounded accent-[#f94500]"
              />
              <span>
                Load sample starter data{' '}
                <span className="opacity-80">(1 project, 5 tasks, spaces, and guides)</span>
              </span>
            </label>

            <button type="submit" disabled={isDisabled}
              className="w-full h-11 font-semibold text-[0.875rem] mt-2 disabled:opacity-50 active:scale-[0.98] rounded-[10px] hover:bg-[#ff6207] transition-colors"
              style={{
                background: 'var(--primary-container)',
                color: '#FFFFFF',
                border: 'none',
                cursor: isDisabled ? 'not-allowed' : 'pointer',
              }}>
              {workspaceCheck === 'loading' ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Checking...
                </span>
              ) : workspaceCheck === 'exists' ? (
                'Workspace already exists'
              ) : loading ? (
                'Creating workspace...'
              ) : (
                'Create workspace'
              )}
            </button>
            {workspaceCheck === 'free' && (installPing === 'on' || (installPing === 'unknown' && !setupToken)) && (
              <p className="text-[0.75rem] leading-5" style={{ color: 'var(--on-surface-variant)' }}>
                Folio sends an anonymous ping when it&apos;s installed and when someone joins: no names, emails or content.
                {' '}Turn it off with <code className="font-mono">FOLIO_TELEMETRY=off</code>.
              </p>
            )}
          </form>
    </AuthShell>
  );
}
