'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckSquare,
  Cpu,
  Database,
  Layers,
  MessageSquare,
  Plus,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react';

type ArchitectureCardItem = {
  title: string;
  subtitle: string;
  desc: string;
  icon: LucideIcon;
};

const ARCH_COL1: ArchitectureCardItem[] = [
  {
    title: 'Knowledge & Decisions',
    subtitle: 'Workspace Core',
    desc: 'Capture a channel discussion directly into Knowledge with links back to the source message, so decisions stay discoverable.',
    icon: BookOpen,
  },
  {
    title: 'Accountable Tasks',
    subtitle: 'Delivery & Planning',
    desc: 'Switch between Board, Table, Timeline, and Calendar views with dependencies, subtasks, recurrence, and full activity diffs.',
    icon: CheckSquare,
  },
];

const ARCH_COL2: ArchitectureCardItem[] = [
  {
    title: 'Zero Lock-in Core',
    subtitle: 'AI Optional',
    desc: 'Folio works completely normally even with AI disabled — chat, tasks, notes, calendar, and teams stay ready out of the box.',
    icon: Cpu,
  },
  {
    title: 'Connected Team Chat',
    subtitle: 'Messaging & Inbox',
    desc: 'Real-time spaces, DMs, threads, mentions, reactions, and file uploads keep conversations and work items in a single work record.',
    icon: MessageSquare,
  },
];

const ARCH_COL3: ArchitectureCardItem[] = [
  {
    title: 'Human-in-the-Loop',
    subtitle: 'Folie Proposals',
    desc: 'Ask Folie to propose a task from conversation context — inspect the owner, due date, and description before anything writes.',
    icon: Bot,
  },
  {
    title: 'Personal MCP Access',
    subtitle: 'Scoped Governance',
    desc: 'Connect Codex, Claude, or ChatGPT through scoped personal MCP tokens that inherit your workspace boundaries and revocable access controls.',
    icon: Terminal,
  },
];

const TUTORIAL_STEPS = [
  {
    step: 'Step 01',
    title: 'Create your workspace',
    subtitle: 'Multi-workspace open signup',
    desc: 'Every visitor can bootstrap an isolated workspace with its own owner role, default #general space, and Folie DM.',
    bullets: [
      'Open /signup from the landing page',
      'Enter name, email, password & workspace name',
      'Each signup creates an isolated organization',
      'Invite teammates anytime from Settings → Members',
    ],
    ctaLabel: 'Open /signup',
    ctaHref: '/signup',
  },
  {
    step: 'Step 02',
    title: 'Explore core workspace',
    subtitle: 'Zero AI keys required',
    desc: 'Skip AI setup on /setup-ai if you just want to test collaboration — every core productivity surface works immediately.',
    bullets: [
      'Spaces, DMs, threads & unread triage',
      'Tasks across Board, Table, Timeline & Calendar',
      'Markdown notes, Knowledge graph & ICS calendar',
      'Contacts module & team permission controls',
    ],
    ctaLabel: 'Open /dashboard',
    ctaHref: '/dashboard',
  },
  {
    step: 'Step 03',
    title: 'Connect Folie AI',
    subtitle: 'Governed proposals & approvals',
    desc: 'Configure OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter, or local Ollama in Settings → AI to unlock agent drafting with human review.',
    bullets: [
      'Draft tasks straight from chat threads',
      'Inspect proposed changes in Approval queue',
      'Configure workspace & agent trust tiers',
      'Audit every run via execution receipts',
    ],
    ctaLabel: 'Configure AI on /setup-ai',
    ctaHref: '/setup-ai',
  },
  {
    step: 'Step 04',
    title: 'Integrate MCP & deploy',
    subtitle: 'CLI, Docker & external clients',
    desc: 'Run locally with Node.js + pnpm or deploy containers backed by PostgreSQL 16 with pgvector semantic search.',
    bullets: [
      'Generate scoped MCP tokens in Settings',
      'Connect Claude, Codex, or ChatGPT clients',
      'Run locally with pnpm dev (Web :3000, API :3001)',
      'Deploy stack with docker compose up -d',
    ],
    ctaLabel: 'Sign in on /login',
    ctaHref: '/login',
  },
];

const FAQS = [
  {
    q: 'How can a new user or reviewer test Folio?',
    a: 'Click Get started to open /signup and create your own isolated workspace as owner. Each user gets separate spaces, tasks, notes, and settings, and teammates can join your workspace via invite links generated in Settings → Members.',
  },
  {
    q: 'Does Folio work without an AI API key?',
    a: 'Yes. Real-time chat, task boards, tables, timelines, notes, knowledge, calendars, people, and teams are all enabled without configuring any AI provider. Click Skip for now on /setup-ai to go straight to /dashboard.',
  },
  {
    q: 'How are Folie AI and Agent Employees governed?',
    a: 'Folie proposals wait in your Approval queue until reviewed and accepted. Workspace trust levels, individual Agent Employee trust policies, scoped MCP tokens, and immutable execution receipts keep every write visible and accountable.',
  },
  {
    q: 'Can I connect Claude, Codex, or ChatGPT to Folio?',
    a: 'Yes. Folio provides an MCP Connections setup flow where members can connect personal MCP clients over streamable HTTP using scoped, revocable tokens that inherit their exact workspace permissions.',
  },
];

