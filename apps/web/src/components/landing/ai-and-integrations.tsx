'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Globe,
  Layers,
  MessageSquare,
  Paperclip,
  Plus,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { ACCRETION_SVGS } from './accretion-assets';
import {
  AnthropicLogo,
  ClaudeLogo,
  DeepSeekLogo,
  DockerLogo,
  GeminiLogo,
  McpLogo,
  OllamaLogo,
  OpenAILogo,
  OpenRouterLogo,
  PostgresLogo,
} from './brand-icons';
import { MemberBadge, type BadgeTone } from './member-badge';

const AI_CARDS: {
  title: string;
  tag1: string;
  tag2?: string;
  tag3?: string;
  badges: { initials: string; tone: BadgeTone }[];
  count?: string;
  pos: string;
}[] = [
  {
    title: 'Capture release decision into Knowledge',
    tag1: '#KN012',
    tag2: 'Decision',
    tag3: 'Approved',
    badges: [
      { initials: 'EL', tone: 'orange' },
      { initials: 'FA', tone: 'slate' },
    ],
    count: '3',
    pos: 'top-4 left-1/2 -translate-x-1/2',
  },
  {
    title: 'Propose sprint task from #ops thread',
    tag1: '#TK048',
    tag2: 'Folie Draft',
    badges: [
      { initials: 'FA', tone: 'orange' },
      { initials: 'OP', tone: 'dark' },
    ],
    pos: 'top-20 right-[8%]',
  },
  {
    title: 'Verify MCP tool scope & generate action receipt',
    tag1: '#AG009',
    tag2: 'MCP Client',
    badges: [
      { initials: 'MC', tone: 'emerald' },
      { initials: 'QA', tone: 'slate' },
    ],
    pos: 'bottom-6 right-[10%]',
  },
  {
    title: 'Sync read-only ICS schedule context',
    tag1: '#CL014',
    badges: [{ initials: 'BE', tone: 'emerald' }],
    count: '6',
    pos: 'top-36 left-[8%]',
  },
];

const AI_CAPABILITIES = [
  {
    title: 'Propose tasks from threads',
    desc: 'Ask Folie to extract titles, owners, due dates, and source context straight from chat.',
  },
  {
    title: 'Permission-aware context packets',
    desc: 'Retrieve org-wide or channel-specific knowledge cleanly rather than blind transcript dumps.',
  },
  {
    title: 'Trust tiers & approval queues',
    desc: 'Review proposed agent writes before they run and inspect complete execution receipts afterward.',
  },
  {
    title: 'Full workspace without AI keys',
    desc: 'Chat, tasks, notes, knowledge, calendar, and modules work seamlessly even with AI disabled.',
  },
];

type IntegrationItem = {
  name: string;
  icon: ComponentType<{ className?: string }>;
};

const INTEGRATION_GROUPS: {
  id: string;
  title: string;
  count: number;
  desc: string;
  items: IntegrationItem[];
}[] = [
  {
    id: 'providers',
    title: 'AI Providers',
    count: 6,
    desc: 'Configure OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter, or local Ollama without lock-in.',
    items: [
      { name: 'OpenAI', icon: OpenAILogo },
      { name: 'Anthropic', icon: AnthropicLogo },
      { name: 'Gemini', icon: GeminiLogo },
      { name: 'DeepSeek', icon: DeepSeekLogo },
      { name: 'OpenRouter', icon: OpenRouterLogo },
      { name: 'Ollama', icon: OllamaLogo },
    ],
  },
  {
    id: 'clients',
    title: 'Personal MCP & Clients',
    count: 4,
    desc: 'Connect external assistants over scoped HTTP MCP tokens inheriting user permissions.',
    items: [
      { name: 'Claude', icon: ClaudeLogo },
      { name: 'Codex', icon: OpenAILogo },
      { name: 'ChatGPT', icon: OpenAILogo },
      { name: 'HTTP MCP', icon: McpLogo },
    ],
  },
  {
    id: 'modules',
    title: 'Workspace Modules & Feeds',
    count: 4,
    desc: 'Extend your shared work record with native collections, calendars, and connected Apps.',
    items: [
      { name: 'Contacts Module', icon: Layers },
      { name: 'ICS Calendars', icon: Calendar },
      { name: 'Agent Employees', icon: ShieldCheck },
      { name: 'Protocol 7 Apps', icon: Workflow },
    ],
  },
  {
    id: 'infra',
    title: 'Self-Hosted Runtime',
    count: 4,
    desc: 'Operate on standard open-source infrastructure you own end-to-end.',
    items: [
      { name: 'PostgreSQL 16', icon: PostgresLogo },
      { name: 'pgvector Search', icon: PostgresLogo },
      { name: 'Docker Compose', icon: DockerLogo },
      { name: 'Realtime Sockets', icon: Globe },
    ],
  },
];

