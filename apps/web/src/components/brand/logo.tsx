import { ACCRETION_SVGS } from '@/components/landing/accretion-assets';

type LogoProps = {
  variant?: 'wordmark' | 'icon';
  className?: string;
  priority?: boolean;
};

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
