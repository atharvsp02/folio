import type { Metadata } from 'next';
import { AccretionNavbar, HeroSection } from '@/components/landing/navbar-and-hero';
import { FeaturesAndShowcase } from '@/components/landing/features-and-showcase';
import { AiAndIntegrations } from '@/components/landing/ai-and-integrations';
import { TestimonialsPricingFaq } from '@/components/landing/testimonials-pricing-faq';
import { BottomCtaAndFooter } from '@/components/landing/bottom-cta-and-footer';

export const metadata: Metadata = {
  title: 'Folio — Where humans and agents work together',
  description:
    'Self-hostable workspace where people and AI agents share real-time chat, accountable tasks, durable knowledge, calendar context, approvals, and action receipts.',
};

export default function Home() {
  return (
    <main className="accretion-root min-h-screen bg-[#f8f6f1] text-[#0a0a0a] selection:bg-[#f94500] selection:text-white">
      <AccretionNavbar />
      <HeroSection />
      <FeaturesAndShowcase />
      <AiAndIntegrations />
      <TestimonialsPricingFaq />
      <BottomCtaAndFooter />
    </main>
  );
}