function ArchitectureCard({ item }: { item: ArchitectureCardItem }) {
  const Icon = item.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45 }}
      className="rounded-[16px] bg-[#0f0f0f] border border-white/[0.06] p-6 flex flex-col justify-between gap-6"
    >
      <p className="text-[14px] leading-[21px] text-[#e5e5e5]">{item.desc}</p>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[14px] font-semibold text-white">{item.title}</p>
          <p className="text-[13px] text-[#737373]">{item.subtitle}</p>
        </div>
        <div className="w-10 h-10 rounded-[10px] bg-[#171717] border border-white/[0.06] flex items-center justify-center text-[#f94500] shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </motion.div>
  );
}

export function TestimonialsPricingFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="bg-[#0a0a0a] text-white">
      {/* Architecture & Core Capabilities Grid */}
      <section id="testimonials" className="mx-auto max-w-[1297px] px-5 py-20 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-[803px] text-center mb-14"
        >
          <h2 className="text-[34px] sm:text-[42px] md:text-[48px] font-semibold leading-[1.08] md:leading-[48px] tracking-[-0.025em] text-white">
            Built for accountable work from chat to action
          </h2>
          <p className="mt-4 text-[16px] md:text-[20px] leading-[1.4] md:leading-[28px] text-[#a1a1a1]">
            Every surface shares one permission-aware work record across people, Folie, and external MCP agents.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
          <div className="flex flex-col gap-3">
            {ARCH_COL1.map((item) => (
              <ArchitectureCard key={item.title} item={item} />
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {ARCH_COL2.map((item) => (
              <ArchitectureCard key={item.title} item={item} />
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {ARCH_COL3.map((item) => (
              <ArchitectureCard key={item.title} item={item} />
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {/* Highlight Stat 1: 4 Views */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="relative rounded-[16px] overflow-hidden p-6 flex flex-col justify-between flex-1 min-h-[168px]"
              style={{
                background: 'linear-gradient(135deg, #c93400 0%, #f94500 50%, #ff852f 100%)',
              }}
            >
              <img
                src="/accretion/images/8xSnMFnXZM58crUFdItnM8L8bNc.png"
                alt=""
                className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-60"
              />
              <div className="relative z-10">
                <div className="text-[36px] font-semibold leading-none text-white">4 Views</div>
                <div className="mt-2 text-[14px] font-medium text-white/90">
                  Board, Table, Timeline &amp; Calendar
                </div>
              </div>
              <div className="relative z-10 mt-6 flex items-center gap-2 text-white/95 text-[13px] font-medium">
                <Layers className="w-4 h-4" />
                <span>Unified Task Substrate</span>
              </div>
            </motion.div>

            {/* Highlight Stat 2: Open Source Stack */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="rounded-[16px] bg-[#0f0f0f] border border-white/[0.06] p-6 flex flex-col justify-between flex-1 min-h-[168px]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[32px] font-semibold leading-none text-white">MIT</span>
                  <ShieldCheck className="w-5 h-5 text-[#f94500]" />
                </div>
                <div className="mt-2 text-[14px] text-[#a1a1a1]">Open-Source &amp; Auditable Receipts</div>
              </div>
              <div className="mt-6 flex items-center gap-2 text-white/85 text-[13px] font-medium">
                <Database className="w-4 h-4 text-[#f94500]" />
                <span>PostgreSQL 16 + pgvector</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Quick Start & Tutorial Walkthrough Section */}
      <section id="pricing" className="mx-auto max-w-[1297px] px-5 py-20 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-[803px] text-center mb-14"
        >
          <h2 className="text-[36px] md:text-[48px] font-semibold leading-[1.08] md:leading-[48px] tracking-[-0.025em] text-white">
            Quick start &amp; walkthrough
          </h2>
          <p className="mt-4 text-[16px] md:text-[20px] leading-[1.4] md:leading-[28px] text-[#a1a1a1]">
            Follow these four steps to create your own workspace, explore core workflows, and optionally enable AI or MCP.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
          {TUTORIAL_STEPS.map((item) => (
            <div
              key={item.step}
              className="relative rounded-[16px] bg-[#0f0f0f] border border-white/[0.06] hover:border-white/[0.12] transition-colors p-6 flex flex-col justify-between min-h-[440px] overflow-hidden"
            >
              <div className="relative z-10">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#171717] border border-white/[0.08] text-[11px] font-mono text-[#ff852f]">
                  {item.step}
                </span>
                <h3 className="mt-4 text-[22px] font-semibold leading-tight text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-[13px] font-medium text-[#737373]">{item.subtitle}</p>
                <p className="mt-3 text-[13.5px] leading-[20px] text-[#a1a1a1]">{item.desc}</p>
              </div>

              <div className="relative z-10 mt-6 space-y-6">
                <ul className="space-y-2.5">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-[13.5px] text-[#d4d4d4]">
                      <Check className="w-4 h-4 text-[#f94500] shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={item.ctaHref}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-[10px] text-[14px] font-medium transition-colors bg-[#171717] hover:bg-[#212121] border border-white/[0.08] text-white"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mx-auto max-w-[1297px] px-5 pt-16 pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <h2 className="text-[34px] md:text-[48px] font-semibold leading-[1.08] md:leading-[48px] tracking-[-0.025em] text-white">
              Frequently asked questions
            </h2>
            <p className="mt-4 text-[16px] leading-[22.4px] text-[#a1a1a1]">
              How Folio handles workspaces, AI providers, MCP access, and deployment.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-[14px] bg-[#0f0f0f] border border-white/[0.06] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <h6 className="text-[16px] md:text-[18px] font-medium leading-[22px] text-white">
                      {item.q}
                    </h6>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="shrink-0 text-[#a1a1a1]"
                    >
                      <Plus className="w-5 h-5" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.12, 0.23, 0.5, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 text-[15px] leading-[22px] text-[#a1a1a1] border-t border-white/[0.05] pt-4">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
