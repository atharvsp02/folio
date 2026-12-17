'use client';

/**
 * Starter cards — first-day dashboard onboarding nudges.
 *
 * Renders three CTAs (ask Folie, invite team, create first project) above
 * the bento grid on a brand-new workspace. Each card is independently
 * dismissible via × or via clicking through the CTA (the Folie card only once
 * its DM has actually opened); dismissals persist in
 * localStorage. When the onboarding flow has been completed
 * (onboarding_state.completed === true) the component renders nothing — even
 * if dismissals haven't been written yet.
 */

import { useEffect, useState, type ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, Users, FolderPlus, Sparkles, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useChatContext } from '@/lib/chat-context';
import { openFolieDm } from '@/lib/quick-actions';
import { useDashboardData } from './lib/data-provider';

type CardId = 'folie' | 'invite' | 'project' | 'sample';

type CardDef = {
  id: CardId;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  title: string;
  body: string;
  cta: string;
  href: string;
};

const CARDS: readonly CardDef[] = [
  {
    id: 'folie',
    icon: Bot,
    title: 'Ask Folie to plan your day',
    body: 'Folie can read your tasks, calendar, and messages, then suggest a focused half-day plan.',
    cta: 'Open Folie',
    href: '',
  },
  {
    id: 'invite',
    icon: Users,
    title: 'Invite your team',
    body: "Generate one-time invite links from Settings → People. Self-hosted Folio doesn't send email.",
    cta: 'Invite teammates',
    href: '/settings/members',
  },
  {
    id: 'project',
    icon: FolderPlus,
    title: 'Create your first project',
    body: 'Projects hold tasks. Tasks hold work. Pick a name, pick a vibe, start there.',
    cta: 'Start a project',
    href: '/tasks?new=project',
  },
  {
    id: 'sample',
    icon: Sparkles,
    title: 'Load starter workspace',
    body: 'Populate a sample project, 5 tasks, channels, and docs so you can explore Folio right away.',
    cta: 'Load sample data',
    href: '',
  },
] as const;

// IDs are coupled to localStorage keys (`folio.dashboard.starter.<id>.dismissed`).
// Renaming a card id will orphan existing users' dismissals and re-show that
// card to anyone who'd previously dismissed it. Don't rename without a
// migration story for existing alpha users.
const STORAGE_PREFIX = 'folio.dashboard.starter.';
const storageKey = (id: CardId) => `${STORAGE_PREFIX}${id}.dismissed`;

function readDismissed(id: CardId): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(storageKey(id)) === 'true';
  } catch {
    return false;
  }
}

function writeDismissed(id: CardId) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(id), 'true');
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

export const FOLIE_OPEN_ERROR = 'Could not open a chat with Folie. Try again.';

/**
 * Open Folie's DM, then dismiss the card. The card stays when the DM did not
 * open, so the person can try again. Never throws.
 */
export async function runFolieStarterCta(
  open: () => Promise<boolean>,
  dismiss: () => void,
): Promise<boolean> {
  let opened = false;
  try {
    opened = (await open()) === true;
  } catch {
    opened = false;
  }
  if (opened) dismiss();
  return opened;
}