function IntegrationCard({
  title,
  count,
  desc,
  items,
}: {
  title: string;
  count: number;
  desc: string;
  items: IntegrationItem[];
}) {
  return (
    <div className="rounded-[15px] bg-[#0f0f0f] border border-white/[0.06] p-6 md:p-7 flex flex-col justify-between gap-6">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h5 className="text-[20px] font-semibold leading-[24px] text-white">{title}</h5>
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-[7px] bg-[#171717] border border-white/[0.06] text-[12px] font-medium text-[#a1a1a1]">
            {count}
          </span>
        </div>
        <p className="mt-2.5 text-[14px] leading-[19.6px] text-[#a1a1a1]">{desc}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {items.map(({ name, icon: Icon }) => (
          <div
            key={name}
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#171717] border border-white/[0.06] px-3 py-2 text-[13px] font-medium text-[#e5e5e5] hover:border-white/[0.14] transition-colors"
          >
            <Icon className="w-3.5 h-3.5 text-[#ff852f] shrink-0" />
            <span>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiAndIntegrations() {
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [aiExpanded, setAiExpanded] = useState(false);

  // Screencast-faithful highlight pulse cycling smoothly across orbital AI task cards
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveCardIdx((prev) => (prev + 1) % AI_CARDS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bg-[#0a0a0a] text-white">
      {/* AI Orbital Section */}
      <section className="relative mx-auto max-w-[1297px] px-5 py-16 md:py-24 overflow-hidden">
        {/* Orbital Task Cards Ring */}
        <div className="relative h-[320px] md:h-[400px] flex items-center justify-center">
          {/* Concentric Orbital Rings */}
          <div
            aria-hidden="true"
            className="absolute w-[340px] h-[340px] md:w-[500px] md:h-[500px] rounded-full border border-white/[0.04]"
          />
          <div
            aria-hidden="true"
            className="absolute w-[520px] h-[520px] md:w-[760px] md:h-[760px] rounded-full border border-white/[0.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 58%, rgba(10,10,10,0.05) 0%, rgba(10,10,10,0.88) 65%, #0a0a0a 100%)',
            }}
          />

          {/* Floating Background Task Cards with cyclic highlight */}
          <div className="hidden md:block absolute inset-0 pointer-events-none">
            {AI_CARDS.map((card, i) => {
              const isHighlighted = i === activeCardIdx;
              return (
                <motion.div
                  key={card.title}
                  animate={{
                    y: [0, i % 2 === 0 ? -8 : 8, 0],
                    opacity: isHighlighted ? 0.96 : 0.35,
                    scale: isHighlighted ? 1.03 : 0.99,
                    borderColor: isHighlighted ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)',
                  }}
                  transition={{
                    y: { duration: 6 + i, repeat: Infinity, ease: 'easeInOut' },
                    opacity: { duration: 0.55 },
                    scale: { duration: 0.55 },
                    borderColor: { duration: 0.55 },
                  }}
                  className={`absolute ${card.pos} w-[256px] rounded-[14px] bg-[#121212] border p-4 shadow-lg`}
                >
                  <p className="text-[15px] font-medium leading-[1.3] text-white/95">{card.title}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#1e1e1e] text-[#d4d4d4]">{card.tag1}</span>
                    {card.tag2 && (
                      <span className="px-2 py-0.5 rounded bg-[#2e1222] text-[#db2777]">{card.tag2}</span>
                    )}
                    {card.tag3 && (
                      <span className="px-2 py-0.5 rounded bg-[#2e1f16] text-[#e26b08]">{card.tag3}</span>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex -space-x-1.5">
                      {card.badges.map((b, j) => (
                        <MemberBadge key={j} initials={b.initials} tone={b.tone} size="md" ringClass="ring-2 ring-[#121212]" />
                      ))}
                    </div>
                    {card.count && (
                      <span className="inline-flex items-center gap-2 text-[12px] text-[#737373]">
                        <Paperclip className="w-3 h-3" /> {card.count}
                        <MessageSquare className="w-3 h-3 ml-1" /> {card.count}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Center Interactive AI Trigger Pill -> Morphed Task Card (Screencast 21-22-25) */}
          <div className="relative z-10 flex flex-col items-center text-center mt-24 md:mt-24">
            <motion.button
              type="button"
              layout
              data-testid="ai-pill-trigger"
              aria-expanded={aiExpanded}
              onClick={() => setAiExpanded((prev) => !prev)}
              whileHover={aiExpanded ? undefined : { scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className={`p-[1.5px] cursor-pointer text-left ${
                aiExpanded
                  ? 'rounded-[18px] shadow-[0_0_70px_rgba(249,69,0,0.32)]'
                  : 'rounded-full shadow-[0_0_50px_rgba(249,69,0,0.22)]'
              }`}
              style={{
                background:
                  'linear-gradient(90deg, #9333ea 0%, #db2777 35%, #f94500 70%, #faaf01 100%)',
              }}
            >
              <motion.div
                layout
                className={`bg-[#121212] transition-[border-radius] ${
                  aiExpanded
                    ? 'w-[300px] sm:w-[348px] rounded-[16.5px] p-5'
                    : 'w-[260px] sm:w-[320px] h-[54px] rounded-full flex items-center justify-center'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {!aiExpanded ? (
                    <motion.span
                      key="pill-icon"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16 }}
                      className="w-7 h-7 rounded-full border border-white/25 flex items-center justify-center text-[#a1a1a1]"
                    >
                      <Plus className="w-4 h-4" />
                    </motion.span>
                  ) : (
                    <motion.div
                      key="expanded-card"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.24, delay: 0.06 }}
                      className="space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[16px] font-semibold leading-[1.3] text-white">
                          Propose sprint task from #ops thread
                        </p>
                        <ArrowUpRight className="w-4 h-4 text-[#a1a1a1] shrink-0 mt-0.5" />
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-[#1e1e1e] text-[#d4d4d4]">#TK048</span>
                        <span className="px-2 py-0.5 rounded bg-[#2e1222] text-[#db2777]">Folie Draft</span>
                        <span className="px-2 py-0.5 rounded bg-[#2e1f16] text-[#e26b08]">In Progress</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-1.5">
                            <MemberBadge initials="FA" tone="orange" size="md" ringClass="ring-2 ring-[#121212]" />
                            <MemberBadge initials="EL" tone="slate" size="md" ringClass="ring-2 ring-[#121212]" />
                          </div>
                          <span className="text-[11px] text-[#737373]">Ready for approval</span>
                        </div>
                        <span className="inline-flex items-center gap-2 text-[12px] text-[#737373]">
                          <Paperclip className="w-3 h-3" /> 2
                          <MessageSquare className="w-3 h-3 ml-1" /> 4
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.button>
          </div>
        </div>

        {/* AI Heading placed cleanly below the orbital stage */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 flex flex-col items-center text-center mt-2 mb-14"
        >
          <h2 className="text-[36px] md:text-[48px] font-semibold leading-[1.08] md:leading-[48px] tracking-[-0.025em] text-white">
            Say hello to{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #ff852f 0%, #f94500 40%, #db2777 75%, #9333ea 100%)',
              }}
            >
              Folie AI
            </span>
          </h2>
          <p className="mt-4 text-[16px] md:text-[20px] leading-[1.4] md:leading-[28px] text-[#a1a1a1] max-w-[680px]">
            Built-in workspace intelligence with governed approvals, scoped context retrieval, and auditable action receipts.
          </p>
        </motion.div>

        {/* 4 AI Capabilities */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {AI_CAPABILITIES.map((cap, idx) => (
            <motion.div
              key={cap.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="flex flex-col items-center text-center"
            >
              <div className="w-10 h-10 rounded-[10px] bg-[#1e120a] border border-[#f94500]/25 flex items-center justify-center text-[#f94500] mb-4">
                <Check className="w-4 h-4" />
              </div>
              <h6 className="text-[18px] font-semibold leading-[21.6px] text-white">{cap.title}</h6>
              <p className="mt-2.5 text-[15px] leading-[22px] text-[#a1a1a1]">{cap.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Integrations Section */}
      <section id="integrations" className="mx-auto max-w-[1297px] px-5 py-20 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-[803px] text-center mb-14"
        >
          <h2 className="text-[36px] md:text-[48px] font-semibold leading-[48px] tracking-[-0.025em] text-white">
            Providers, MCP &amp; Modules
          </h2>
          <div className="mt-4 inline-flex items-center gap-2.5 text-[15px] text-[#a1a1a1]">
            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] border border-white/[0.08] px-2.5 py-1 text-[13px] font-medium text-white">
              <span className="text-[#737373]">#</span> 16
            </span>
            <span>supported providers, MCP clients, modules, and runtime primitives</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Left Column */}
          <div className="flex flex-col gap-4">
            <IntegrationCard key={INTEGRATION_GROUPS[0]!.id} {...INTEGRATION_GROUPS[0]!} />
            <IntegrationCard key={INTEGRATION_GROUPS[1]!.id} {...INTEGRATION_GROUPS[1]!} />
          </div>

          {/* Center Glowing Horizon Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55 }}
            className="relative min-h-[380px] rounded-[15px] bg-[#0f0f0f] border border-[#f94500]/30 overflow-hidden flex items-center justify-center p-10"
          >
            {/* Pulsing Bottom Radial Fire Horizon Glow */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: [0.82, 1, 0.82] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(120% 75% at 50% 105%, #ff852f 0%, #f94500 28%, rgba(163, 34, 0, 0.38) 55%, rgba(15, 15, 15, 0) 85%)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
            />

            {/* Floating Logo Tile */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 w-[136px] h-[136px] rounded-[22px] bg-[#1a1614]/85 border border-white/[0.1] backdrop-blur-md flex items-center justify-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
            >
              <svg
                viewBox={ACCRETION_SVGS.logoMark.viewBox}
                className="w-12 h-12 text-white"
                dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
              />
            </motion.div>
          </motion.div>

          {/* Right Column */}
          <div className="flex flex-col gap-4">
            <IntegrationCard key={INTEGRATION_GROUPS[2]!.id} {...INTEGRATION_GROUPS[2]!} />
            <IntegrationCard key={INTEGRATION_GROUPS[3]!.id} {...INTEGRATION_GROUPS[3]!} />
          </div>
        </div>
      </section>
    </div>
  );
}
