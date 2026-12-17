'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { ACCRETION_SVGS } from './accretion-assets';
import {
  AnthropicLogo,
  DeepSeekLogo,
  GeminiLogo,
  McpLogo,
  OllamaLogo,
  OpenAILogo,
  OpenRouterLogo,
  PostgresLogo,
} from './brand-icons';
import { HeroProductPreview } from './hero-board';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Integrations', href: '#integrations' },
  { label: 'Architecture', href: '#testimonials' },
  { label: 'Tutorial', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

const ECOSYSTEM_STACK = [
  { label: 'OpenAI', icon: OpenAILogo },
  { label: 'Anthropic', icon: AnthropicLogo },
  { label: 'Gemini', icon: GeminiLogo },
  { label: 'DeepSeek', icon: DeepSeekLogo },
  { label: 'OpenRouter', icon: OpenRouterLogo },
  { label: 'Ollama', icon: OllamaLogo },
  { label: 'MCP Protocol', icon: McpLogo },
  { label: 'pgvector', icon: PostgresLogo },
];

export function AccretionNavbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setScrolled(latest > 32);
    });
  }, [scrollY]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-2 md:pt-2 pointer-events-none">
      {/* Desktop Pill Nav — matches screencast shrink + frosted glass transition */}
      <motion.div
        animate={{
          maxWidth: scrolled ? 740 : 880,
          backgroundColor: scrolled ? 'rgba(20, 20, 20, 0.72)' : 'rgb(15, 15, 15)',
          borderColor: scrolled ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.08)',
        }}
        transition={{ type: 'spring', duration: 0.45, bounce: 0.12 }}
        className="hidden md:flex w-full h-[52px] items-center justify-between gap-4 pl-4 pr-2 rounded-[14px] border backdrop-blur-md pointer-events-auto shadow-[0_10px_30px_rgba(0,0,0,0.22)]"
      >
        <a href="#home" className="flex items-center gap-2.5 text-white no-underline group shrink-0">
          <span className="w-6 h-6 inline-flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
            <svg
              viewBox={ACCRETION_SVGS.logoMark.viewBox}
              className="w-6 h-6 text-white"
              dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
            />
          </span>
          <span className="text-[16px] font-semibold tracking-[0.03em] leading-none text-white">
            Folio
          </span>
        </a>

        <nav className="flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[14px] font-normal leading-[16.8px] text-white/85 hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/login"
            className="px-2.5 py-1.5 text-[13px] font-medium text-white/75 hover:text-white transition-colors"
          >
            Sign in
          </Link>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="/signup"
              className="inline-flex items-center justify-center h-9 px-4 rounded-[10px] bg-[#f94500] hover:bg-[#ff6207] text-[13px] font-medium leading-[15.6px] text-white transition-colors"
            >
              Get started
            </Link>
          </motion.div>
        </div>
      </motion.div>

      {/* Mobile Pill Nav */}
      <div className="md:hidden w-full pointer-events-auto">
        <div className="w-full rounded-[16px] bg-[#0f0f0f]/95 backdrop-blur-md border border-white/[0.08] px-4 py-3 shadow-lg">
          <div className="flex items-center justify-between">
            <a href="#home" className="flex items-center gap-2.5 text-white">
              <svg
                viewBox={ACCRETION_SVGS.logoMark.viewBox}
                className="w-6 h-6 text-white"
                dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
              />
              <span className="text-[16px] font-semibold tracking-[0.03em] text-white">Folio</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-1.5 text-white rounded-lg hover:bg-white/10"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.12, 0.23, 0.5, 1] }}
                className="overflow-hidden"
              >
                <div className="pt-4 pb-2 flex flex-col gap-3 border-t border-white/[0.08] mt-3">
                  {NAV_LINKS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="text-[15px] text-white/85 hover:text-white py-1"
                    >
                      {item.label}
                    </a>
                  ))}
                  <div className="flex items-center gap-2 pt-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-[10px] bg-[#1e1e1e] text-[14px] font-medium text-white"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-[10px] bg-[#f94500] text-[14px] font-medium text-white"
                    >
                      Get started
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative w-full bg-[#f8f6f1] text-[#0a0a0a] overflow-hidden pt-[130px] md:pt-[144px] pb-16"
    >
      {/* Background Gravity Well Image + Animated Wireframe SVG */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[150px] md:top-[170px] left-1/2 -translate-x-1/2 w-[1780px] h-[780px] overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.48) 25%, black 50%, black 82%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.48) 25%, black 50%, black 82%, transparent 100%)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 36% at 50% 56%, rgba(226, 152, 54, 0.44) 0%, rgba(249, 138, 0, 0.16) 52%, transparent 78%)',
          }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 0.24, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.12, 0.23, 0.5, 1] }}
          className="absolute inset-0 bg-center bg-cover mix-blend-multiply"
          style={{
            backgroundImage: 'url(/accretion/images/KrtEpetX0JndZB1QUZVp2ZKCDiY.png)',
            maskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, black 30%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, black 30%, transparent 100%)',
          }}
        />

        <motion.svg
          width="100%"
          height="100%"
          viewBox="867 0 2400 1080"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          initial={{ opacity: 0, y: -32, scaleY: 0.92 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: 'center top' }}
          className="relative w-full h-full"
        >
          <g>
            {ACCRETION_SVGS.heroWireframePaths.map((d, idx) => (
              <motion.path
                key={idx}
                d={d}
                stroke="rgb(168, 102, 24)"
                strokeWidth="1"
                initial={{ opacity: 0, y: -18 }}
                animate={{ opacity: 0.28, y: 0 }}
                transition={{
                  duration: 0.75,
                  delay: Math.min(idx * 0.006, 0.55),
                  ease: [0.12, 0.23, 0.5, 1],
                }}
              />
            ))}
          </g>
        </motion.svg>
      </div>

      {/* Hero Title Block */}
      <div className="relative z-10 mx-auto max-w-[880px] px-5 text-center flex flex-col items-center">
        {/* Announcement Tag */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.45, bounce: 0.2 }}
          className="inline-flex items-center gap-2 rounded-full border border-[#0a0a0a]/10 bg-white/75 backdrop-blur-sm px-2 py-1 pr-3.5 mb-7 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
        >
          <span className="inline-flex items-center justify-center rounded-full bg-[#f94500] px-2 py-0.5 text-[8px] font-semibold tracking-wider text-white uppercase">
            NEW
          </span>
          <span className="text-[12px] font-medium leading-[13.2px] text-[#404040]">
            Folie AI, personal MCP &amp; governed approvals
          </span>
        </motion.div>

        {/* Main H1 */}
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.12, 0.23, 0.5, 1] }}
          className="text-[40px] sm:text-[52px] md:text-[64px] font-semibold leading-[1.03] md:leading-[64px] tracking-[-0.03em] text-[#0a0a0a] max-w-[780px]"
        >
          Where humans and agents work together
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16, ease: [0.12, 0.23, 0.5, 1] }}
          className="mt-5 text-[16px] md:text-[20px] font-normal leading-[1.4] md:leading-[28px] text-[#525252] max-w-[660px]"
        >
          Real-time chat, accountable tasks, durable knowledge, and governed AI actions in one self-hosted workspace.
        </motion.p>

        {/* Hero CTA */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.45, delay: 0.22, bounce: 0.2 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="mt-8"
        >
          <Link
            href="/signup"
            className="inline-flex items-center justify-center h-[46px] px-6 rounded-[12px] bg-[#171717] hover:bg-[#0a0a0a] text-[15px] font-medium text-white shadow-[0_10px_25px_rgba(0,0,0,0.18)] transition-colors"
          >
            Get started
          </Link>
        </motion.div>
      </div>

      {/* Product Board Preview */}
      <div className="relative z-10 mt-14 md:mt-20">
        <HeroProductPreview />
      </div>

      {/* Supported Providers & Clients Marquee */}
      <div className="relative z-10 mx-auto max-w-[850px] px-4 mt-20 md:mt-24 text-center">
        <p className="text-[14px] font-medium text-[#525252] mb-6">
          Works with your AI providers, MCP clients, and self-hosted infrastructure
        </p>
        <div
          className="relative overflow-hidden py-2"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 84%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 84%, transparent 100%)',
          }}
        >
          <div className="accretion-marquee-track flex items-center gap-14 w-max">
            {[...ECOSYSTEM_STACK, ...ECOSYSTEM_STACK].map(({ label, icon: Icon }, idx) => (
              <div
                key={idx}
                className="h-[34px] flex items-center gap-2.5 text-[#0a0a0a]/85 shrink-0"
              >
                <Icon className="w-5 h-5 text-[#171717]" />
                <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#171717]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
