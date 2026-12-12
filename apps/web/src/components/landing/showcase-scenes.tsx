'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  CheckSquare,
  FileText,
  Filter,
  Hash,
  Home,
  Inbox,
  Layers,
  ListFilter,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { ACCRETION_SVGS } from './accretion-assets';
import { MemberBadge } from './member-badge';

/**
 * Bento Card 1: Multi-view Folio Desktop Web App preview
 * (no mobile/iPhone mockup — matches web-only workspace).
 */
export function DesktopWebBentoMockup() {
  return (
    <div className="relative w-full h-full flex items-end justify-center pt-2 px-4 select-none overflow-hidden">
      {/* Subtle Background Workspace Grid behind focus panel */}
      <div
        aria-hidden="true"
        className="w-full max-w-[560px] grid grid-cols-3 gap-2.5 opacity-35 pb-2 pointer-events-none"
      >
        {[
          {
            col: 'To Do',
            card: 'Publish release readiness checklist',
            tag: 'Low',
            date: 'Due Fri',
          },
          {
            col: 'In Progress',
            card: 'Upgrade pgvector hybrid retrieval',
            tag: 'High',
            date: 'Due Today',
          },
          {
            col: 'Shipped',
            card: 'Live inbox notification receipts',
            tag: 'Done',
            date: 'Shipped',
          },
        ].map((item) => (
          <div key={item.col} className="space-y-2">
            <div className="text-[10px] font-medium text-[#737373] px-1">{item.col}</div>
            <div className="rounded-[10px] bg-[#161616] border border-white/[0.06] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] text-[#737373]">
                <span>{item.date}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-[#a1a1a1]">{item.tag}</span>
              </div>
              <p className="text-[11px] text-white/80 leading-snug line-clamp-2">{item.card}</p>
            </div>
            <div className="rounded-[10px] bg-[#161616] border border-white/[0.06] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] text-[#737373]">
                <span>Due Mon</span>
                <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-[#a1a1a1]">Medium</span>
              </div>
              <p className="text-[11px] text-white/75 leading-snug">Verify Contacts CSV schema</p>
            </div>
          </div>
        ))}
      </div>

      {/* Centered Crisp Web App Window Panel */}
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-[332px] sm:w-[372px] rounded-t-[16px] bg-[#111111] border-x border-t border-white/[0.1] p-4 pb-2 shadow-[0_-14px_45px_rgba(0,0,0,0.85)]"
      >
        {/* Browser Chrome Bar */}
        <div className="flex items-center justify-between gap-3 pb-2.5 mb-2.5 border-b border-white/[0.06]">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-white/15" />
            <span className="w-2 h-2 rounded-full bg-white/15" />
            <span className="w-2 h-2 rounded-full bg-white/15" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#d4d4d4] whitespace-nowrap shrink-0">
            <svg
              viewBox={ACCRETION_SVGS.logoMark.viewBox}
              className="w-3.5 h-3.5 text-white shrink-0"
              dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
            />
            <span>Core Workspace</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#737373] shrink-0">
            <Filter className="w-3 h-3" />
            <ListFilter className="w-3 h-3" />
            <Layers className="w-3 h-3" />
          </div>
        </div>

        {/* View Switcher Bar */}
        <div className="flex items-center justify-between gap-2 mb-3 whitespace-nowrap">
          <div className="flex items-center gap-1 text-[10px]">
            <span className="px-2 py-1 rounded-[6px] bg-[#1e1e1e] text-white border border-white/[0.08] font-medium">
              Board
            </span>
            <span className="px-2 py-1 text-[#737373]">Table</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10.5px] text-[#d4d4d4] shrink-0">
            <span>In Progress</span>
            <span className="w-4 h-4 rounded-full bg-[#e26b08]/20 text-[#ff852f] text-[9px] font-semibold flex items-center justify-center">
              3
            </span>
          </div>
        </div>

        {/* Web Task Cards */}
        <div className="space-y-2 pb-2">
          <div className="rounded-[11px] bg-[#171717] border border-white/[0.07] p-3 space-y-2">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="inline-flex items-center gap-1 text-[#737373]">
                <Calendar className="w-2.5 h-2.5" /> Due Today
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#442512] text-[#ff852f] border border-[#e26b08]/30 font-medium">
                High
              </span>
            </div>
            <p className="text-[12.5px] font-medium text-white leading-snug">
              Upgrade pgvector semantic retrieval
            </p>
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center -space-x-1">
                <MemberBadge initials="EL" tone="orange" size="xs" ringClass="ring-1 ring-[#171717]" />
                <MemberBadge initials="BE" tone="emerald" size="xs" ringClass="ring-1 ring-[#171717]" />
                <span className="w-4 h-4 rounded-full bg-[#262626] text-[8px] text-[#d4d4d4] flex items-center justify-center">
                  +2
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[9.5px] text-[#737373]">
                <MessageSquare className="w-2.5 h-2.5" /> 6
              </span>
            </div>
          </div>

          <div className="rounded-[11px] bg-[#171717] border border-white/[0.07] p-3 space-y-2">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="inline-flex items-center gap-1 text-[#737373]">
                <Calendar className="w-2.5 h-2.5" /> Due Tomorrow
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#212121] text-[#a1a1a1] border border-white/[0.06]">
                Low
              </span>
            </div>
            <p className="text-[12.5px] font-medium text-white leading-snug">
              Configure Ollama local inference
            </p>
            <div className="flex items-center justify-between pt-0.5">
              <MemberBadge initials="SY" tone="slate" size="xs" ringClass="ring-1 ring-[#171717]" />
              <span className="inline-flex items-center gap-1 text-[9.5px] text-[#737373]">
                <MessageSquare className="w-2.5 h-2.5" /> 3
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** Tab 0: Keep chat attached to decisions */
function SceneChatToDecision() {
  return (
    <div className="w-full h-full bg-[#f8f6f1] flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-[540px] space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-[16px] bg-[#111111] border border-white/[0.08] p-5 shadow-xl space-y-3"
        >
          <div className="flex items-center justify-between text-[11px] text-[#737373]">
            <span className="inline-flex items-center gap-1.5 text-[#ff852f] font-medium">
              <Hash className="w-3.5 h-3.5" /> eng-release
            </span>
            <span>Just now</span>
          </div>
          <div className="flex items-start gap-3">
            <MemberBadge initials="EL" tone="orange" size="md" ringClass="ring-2 ring-[#111111] w-8 h-8 text-[11px]" />
            <div className="space-y-1.5">
              <div className="text-[13px] font-semibold text-white">Eng Lead</div>
              <p className="text-[13.5px] leading-relaxed text-[#d4d4d4]">
                Let&apos;s standardize workspace search on <span className="text-white font-medium">PostgreSQL 16 + pgvector HNSW</span>{' '}
                and keep raw transcripts out of Durable Knowledge.
              </p>
            </div>
          </div>
        </motion.div>

        <div className="flex justify-center">
          <motion.div
            animate={{ y: [0, 4, 0], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171717] text-[11px] font-medium text-[#ff852f] shadow-md"
          >
            <BookOpen className="w-3 h-3" /> Captured into Knowledge with source link
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="rounded-[16px] bg-[#161616] border border-[#f94500]/30 p-5 shadow-xl space-y-2.5"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#ff852f] font-semibold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" /> Decision Record
            </span>
            <span className="px-2 py-0.5 rounded bg-[#22c55e]/15 text-[#22c55e] font-medium">Durable</span>
          </div>
          <div className="text-[15px] font-semibold text-white">
            Hybrid pgvector retrieval architecture
          </div>
          <p className="text-[12.5px] text-[#a1a1a1]">
            Linked to #eng-release · Available to Folie &amp; scoped MCP clients
          </p>
        </motion.div>
      </div>
    </div>
  );
}

/** Tab 1: Screencast 08-18-57 — Card stack sliding upward with expanding glowing green disc on cream */
const STACK_CARDS = [
  {
    key: '#CORE-18',
    title: 'Upgrade pgvector hybrid semantic retrieval',
    tags: [
      { label: 'Search', cls: 'bg-[#1f2937] text-[#60a5fa]' },
      { label: 'In Progress', cls: 'bg-[#2e1f16] text-[#e26b08]' },
    ],
    attach: 3,
    comments: 6,
  },
  {
    key: '#CORE-22',
    title: 'Publish release readiness checklist to Docs',
    tags: [
      { label: 'Release', cls: 'bg-[#2e1222] text-[#f472b6]' },
      { label: 'To Do', cls: 'bg-[#1e1e1e] text-[#d4d4d4]' },
    ],
    attach: 5,
    comments: 7,
  },
  {
    key: '#CORE-24',
    title: 'Review Folie AI proposal from #eng-release',
    tags: [
      { label: 'Folie Draft', cls: 'bg-[#2e1222] text-[#db2777]' },
      { label: 'Approval', cls: 'bg-[#2e1f16] text-[#ff852f]' },
    ],
    attach: 2,
    comments: 4,
  },
  {
    key: '#CORE-25',
    title: 'Enable read-only ICS team calendar feed',
    tags: [
      { label: 'Calendar', cls: 'bg-[#143326] text-[#34d399]' },
      { label: 'Backlog', cls: 'bg-[#1e1e1e] text-[#a1a1a1]' },
    ],
    attach: 1,
    comments: 2,
  },
];

function SceneTaskStack() {
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const delayMs = step === STACK_CARDS.length ? 520 : 1180;
    const timer = window.setTimeout(() => {
      if (step >= STACK_CARDS.length) {
        setCycle((c) => c + 1);
        setStep(0);
      } else {
        setStep((s) => s + 1);
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [step]);

  return (
    <div className="relative w-full h-full bg-[#f8f6f1] flex items-center justify-center p-6 overflow-hidden">
      {/* Crisp Solid Pastel-Lime Circle expanding once per active card (exact match to Screencast 18-41-33) */}
      {step < STACK_CARDS.length && (
        <motion.div
          key={`lime-${cycle}-${step}`}
          aria-hidden="true"
          data-testid="green-radial-disc"
          initial={{ scale: 0.22, opacity: 0.96 }}
          animate={{ scale: 1.22, opacity: [0.96, 0.92, 0] }}
          transition={{
            duration: 1.08,
            times: [0, 0.62, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute w-[590px] h-[590px] rounded-full"
          style={{ backgroundColor: '#c0ee8b' }}
        />
      )}

      {/* Opaque Solid Obsidian Card Deck — cards remain opacity:1 at all times so text never bleeds through */}
      <motion.div
        key={`deck-${cycle}`}
        initial={cycle > 0 ? { y: 310 } : false}
        animate={{ y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-[310px] sm:w-[348px] h-[168px]"
      >
        {STACK_CARDS.map((card, i) => {
          const popped = i < step;
          const offset = i - step;
          const isFront = offset === 0;
          const targetY = popped ? -430 : Math.min(offset, 3) * 11;
          const targetScale = popped ? 1 : 1 - Math.min(offset, 3) * 0.036;

          return (
            <motion.div
              key={card.key}
              initial={false}
              animate={{
                y: targetY,
                scale: targetScale,
              }}
              transition={{
                duration: popped ? 0.46 : 0.36,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ zIndex: STACK_CARDS.length - i }}
              className="absolute inset-x-0 top-0 rounded-[14px] bg-[#141414] border border-white/[0.1] p-5 shadow-[0_14px_30px_rgba(0,0,0,0.28)] overflow-hidden"
            >
              {/* Soft emerald-lime diagonal card sheen on the active top card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: isFront ? 1 : 0,
                  background:
                    'linear-gradient(125deg, transparent 40%, rgba(132, 204, 22, 0.22) 76%, rgba(74, 222, 128, 0.14) 100%)',
                }}
              />

              <div className="relative z-10 flex items-start justify-between gap-2 mb-3">
                <h5 className="text-[15.5px] font-semibold text-white leading-snug">
                  {card.title}
                </h5>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#60a5fa] shrink-0">
                  <FileText className="w-3.5 h-3.5" /> {card.comments}
                </span>
              </div>

              <div className="relative z-10 flex flex-wrap gap-1.5 text-[11px] mb-4">
                <span className="px-2 py-0.5 rounded-full bg-[#1e1e1e] text-[#d4d4d4] font-mono">
                  {card.key}
                </span>
                {card.tags.map((t) => (
                  <span key={t.label} className={`px-2 py-0.5 rounded-full font-medium ${t.cls}`}>
                    {t.label}
                  </span>
                ))}
              </div>

              <div className="relative z-10 flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-2">
                  <div className="flex items-center -space-x-1.5">
                    <MemberBadge initials="EL" tone="orange" size="md" ringClass="ring-2 ring-[#141414]" />
                    <MemberBadge initials="FA" tone="slate" size="md" ringClass="ring-2 ring-[#141414]" />
                    <span className="w-6 h-6 rounded-full bg-[#242424] text-[10px] font-medium text-[#d4d4d4] flex items-center justify-center ring-2 ring-[#141414]">
                      +5
                    </span>
                  </div>
                  <span className="w-6 h-6 rounded-full border border-dashed border-white/20 flex items-center justify-center text-[#737373]">
                    <Plus className="w-3 h-3" />
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-[11px] text-[#737373]">
                  <span className="inline-flex items-center gap-1">
                    <Paperclip className="w-3 h-3 text-[#9333ea]" /> {card.attach}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-[#e26b08]" /> {card.comments}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}

/** Tab 2: Govern every agent write (matches closeup approval card at 00:37–00:42) */
function SceneGovernedApproval() {
  return (
    <div className="w-full h-full bg-[#f8f6f1] flex items-center justify-center p-6 sm:p-10">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[460px] rounded-[20px] bg-[#111111] border border-white/[0.1] p-6 sm:p-7 shadow-[0_30px_70px_rgba(10,10,10,0.28)] space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#ff852f]">
              <Bot className="w-3.5 h-3.5" /> Folie AI Proposal
            </span>
            <h4 className="text-[20px] font-semibold leading-snug text-white">
              Audit scoped MCP token expiry &amp; rotate keys
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] text-[#a1a1a1] shrink-0">
            <FileText className="w-4 h-4 text-white" /> 2
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-[12px]">
          <span className="px-2.5 py-1 rounded-[7px] bg-[#1c1c1c] text-[#d4d4d4] font-mono">#CORE-24</span>
          <span className="px-2.5 py-1 rounded-[7px] bg-[#2e1f16] text-[#ca8a04] font-medium">Awaiting Approval</span>
          <span className="px-2.5 py-1 rounded-[7px] bg-[#1c1c1c] text-[#a1a1a1]">MCP Access</span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
          <div className="flex items-center -space-x-2">
            {[
              { initials: 'EL', tone: 'orange' as const },
              { initials: 'FA', tone: 'slate' as const },
              { initials: 'OP', tone: 'emerald' as const },
              { initials: 'QA', tone: 'dark' as const },
            ].map((b, i) => (
              <motion.span
                key={b.initials}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.12 }}
                className="inline-flex"
              >
                <MemberBadge
                  initials={b.initials}
                  tone={b.tone}
                  size="md"
                  ringClass="ring-2 ring-[#111111] w-8 h-8 text-[11px]"
                />
              </motion.span>
            ))}
          </div>
          <motion.span
            animate={{ opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#f94500] text-white text-[12px] font-medium"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Approve &amp; Receipt
          </motion.span>
        </div>
      </motion.div>
    </div>
  );
}

/** Tab 3: Screencast 08-20-33 — Narrow compact focus panel expanding into full Desktop Web Workspace, then frosted blur dissolve */
function SceneDesktopWorkspaceMorph() {
  const [phase, setPhase] = useState<'compact' | 'wide' | 'blur'>('wide');

  useEffect(() => {
    let t1: number;
    let t2: number;
    const cycle = () => {
      setPhase('compact');
      t1 = window.setTimeout(() => setPhase('wide'), 1800);
      t2 = window.setTimeout(() => setPhase('blur'), 4200);
    };
    cycle();
    const interval = window.setInterval(cycle, 5400);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const isCompact = phase === 'compact';
  const isBlurred = phase === 'blur';

  return (
    <div className="w-full h-full bg-[#f8f6f1] flex items-center justify-center p-5 sm:p-8 overflow-hidden">
      <motion.div
        layout
        animate={{
          width: isCompact ? 268 : 650,
          borderRadius: isCompact ? 20 : 14,
          filter: isBlurred ? 'blur(9px)' : 'blur(0px)',
          opacity: isBlurred ? 0.45 : 1,
        }}
        transition={{
          layout: { type: 'spring', stiffness: 220, damping: 24 },
          width: { type: 'spring', stiffness: 220, damping: 24 },
          filter: { duration: 0.45 },
          opacity: { duration: 0.45 },
        }}
        className="max-w-full h-[388px] bg-[#0a0a0a] border border-white/[0.1] shadow-2xl overflow-hidden flex"
      >
        {/* Left Sidebar fades/hides smoothly in compact focus view, expands in full web view */}
        {!isCompact && (
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 148 }}
            transition={{ duration: 0.3 }}
            className="bg-[#0d0d0d] border-r border-white/[0.08] p-3 flex flex-col justify-between shrink-0 overflow-hidden"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1 text-white">
                <svg
                  viewBox={ACCRETION_SVGS.logoMark.viewBox}
                  className="w-4 h-4 shrink-0"
                  dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
                />
                <span className="text-[12px] font-semibold tracking-[0.03em]">Folio</span>
              </div>
              <div className="space-y-0.5 text-[10.5px]">
                {[
                  { icon: Home, label: 'Dashboard', active: false },
                  { icon: MessageSquare, label: 'Chat', active: false },
                  { icon: CheckSquare, label: 'Tasks', active: true },
                  { icon: Inbox, label: 'Inbox', active: false },
                  { icon: BookOpen, label: 'Knowledge', active: false },
                  { icon: Settings, label: 'Settings', active: false },
                ].map(({ icon: Icon, label, active }) => (
                  <div
                    key={label}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-[7px] ${
                      active ? 'bg-[#171717] text-white border border-white/[0.08]' : 'text-[#888888]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 px-1 pt-2 border-t border-white/[0.06]">
              <MemberBadge initials="WL" tone="orange" size="sm" ringClass="ring-0" />
              <div className="text-[10px] text-white truncate">Workspace Lead</div>
            </div>
          </motion.div>
        )}

        {/* Right Main Pane — adapts smoothly from compact focus queue to wide 3-column web workspace */}
        <div className="flex-1 flex flex-col min-w-0 p-4 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 gap-2">
            <div className="flex items-center gap-2 text-white min-w-0">
              {isCompact && (
                <svg
                  viewBox={ACCRETION_SVGS.logoMark.viewBox}
                  className="w-4 h-4 shrink-0"
                  dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
                />
              )}
              <div className="text-[13px] font-semibold truncate">Folio Workspace</div>
            </div>
            {!isCompact && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-[#141414] border border-white/[0.06] text-[10px] text-[#737373] shrink-0">
                <Search className="w-2.5 h-2.5" /> Search… ⌘K
              </div>
            )}
          </div>

          <div
            className={`grid gap-2.5 flex-1 overflow-hidden ${
              isCompact ? 'grid-cols-1' : 'grid-cols-3'
            }`}
          >
            {(isCompact
              ? [{ col: 'Today Queue', count: 3, cards: ['Audit MCP token scopes', 'pgvector HNSW retrieval', 'Publish release checklist'] }]
              : [
                  { col: 'To Do', count: 2, cards: ['Publish release checklist', 'Verify ICS feed'] },
                  { col: 'In Progress', count: 2, cards: ['pgvector HNSW retrieval', 'Ollama endpoint setup'] },
                  { col: 'Shipped', count: 3, cards: ['Approval receipts UI', 'Two-step setup flow'] },
                ]
            ).map((col) => (
              <div key={col.col} className="rounded-[10px] bg-[#0f0f0f] border border-white/[0.06] p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-medium text-[#a1a1a1] px-0.5">
                  <span>{col.col}</span>
                  <span>{col.count}</span>
                </div>
                {col.cards.map((title) => (
                  <div
                    key={title}
                    className="rounded-[8px] bg-[#171717] border border-white/[0.06] p-2.5 space-y-1.5"
                  >
                    <p className="text-[11px] font-medium text-white leading-tight">{title}</p>
                    <div className="flex items-center justify-between">
                      <MemberBadge initials="FA" tone="slate" size="xs" ringClass="ring-0" />
                      <CheckCircle2 className="w-3 h-3 text-[#f94500]" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ShowcaseStage({ activeTab }: { activeTab: number }) {
  return (
    <div
      data-testid="showcase-stage"
      className="relative w-full aspect-[4/3] max-h-[618px] rounded-[20px] bg-[#f8f6f1] overflow-hidden shadow-2xl"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.12, 0.23, 0.5, 1] }}
          className="w-full h-full"
        >
          {activeTab === 0 && <SceneChatToDecision />}
          {activeTab === 1 && <SceneTaskStack />}
          {activeTab === 2 && <SceneGovernedApproval />}
          {activeTab === 3 && <SceneDesktopWorkspaceMorph />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
