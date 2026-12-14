'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/brand/auth-shell';
import { TwoStepEnrolment } from '@/components/two-step-enrolment';
import { safePostLoginDestination } from '@/lib/auth-context';
import { takeEnrolReason, takeEnrolToken } from '@/lib/two-step';
import { dropUnbackedOAuthMarker } from '@/lib/oauth-popup-marker';

/**
 * Where an owner or admin who must have two-step verification lands after
 * their password, and where anyone who signed in with a recovery code sets
 * up a new authenticator: the enrol-only token from sign-in can do nothing
 * else.
 */
export default function TwoStepSetupPage() {
  const [enrolToken, setEnrolToken] = useState<string | null | undefined>(undefined);
  const [afterRecoveryCode, setAfterRecoveryCode] = useState(false);

  useEffect(() => {
    // `from=oauth` (a page without COOP) only while this tab returns to /oauth/authorize.
    if (dropUnbackedOAuthMarker()) return;
    setEnrolToken(takeEnrolToken());
    setAfterRecoveryCode(takeEnrolReason() === 'recovery_code');
  }, []);

  const finish = () => {
    const destination = safePostLoginDestination(sessionStorage.getItem('folio-redirect-after-login'));
    sessionStorage.removeItem('folio-redirect-after-login');
    // A full load, so the app starts on the session issued by enrolment.
    window.location.assign(destination ?? '/dashboard');
  };

  return (
    <AuthShell
      maxWidthClass="max-w-[440px]"
      topSlot={(
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-[1.125rem] font-semibold" style={{ color: 'var(--foreground)' }}>
            {afterRecoveryCode ? 'Set up a new authenticator' : 'Set up two-step verification'}
          </h1>
          <p className="text-[0.875rem]" style={{ color: 'var(--on-surface-variant)' }}>
            {afterRecoveryCode
              ? 'You signed in with a recovery code. Set up two-step verification on a new authenticator before you continue. Until you finish, your old authenticator still works and nothing else opens.'
              : 'Owners and admins of this workspace need it before they can sign in.'}
          </p>
        </div>
      )}
    >
      {enrolToken === undefined ? null : enrolToken ? (
        <TwoStepEnrolment enrolToken={enrolToken} onFinished={finish} />
      ) : (
        <p className="text-[0.875rem]" style={{ color: 'var(--on-surface-variant)' }}>
          This page opens after you sign in.{' '}
          <Link href="/login" className="underline underline-offset-4" style={{ color: 'var(--primary)' }}>Sign in</Link>
        </p>
      )}
    </AuthShell>
  );
}
