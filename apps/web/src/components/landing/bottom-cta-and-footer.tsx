'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ACCRETION_SVGS } from './accretion-assets';
import { HorizonDivider } from './features-and-showcase';

export function BottomCtaAndFooter() {
  return (
    <div className="bg-[#f8f6f1] text-[#0a0a0a]">
      <HorizonDivider flip />

      {/* Bottom CTA */}
      <section className="relative z-10 mx-auto max-w-[882px] px-5 pt-20 md:pt-28 pb-24 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="text-[36px] md:text-[48px] font-semibold leading-[1.08] md:leading-[52px] tracking-[-0.025em] text-[#0a0a0a]"
        >
          Try Folio in your own workspace
        </motion.h2>
        <p className="mt-4 text-[16px] md:text-[18px] leading-[26px] text-[#525252] max-w-[580px] mx-auto">
          Create a workspace in seconds to explore shared chat, accountable tasks, durable knowledge, and governed AI actions.
        </p>
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="mt-8 inline-block"
        >
          <Link
            href="/signup"
            className="inline-flex items-center justify-center h-[46px] px-6 rounded-[12px] bg-[#171717] hover:bg-[#0a0a0a] text-[15px] font-medium text-white shadow-[0_10px_25px_rgba(0,0,0,0.16)] transition-colors"
          >
            Get started
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="mx-auto max-w-[1297px] px-5">
        <div className="border-t border-[#0a0a0a]/10 pt-14 pb-10 grid grid-cols-1 sm:grid-cols-2 gap-10">
          <div className="space-y-3">
            <p className="text-[12px] font-medium text-[#737373] mb-4">Navigation</p>
            {[
              { label: 'Features', href: '#features' },
              { label: 'Integrations', href: '#integrations' },
              { label: 'Architecture', href: '#testimonials' },
              { label: 'Tutorial', href: '#pricing' },
              { label: 'FAQ', href: '#faq' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block text-[15px] font-medium text-[#0a0a0a] hover:text-[#f94500] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="space-y-3">
            <p className="text-[12px] font-medium text-[#737373] mb-4">Workspace</p>
            {[
              { label: 'Sign in', href: '/login' },
              { label: 'Create workspace', href: '/signup' },
              { label: 'Dashboard', href: '/dashboard' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block text-[15px] font-medium text-[#0a0a0a] hover:text-[#f94500] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Oversized Watermark */}
        <div
          aria-hidden="true"
          className="relative overflow-hidden pt-8 pb-12 select-none pointer-events-none flex items-center justify-center gap-6 md:gap-10"
          style={{
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.08) 90%)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.08) 90%)',
          }}
        >
          <svg
            viewBox={ACCRETION_SVGS.logoMark.viewBox}
            className="w-24 h-24 sm:w-40 sm:h-40 md:w-56 md:h-56 text-[#0a0a0a]/[0.06] shrink-0"
            dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
          />
          <span className="text-[88px] sm:text-[150px] md:text-[220px] font-bold tracking-[-0.04em] leading-none text-[#0a0a0a]/[0.06]">
            Folio
          </span>
        </div>
      </footer>
    </div>
  );
}
