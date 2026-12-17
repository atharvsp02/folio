'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  BookOpen,
  Bot,
  Calendar,
  Check,
  Layers,
  MessageSquare,
  Paperclip,
} from 'lucide-react';
import { ACCRETION_SVGS } from './accretion-assets';
import { MemberBadge } from './member-badge';
import { RivePerformance } from './rive-performance';
import { DesktopWebBentoMockup, ShowcaseStage } from './showcase-scenes';

const AUTOMATION_STEPS = [
  'Capture discussion in Chat',
  'Propose task with Folie AI',
  'Review & approve action',
  'Store task & action receipt',
];

const MINI_FEATURES = [
  {
    icon: MessageSquare,
    title: 'Real-time Chat & DMs',
    desc: 'Spaces, threads, mentions, reactions, file sharing, and channel memory tied to work.',
  },
  {
    icon: BookOpen,
    title: 'Knowledge & Decisions',
    desc: 'Capture durable concepts, procedures, decisions, and visual knowledge graphs.',
  },
  {
    icon: Layers,
    title: 'Modules & Apps',
    desc: 'Extend shared records with native Modules like Contacts and Protocol 7 internal Apps.',
  },
  {
    icon: Bot,
    title: 'Provider-Neutral AI',
    desc: 'Connect OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter, or local Ollama — or run with AI off.',
  },
];

const SHOWCASE_TABS = [
  {
    title: 'Keep chat attached to decisions',
    desc: 'Capture team threads directly into Knowledge with source links and context intact.',
  },
  {
    title: 'Turn context into accountable tasks',
    desc: 'Switch effortlessly between Board, Table, Timeline, and Calendar views with dependencies and diffs.',
  },
  {
    title: 'Govern every agent write',
    desc: 'Folie proposals wait in your Approval queue with clear trust tiers and inspectable action receipts.',
  },
  {
    title: 'Expand from quick focus to full workspace',
    desc: 'Notes, read-only ICS calendar feeds, inbox triage, and full-screen task boards in one web app.',
  },
];

export function HorizonDivider({ flip = false }: { flip?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Top divider starts flat at ['end end'] (bottom edge entering viewport = image 1)
  // and swells as it rises toward viewport center (image 2).
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: flip ? ['start 90%', 'end 45%'] : ['end end', 'start 15%'],
  });

  const waveScaleY = useTransform(
    scrollYProgress,
    flip ? [0, 0.25, 0.75, 1] : [0, 0.12, 0.62, 1],
    flip ? [0.06, 0.14, 1.05, 0.95] : [0.06, 0.12, 1.08, 0.85],
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`w-full h-[220px] sm:h-[270px] md:h-[320px] overflow-hidden leading-none select-none bg-[#f8f6f1] relative z-0 ${
        flip ? '-mt-px -mb-16 md:-mb-24' : '-mt-16 md:-mt-24 -mb-px'
      }`}
    >
      <motion.div
        style={{
          scaleY: waveScaleY,
          transformOrigin: flip ? 'top center' : 'bottom center',
        }}
        className="w-full h-full will-change-transform"
      >
        <img
          src="/accretion/images/7JW5hiKTuIExiSp00XQILMZFt8.png"
          alt=""
          className={`w-full h-full object-fill block ${flip ? 'rotate-180' : ''}`}
        />
      </motion.div>
    </div>
  );
}

