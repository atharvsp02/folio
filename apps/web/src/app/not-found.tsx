import Link from 'next/link';
import { AuthShell } from '@/components/brand/auth-shell';

export default function NotFound() {
  return (
    <AuthShell maxWidthClass="max-w-[420px]">
      <div className="text-center space-y-2">
        <h1 className="text-[1.5rem] font-semibold" style={{ color: 'var(--on-surface)', letterSpacing: '-0.02em' }}>
          Page not found
        </h1>
        <p className="text-[0.875rem]" style={{ color: 'var(--outline)' }}>
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
      </div>

      <Link
        href="/dashboard"
        className="w-full h-11 px-5 flex items-center justify-center text-[0.875rem] font-semibold text-white active:scale-[0.98] rounded-[10px] hover:bg-[#ff6207] transition-colors"
        style={{ background: 'var(--primary-container)' }}
      >
        Go to Dashboard
      </Link>
    </AuthShell>
  );
}
