export type BadgeTone = 'orange' | 'dark' | 'slate' | 'emerald';

const TONE_CLASSES: Record<BadgeTone, string> = {
  orange: 'bg-[#f94500]/20 text-[#ff852f] border-[#f94500]/40',
  dark: 'bg-[#222222] text-[#e5e5e5] border-white/[0.12]',
  slate: 'bg-[#1e293b] text-[#93c5fd] border-[#3b82f6]/30',
  emerald: 'bg-[#143326] text-[#34d399] border-[#22c55e]/30',
};

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-4 h-4 text-[7px]',
  sm: 'w-5 h-5 text-[8.5px]',
  md: 'w-6 h-6 text-[9.5px]',
};

/** Clean monogram avatar chip replacing template stock portrait photos. */
export function MemberBadge({
  initials,
  tone = 'dark',
  size = 'sm',
  ringClass = 'ring-2 ring-[#141414]',
}: {
  initials: string;
  tone?: BadgeTone;
  size?: 'xs' | 'sm' | 'md';
  ringClass?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full border font-semibold tracking-tight shrink-0 select-none ${TONE_CLASSES[tone]} ${SIZE_CLASSES[size]} ${ringClass}`}
    >
      {initials}
    </span>
  );
}