export function FeaturesAndShowcase() {
  const [autoStep, setAutoStep] = useState(0);
  const [activeTab, setActiveTab] = useState(1);

  useEffect(() => {
    const id = window.setInterval(() => {
      setAutoStep((prev) => (prev + 1) % AUTOMATION_STEPS.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setActiveTab((prev) => (prev + 1) % SHOWCASE_TABS.length);
    }, 6000);
    return () => window.clearTimeout(id);
  }, [activeTab]);

  return (
    <div className="bg-[#0a0a0a] text-white">
      <HorizonDivider />

      {/* Features Bento Section */}
      <section id="features" className="mx-auto max-w-[1297px] px-5 pt-20 md:pt-28 pb-20">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.12, 0.23, 0.5, 1] }}
          className="mx-auto max-w-[841px] text-center mb-16"
        >
          <h2 className="text-[34px] sm:text-[42px] md:text-[48px] font-semibold leading-[1.06] md:leading-[48px] tracking-[-0.025em] text-white">
            One workspace for people and governed AI
          </h2>
          <p className="mt-4 text-[16px] md:text-[20px] leading-[1.4] md:leading-[28px] text-[#a1a1a1]">
            Chat, tasks, knowledge, calendar, approvals, and action receipts — unified and self-hosted.
          </p>
        </motion.div>

        {/* 3-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Tall Card: Multi-view Web App Workspace (6 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.12, 0.23, 0.5, 1] }}
            className="lg:col-span-6 h-[520px] md:h-[630px] rounded-[15px] bg-[#0f0f0f] border border-white/[0.06] flex flex-col justify-between overflow-hidden"
          >
            <div className="p-7 md:p-9">
              <h5 className="text-[20px] font-semibold leading-[24px] text-white">
                Multi-view desktop web workspace
              </h5>
              <p className="mt-2.5 text-[15px] leading-[22px] text-[#a1a1a1] max-w-[460px]">
                Review task boards, switch to tables or timelines, triage inbox mentions, and approve agent actions in one browser workspace.
              </p>
            </div>
            <div className="relative flex-1 flex items-end justify-center overflow-hidden px-4">
              <DesktopWebBentoMockup />
            </div>
          </motion.div>

          {/* Center Column: Infrastructure + Live Collaboration (3 cols) */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            {/* Performance Rive Card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.12, 0.23, 0.5, 1] }}
              className="h-[308px] rounded-[15px] bg-[#0f0f0f] border border-white/[0.06] flex flex-col justify-between overflow-hidden"
            >
              <div className="h-[170px] w-full overflow-hidden">
                <RivePerformance />
              </div>
              <div className="px-6 pb-6 pt-2">
                <h6 className="text-[18px] font-semibold leading-[22px] text-white">
                  PostgreSQL + pgvector core
                </h6>
                <p className="mt-2 text-[14px] leading-[19.6px] text-[#a1a1a1]">
                  Fast workspace retrieval and live sockets running on hardware you control.
                </p>
              </div>
            </motion.div>

            {/* Live Collaboration Card — crisp HTML card with non-overlapping corner cursors */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.12, 0.23, 0.5, 1] }}
              className="h-[306px] rounded-[15px] bg-[#0f0f0f] border border-white/[0.06] flex flex-col justify-between overflow-hidden p-6"
            >
              <div className="relative h-[160px] flex items-center justify-center px-2">
                <div className="relative w-full max-w-[264px] rounded-[12px] bg-[#161616] border border-white/[0.08] p-3.5 shadow-lg space-y-2.5">
                  {/* Card Meta Row */}
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-[#737373]">
                      <Calendar className="w-3 h-3" />
                      Due Today
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2e1f16] border border-[#ca8a04]/35 text-[#faaf01] text-[10px] font-medium">
                      Medium
                    </span>
                  </div>

                  {/* Clear inline editable title with typing caret */}
                  <div className="inline-flex items-center gap-1 rounded-[6px] bg-[#1e1e1e] border border-white/[0.12] px-2.5 py-1 text-[13px] font-medium text-white max-w-full">
                    <span className="truncate">Approve release checklist</span>
                    <motion.span
                      animate={{ opacity: [1, 0, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="inline-block w-[1.5px] h-3.5 bg-[#ff852f] shrink-0"
                    />
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between pt-0.5">
                    <div className="flex -space-x-1.5">
                      <MemberBadge initials="EL" tone="orange" size="sm" ringClass="ring-2 ring-[#161616]" />
                      <MemberBadge initials="FA" tone="slate" size="sm" ringClass="ring-2 ring-[#161616]" />
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[#737373]">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#212121]">
                        <Paperclip className="w-2.5 h-2.5" /> 3
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#212121]">
                        <MessageSquare className="w-2.5 h-2.5" /> 2
                      </span>
                    </div>
                  </div>
                </div>

                {/* Animated Cursor: Owner (clear of card text, positioned top-left margin) */}
                <motion.div
                  animate={{ x: [0, 5, -2, 0], y: [0, -3, 2, 0] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -top-1 left-0 flex items-center gap-0.5 pointer-events-none"
                >
                  <span className="px-2 py-0.5 rounded-full bg-[#f94500] text-white text-[10px] font-medium shadow-md">
                    Eng Lead
                  </span>
                  <svg
                    viewBox={ACCRETION_SVGS.cursor.viewBox}
                    className="w-3.5 h-3.5 text-[#f94500] -ml-0.5 mt-3"
                    dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.cursor.inner }}
                  />
                </motion.div>

                {/* Animated Cursor: Folie AI (clear of card counters, positioned bottom-right margin) */}
                <motion.div
                  animate={{ x: [0, -5, 3, 0], y: [0, 3, -2, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -bottom-1 right-0 flex items-center gap-0.5 pointer-events-none"
                >
                  <svg
                    viewBox={ACCRETION_SVGS.cursor.viewBox}
                    className="w-3.5 h-3.5 text-[#f94500] -mr-0.5 -mt-3 -scale-x-100"
                    dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.cursor.inner }}
                  />
                  <span className="px-2 py-0.5 rounded-full bg-[#f94500] text-white text-[10px] font-medium shadow-md">
                    Folie AI
                  </span>
                </motion.div>
              </div>

              <div>
                <h6 className="text-[18px] font-semibold leading-[22px] text-white">
                  Shared human &amp; agent presence
                </h6>
                <p className="mt-1.5 text-[14px] leading-[19.6px] text-[#a1a1a1]">
                  Collaborate across threads, comments, drafts, and activity diffs in real time.
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Governed Loop (3 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.12, 0.23, 0.5, 1] }}
            className="lg:col-span-3 h-[540px] md:h-[630px] rounded-[15px] p-6 flex flex-col justify-between overflow-hidden relative"
            style={{
              background:
                'radial-gradient(120% 90% at 80% 10%, #ff852f 0%, #f94500 45%, #a32200 100%)',
            }}
          >
            {/* Subtle pixel dot grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
                backgroundSize: '14px 14px',
              }}
            />

            {/* Animated Core Loop Stepper */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 py-4">
              {AUTOMATION_STEPS.map((label, idx) => {
                const isActive = idx === autoStep;
                return (
                  <div key={label} className="w-full flex flex-col items-center">
                    <motion.div
                      animate={{
                        scale: isActive ? 1.03 : 1,
                        backgroundColor: isActive ? 'rgba(28, 12, 4, 0.72)' : 'rgba(28, 12, 4, 0.42)',
                        borderColor: isActive ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.14)',
                      }}
                      transition={{ duration: 0.3 }}
                      className="w-full max-w-[242px] rounded-full border px-4 py-2.5 flex items-center gap-2.5 text-[12px] font-medium text-white shadow-sm"
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                          isActive
                            ? 'border-[#ff852f] bg-[#ff852f]/20 text-[#ffb16b]'
                            : 'border-white/25 text-transparent'
                        }`}
                      >
                        {isActive && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span className="truncate">{label}</span>
                    </motion.div>
                    {idx < AUTOMATION_STEPS.length - 1 && (
                      <div className="h-5 w-px bg-white/25 mt-2 -mb-3 relative">
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white/30 bg-[#c93400]" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 pt-2">
              <h6 className="text-[18px] font-semibold leading-[22px] text-white">
                Governed approvals
              </h6>
              <p className="mt-2 text-[14px] leading-[19.6px] text-white/85">
                Inspect agent proposals before execution and audit every completed action with receipts.
              </p>
            </div>
          </motion.div>
        </div>

        {/* 4-Column Mini Feature Strip */}
        <div className="mt-16 pt-14 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {MINI_FEATURES.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: i * 0.06, ease: [0.12, 0.23, 0.5, 1] }}
              className="flex flex-col items-start"
            >
              <div className="w-10 h-10 rounded-[10px] bg-[#ff6207]/15 border border-[#ff6207]/25 flex items-center justify-center text-[#ff6207] mb-4">
                <Icon className="w-4 h-4" />
              </div>
              <h6 className="text-[18px] font-semibold leading-[22px] text-white">{title}</h6>
              <p className="mt-2 text-[14px] leading-[19.6px] text-[#a1a1a1]">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Sticky Video Showcase Section */}
      <section className="mx-auto max-w-[1297px] px-5 py-20 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Side: Heading + Interactive Tabs (screencast-faithful border progress) */}
          <div className="lg:col-span-4 flex flex-col justify-between lg:min-h-[618px]">
            <div>
              <h3 className="text-[30px] md:text-[36px] font-semibold leading-[1.12] tracking-[-0.02em] text-white">
                One connected record from conversation to completion
              </h3>
              <p className="mt-3 text-[16px] leading-[22.4px] text-[#a1a1a1]">
                Keep discussions, tasks, durable knowledge, and governed agent activity linked together.
              </p>
            </div>

            <div className="mt-10 space-y-1">
              {SHOWCASE_TABS.map((tab, idx) => {
                const isActive = idx === activeTab;
                return (
                  <button
                    key={tab.title}
                    type="button"
                    onClick={() => setActiveTab(idx)}
                    className="w-full text-left py-4 border-t border-white/[0.1] group cursor-pointer relative"
                  >
                    {isActive && (
                      <motion.div
                        key={`progress-${activeTab}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 6, ease: 'linear' }}
                        style={{ transformOrigin: 'left' }}
                        className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#f94500] via-[#ff852f] to-[#9333ea]"
                      />
                    )}
                    <h6
                      className={`text-[18px] font-medium leading-[21.6px] transition-colors ${
                        isActive ? 'text-white' : 'text-[#737373] group-hover:text-[#d4d4d4]'
                      }`}
                    >
                      {tab.title}
                    </h6>
                    {isActive && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                        className="mt-2 text-[15px] leading-[21px] text-[#a1a1a1]"
                      >
                        {tab.desc}
                      </motion.p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side: Interactive Folio Product Stage */}
          <div className="lg:col-span-8">
            <ShowcaseStage activeTab={activeTab} />
          </div>
        </div>
      </section>
    </div>
  );
}