export function StarterCards() {
  const router = useRouter();
  const { user } = useAuth();
  const { openDmWith, refreshSpaces } = useChatContext();
  const { core, refreshCore } = useDashboardData();
  const isAdmin = user?.role === 'owner' || user?.role === 'admin';
  const hasExistingWorkspaceData = (core?.projects?.length ?? 0) > 0 || (core?.my_work?.length ?? 0) > 0;
  // `null` = haven't decided yet (still loading onboarding state).
  // `false` = should not render at all (onboarding completed or fetch failed).
  // `true` = render based on per-card dismissal state.
  const [shouldRender, setShouldRender] = useState<boolean | null>(null);
  const [folieOpening, setFolieOpening] = useState(false);
  const [folieError, setFolieError] = useState<string | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<Record<CardId, boolean>>({
    folie: false,
    invite: false,
    project: false,
    sample: false,
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get('/api/auth/onboarding')
      .then(async (r) => {
        if (cancelled) return;
        if (!r.ok) {
          setShouldRender(false);
          return;
        }
        const state = await r.json().catch(() => null);
        if (cancelled) return;
        if (state?.completed === true) {
          setShouldRender(false);
          return;
        }
        // Fresh org → seed per-card dismissals from localStorage
        setDismissed({
          folie: readDismissed('folie'),
          invite: readDismissed('invite'),
          project: readDismissed('project'),
          sample: readDismissed('sample'),
        });
        setShouldRender(true);
      })
      .catch(() => {
        if (!cancelled) setShouldRender(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (shouldRender !== true) return null;

  const visible = CARDS.filter((c) => {
    if (dismissed[c.id]) return false;
    if (c.id === 'sample' && (!isAdmin || hasExistingWorkspaceData)) return false;
    return true;
  });
  if (visible.length === 0) return null;

  const dismiss = (id: CardId) => {
    if (dismissed[id]) return;
    writeDismissed(id);
    setDismissed((prev) => ({ ...prev, [id]: true }));
  };

  const handleLoadStarter = async () => {
    if (sampleLoading) return;
    setSampleLoading(true);
    setSampleError(null);
    try {
      const r = await api.post('/api/org/starter-workspace', {});
      if (r.status === 409) {
        dismiss('sample');
        dismiss('project');
        await refreshCore();
        return;
      }
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || 'Could not load starter data.');
      }
      dismiss('sample');
      dismiss('project');
      refreshSpaces();
      await refreshCore();
    } catch (err: any) {
      setSampleError(err?.message || 'Could not load starter data.');
    } finally {
      setSampleLoading(false);
    }
  };

  const handleCta = (card: CardDef) => {
    if (dismissed[card.id]) return;
    if (card.id === 'sample') {
      void handleLoadStarter();
      return;
    }
    if (card.id === 'folie') {
      if (folieOpening) return;
      setFolieOpening(true);
      setFolieError(null);
      void runFolieStarterCta(() => openFolieDm(api, openDmWith), () => dismiss('folie'))
        .then((opened) => { if (!opened) setFolieError(FOLIE_OPEN_ERROR); })
        .finally(() => setFolieOpening(false));
      return;
    }
    writeDismissed(card.id);
    setDismissed((prev) => ({ ...prev, [card.id]: true }));
    router.push(card.href);
  };

  return (
    <section
      aria-label="Getting started"
      style={{ marginBottom: 18 }}
    >
      <h2
        className="eyebrow"
        style={{
          margin: '0 0 10px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: 'var(--text-secondary)',
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 99,
            background: 'var(--accent)',
          }}
        />
        Welcome to your new workspace — three things to try first
      </h2>
      <div
        className={`grid grid-cols-1 gap-3 ${visible.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}
      >
        {visible.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              style={{
                position: 'relative',
                minHeight: 120,
                padding: '14px 16px',
                borderRadius: 15,
                background: 'var(--surface-container-low, var(--bg-surface))',
                border: '1px solid var(--border-default)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => dismiss(card.id)}
                aria-label={`Dismiss "${card.title}"`}
                title="Dismiss"
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  display: 'grid',
                  placeItems: 'center',
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-tertiary)',
                }}
                className="fc-btn"
              >
                <X size={12} strokeWidth={2} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    background:
                      'var(--accent-muted, color-mix(in srgb, var(--accent) 14%, transparent))',
                    color: 'var(--accent)',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={14} strokeWidth={1.8} />
                </span>
                <h3
                  style={{
                    margin: 0,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--on-surface, var(--text-primary))',
                    letterSpacing: '-0.005em',
                    paddingRight: 24,
                  }}
                >
                  {card.title}
                </h3>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.45,
                  color: 'var(--text-secondary)',
                  flex: 1,
                }}
              >
                {card.body}
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => handleCta(card)}
                  disabled={(card.id === 'folie' && folieOpening) || (card.id === 'sample' && sampleLoading)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 10px',
                    borderRadius: 7,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: '0.01em',
                    color: 'var(--accent)',
                    background:
                      'var(--accent-muted, color-mix(in srgb, var(--accent) 10%, transparent))',
                    border: '1px solid transparent',
                    cursor: 'pointer',
                  }}
                  className="fc-btn"
                >
                  {card.id === 'folie' && folieOpening
                    ? 'Opening…'
                    : card.id === 'sample' && sampleLoading
                      ? 'Loading sample…'
                      : `${card.cta} →`}
                </button>
                {card.id === 'folie' && folieError && (
                  <p role="alert" className="mt-2 text-[11px]" style={{ color: 'var(--danger, #ef4444)' }}>
                    {folieError}
                  </p>
                )}
                {card.id === 'sample' && sampleError && (
                  <p role="alert" className="mt-2 text-[11px]" style={{ color: 'var(--danger, #ef4444)' }}>
                    {sampleError}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
