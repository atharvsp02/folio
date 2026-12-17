import type { MouseEvent as ReactMouseEvent } from 'react';
import { ACCRETION_SVGS } from '@/components/landing/accretion-assets';

type LogoProps = {
  variant?: 'wordmark' | 'icon';
  className?: string;
  priority?: boolean;
};

export function isFolieUser({ name, email }: { name?: string | null; email?: string | null }): boolean {
  if (email === 'folio-agent@system.local') return true;
  const trimmed = name?.trim();
  return trimmed === 'Folie' || trimmed === 'Folio';
}

export function FolieAvatar({
  size = 36,
  className = '',
  title = 'Folie',
  onClick,
}: {
  size?: number;
  className?: string;
  title?: string;
  onClick?: (e: ReactMouseEvent<HTMLElement>) => void;
}) {
  const iconSize = Math.max(16, Math.round(size * 0.72));
  return (
    <div
      title={title}
      onClick={onClick}
      className={`flex items-center justify-center flex-shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        color: 'var(--on-surface)',
      }}
    >
      <svg
        viewBox={ACCRETION_SVGS.logoMark.viewBox}
        aria-hidden="true"
        style={{ width: iconSize, height: iconSize, color: 'var(--on-surface)' }}
        dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
      />
    </div>
  );
}

/**
 * Vector orbital brand mark & Folio wordmark matching the landing navbar lockup.
 */
export function Logo({ variant = 'wordmark', className }: LogoProps) {
  if (variant === 'icon') {
    return (
      <svg
        viewBox={ACCRETION_SVGS.logoMark.viewBox}
        aria-label="Folio"
        role="img"
        className={className ?? 'w-6 h-6'}
        style={{ color: 'var(--on-surface)' }}
        dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none leading-none ${className ?? ''}`}
      style={{ color: 'var(--on-surface)' }}
    >
      <svg
        viewBox={ACCRETION_SVGS.logoMark.viewBox}
        aria-hidden="true"
        className="w-6 h-6 shrink-0"
        dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
      />
      <span
        className="font-semibold tracking-[0.03em] leading-none"
        style={{
          fontFamily: 'var(--font-sans)',
          fontSize: '1rem',
        }}
      >
        Folio
      </span>
    </span>
  );
}
