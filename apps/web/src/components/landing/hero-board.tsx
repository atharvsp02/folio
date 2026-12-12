'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Circle,
  FileText,
  Filter,
  Hash,
  Home,
  Inbox,
  Layers,
  ListFilter,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sunrise,
  Users,
  X,
} from 'lucide-react';
import { ACCRETION_SVGS } from './accretion-assets';
import { MemberBadge, type BadgeTone } from './member-badge';

type Priority = 'High' | 'Medium' | 'Low';
type PreviewView = 'dashboard' | 'tasks' | 'chat' | 'inbox' | 'notes' | 'knowledge' | 'calendar' | 'contacts';

type KanbanBadge = { initials: string; tone: BadgeTone };

type KanbanCard = {
  id: string;
  date: string;
  priority: Priority;
  title: string;
  badges: KanbanBadge[];
  extraCount?: string;
  attachments?: number;
  comments?: number;
};

type KanbanColumn = {
  name: string;
  accentColor: string;
  accentBg: string;
  cards: KanbanCard[];
  hasAddButton?: boolean;
};

const PRIORITY_STYLES: Record<Priority, string> = {
  High: 'bg-[#442512]/80 text-[#ff852f] border-[#e26b08]/35',
  Medium: 'bg-[#2e1f16]/80 text-[#faaf01] border-[#ca8a04]/35',
  Low: 'bg-[#1e1e1e] text-[#a1a1a1] border-[#2e2e2e]',
};

const MB: Record<string, KanbanBadge> = {
  a: { initials: 'EL', tone: 'orange' },
  b: { initials: 'FA', tone: 'slate' },
  c: { initials: 'BE', tone: 'emerald' },
  d: { initials: 'FE', tone: 'dark' },
  e: { initials: 'QA', tone: 'slate' },
  f: { initials: 'OP', tone: 'dark' },
  g: { initials: 'SY', tone: 'emerald' },
  h: { initials: 'MC', tone: 'orange' },
};

const INITIAL_TODAY_ITEMS = [
  { key: 'CORE-14', title: 'Audit scoped MCP token permissions for Codex', priority: '#ef4444', due: 'Nov 28', overdue: true, done: false },
  { key: 'CORE-18', title: 'Upgrade pgvector hybrid semantic retrieval', priority: '#ff852f', due: 'Nov 29', overdue: false, done: false },
  { key: 'CORE-21', title: 'Inspect agent action receipts & approval diffs', priority: '#ca8a04', due: 'Nov 29', overdue: false, done: false },
  { key: 'CORE-09', title: 'Verify self-hosted two-step recovery flow', priority: '#22c55e', due: 'Nov 29', overdue: false, done: true },
];

type PreviewMessage = {
  id: string;
  sender: string;
  initials: string;
  tone: BadgeTone;
  time: string;
  text: string;
};

const INITIAL_CHANNELS: Record<string, PreviewMessage[]> = {
  'eng-release': [
    { id: 'm1', sender: 'Eng Lead', initials: 'EL', tone: 'orange', time: '10:14 AM', text: 'Pushed PostgreSQL 16 + pgvector HNSW index check for workspace retrieval.' },
    { id: 'm2', sender: 'Folie AI', initials: 'FA', tone: 'slate', time: '10:15 AM', text: 'Drafted release task CORE-24 in Approval queue with owner & due date pre-filled.' },
  ],
  'design-system': [
    { id: 'm3', sender: 'Frontend', initials: 'FE', tone: 'dark', time: '09:40 AM', text: 'Synced Obsidian tokens and Switzer typography across AuthShell and Dashboard.' },
  ],
  general: [
    { id: 'm4', sender: 'Folie AI', initials: 'FA', tone: 'slate', time: 'Yesterday', text: 'Welcome to Folio. Mention @folie in any thread to draft tasks or summarize discussions.' },
  ],
  'folie-ai': [
    { id: 'm5', sender: 'Folie AI', initials: 'FA', tone: 'slate', time: 'Just now', text: 'Ask me to draft tasks, inspect open priorities, or capture decisions into Knowledge.' },
  ],
};

const MY_WORK_COLS = [
  {
    label: 'To Do',
    dot: '#737373',
    items: [
      { key: 'CORE-22', title: 'Publish release checklist to Knowledge', pri: 'P2', color: '#ca8a04', due: 'Dec 1' },
      { key: 'CORE-25', title: 'Enable read-only ICS team calendar feed', pri: 'P3', color: '#737373', due: 'Dec 3' },
    ],
  },
  {
    label: 'In Progress',
    dot: '#e26b08',
    items: [
      { key: 'CORE-18', title: 'Upgrade pgvector semantic index', pri: 'P1', color: '#ff852f', due: 'Today' },
      { key: 'CORE-19', title: 'Configure Ollama local endpoint', pri: 'P2', color: '#ca8a04', due: 'Dec 2' },
    ],
  },
  {
    label: 'In Review',
    dot: '#3b82f6',
    items: [
      { key: 'CORE-12', title: 'Folie approval receipt drawer', pri: 'P1', color: '#ff852f', due: 'Today' },
    ],
  },
];

const INITIAL_COLUMNS: KanbanColumn[] = [
  {
    name: 'Backlog',
    accentColor: '#737373',
    accentBg: 'rgba(115, 115, 115, 0.16)',
    hasAddButton: true,
    cards: [
      {
        id: 'CORE-11',
        date: 'Due Thu',
        priority: 'Medium',
        title: 'Capture channel decision into Knowledge graph',
        badges: [MB.a, MB.b],
        attachments: 2,
        comments: 3,
      },
      {
        id: 'CORE-15',
        date: 'No due date',
        priority: 'Low',
        title: 'Review Folie task draft from #ops thread',
        badges: [MB.b, MB.f],
        attachments: 1,
      },
    ],
  },
  {
    name: 'To Do',
    accentColor: '#3b82f6',
    accentBg: 'rgba(59, 130, 246, 0.16)',
    cards: [
      {
        id: 'CORE-22',
        date: 'Due Fri',
        priority: 'Low',
        title: 'Publish release readiness checklist to Docs',
        badges: [MB.e, MB.d],
        extraCount: '+3',
        attachments: 5,
        comments: 7,
      },
      {
        id: 'CORE-25',
        date: 'Due Mon',
        priority: 'Medium',
        title: 'Enable read-only ICS team calendar feed',
        badges: [MB.c],
        comments: 4,
      },
      {
        id: 'CORE-14',
        date: 'Due Today',
        priority: 'High',
        title: 'Audit scoped MCP token permissions for Codex',
        badges: [MB.h, MB.a],
        extraCount: '+2',
        comments: 9,
      },
    ],
  },
  {
    name: 'In Progress',
    accentColor: '#e26b08',
    accentBg: 'rgba(226, 107, 8, 0.16)',
    hasAddButton: true,
    cards: [
      {
        id: 'CORE-18',
        date: 'Due Today',
        priority: 'High',
        title: 'Upgrade pgvector hybrid semantic retrieval',
        badges: [MB.a, MB.c],
        extraCount: '+2',
        comments: 6,
      },
      {
        id: 'CORE-19',
        date: 'Due Tomorrow',
        priority: 'Low',
        title: 'Configure Ollama local inference provider',
        badges: [MB.g],
        comments: 3,
      },
    ],
  },
  {
    name: 'Done',
    accentColor: '#22c55e',
    accentBg: 'rgba(34, 197, 94, 0.16)',
    cards: [
      {
        id: 'CORE-09',
        date: 'Shipped',
        priority: 'Low',
        title: 'Two-step authenticator verification flow',
        badges: [MB.e, MB.g],
        extraCount: '+2',
      },
      {
        id: 'CORE-08',
        date: 'Shipped',
        priority: 'Low',
        title: 'Live inbox notifications & receipts drawer',
        badges: [MB.d, MB.f],
        extraCount: '+5',
      },
    ],
  },
];

export function HeroProductPreview() {
  const [view, setView] = useState<PreviewView>('dashboard');
  const [activeChannel, setActiveChannel] = useState<string>('eng-release');
  const [todayItems, setTodayItems] = useState(INITIAL_TODAY_ITEMS);
  const [columns, setColumns] = useState(INITIAL_COLUMNS);
  const [channels, setChannels] = useState(INITIAL_CHANNELS);
  const [chatInput, setChatInput] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [standupOpen, setStandupOpen] = useState(false);
  const [customizeMode, setCustomizeMode] = useState(false);
  const [proposalApproved, setProposalApproved] = useState(false);

  const overdueCount = todayItems.filter((t) => t.overdue && !t.done).length;
  const dueTodayCount = todayItems.filter((t) => !t.overdue && !t.done).length;
  const totalUnread = proposalApproved ? 6 : 7;
  const totalTasks = columns.reduce((acc, c) => acc + c.cards.length, 0) + 3;

  const toggleTodayTask = (key: string) => {
    setTodayItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, done: !item.done } : item)),
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const id = `CORE-${26 + todayItems.length}`;
    setTodayItems((prev) => [
      { key: id, title, priority: '#ff852f', due: 'Today', overdue: false, done: false },
      ...prev,
    ]);
    setColumns((prev) =>
      prev.map((col) =>
        col.name === 'To Do'
          ? {
              ...col,
              cards: [
                { id, date: 'Due Today', priority: 'Medium', title, badges: [MB.a] },
                ...col.cards,
              ],
            }
          : col,
      ),
    );
    setNewTaskTitle('');
    setNewTaskOpen(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    const msgId = `m-${Date.now()}`;
    setChannels((prev) => {
      const existing = prev[activeChannel] ?? [];
      const next: PreviewMessage[] = [
        ...existing,
        { id: msgId, sender: 'You', initials: 'WL', tone: 'orange', time: 'Just now', text },
      ];
      if (activeChannel === 'folie-ai' || text.toLowerCase().includes('@folie')) {
        next.push({
          id: `${msgId}-reply`,
          sender: 'Folie AI',
          initials: 'FA',
          tone: 'slate',
          time: 'Just now',
          text: 'Queued a draft proposal in Inbox for human review before writing to Tasks.',
        });
      }
      return { ...prev, [activeChannel]: next };
    });
    setChatInput('');
  };

  const navItems: { icon: typeof Home; label: string; view: PreviewView; badge?: string }[] = [
    { icon: Home, label: 'Dashboard', view: 'dashboard' },
    { icon: MessageSquare, label: 'Chat', badge: String(totalUnread), view: 'chat' },
    { icon: CheckSquare, label: 'Tasks', badge: String(totalTasks), view: 'tasks' },
    { icon: Inbox, label: 'Inbox', badge: proposalApproved ? undefined : '1', view: 'inbox' },
    { icon: FileText, label: 'Notes', view: 'notes' },
    { icon: BookOpen, label: 'Knowledge', view: 'knowledge' },
    { icon: Calendar, label: 'Calendar', view: 'calendar' },
    { icon: Users, label: 'Contacts', view: 'contacts' },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTodayItems = normalizedQuery
    ? todayItems.filter(
        (t) =>
          t.title.toLowerCase().includes(normalizedQuery) ||
          t.key.toLowerCase().includes(normalizedQuery),
      )
    : todayItems;

  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.25, ease: [0.12, 0.23, 0.5, 1] }}
      className="relative mx-auto w-full max-w-[1297px] px-4 md:px-0"
    >
      {/* Interactive Desktop Workspace Showcase */}
      <div
        className="hidden md:flex w-full h-[816px] rounded-[20px] bg-[#0a0a0a] border border-white/[0.08] overflow-hidden text-left"
        style={{
          boxShadow: '0 40px 100px -20px rgba(10, 10, 10, 0.45), 0 18px 40px -15px rgba(10, 10, 10, 0.25)',
        }}
      >
        {/* Left Sidebar */}
        <aside className="w-[232px] shrink-0 bg-[#0d0d0d] border-r border-white/[0.08] flex flex-col justify-between select-none">
          <div>
            <div className="h-[54px] px-4 flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 text-white">
                <svg
                  viewBox={ACCRETION_SVGS.logoMark.viewBox}
                  className="w-6 h-6 shrink-0"
                  dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
                />
                <span className="text-[16px] font-semibold tracking-[0.03em] leading-none">
                  Folio
                </span>
              </div>
              <PanelLeftClose className="w-3.5 h-3.5 text-[#737373]" />
            </div>

            <nav className="px-3 py-1 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = view === item.view;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setView(item.view)}
                    className="relative w-full h-[36px] flex items-center justify-between px-2.5 rounded-[10px] overflow-hidden transition-colors text-left cursor-pointer hover:bg-white/[0.03]"
                    style={{
                      background: isActive ? '#171717' : 'transparent',
                      border: isActive ? '1px solid rgba(255,255,255,0.08)' : '1px solid transparent',
                      color: isActive ? '#ffffff' : '#a1a1a1',
                    }}
                  >
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-[#f94500]"
                        style={{ boxShadow: '0 0 12px #f94500' }}
                      />
                    )}
                    <span className="flex items-center gap-2.5 text-[13px] font-medium">
                      <Icon className="w-4 h-4 text-[#737373]" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#f94500] text-white text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="px-4 pt-5">
              <div className="flex items-center justify-between pb-2 text-[10px] font-bold uppercase tracking-[0.06em] text-[#737373]">
                <span>Spaces</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveChannel('eng-release');
                    setView('chat');
                  }}
                  aria-label="Open spaces chat"
                  className="hover:text-white cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1 text-[12px]">
                {['eng-release', 'design-system', 'general'].map((sp) => {
                  const selected = view === 'chat' && activeChannel === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setActiveChannel(sp);
                        setView('chat');
                      }}
                      className={`w-full flex items-center gap-2 py-1 px-1.5 rounded-[7px] text-left cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#171717] text-white'
                          : 'text-[#a1a1a1] hover:text-white hover:bg-white/[0.03]'
                      }`}
                    >
                      <Hash className={`w-3 h-3 ${selected ? 'text-[#f94500]' : 'text-[#737373]'}`} />
                      <span>{sp}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setView('inbox')}
              className="w-[calc(100%-24px)] mx-3 mb-2 flex items-center gap-2.5 px-2.5 h-9 rounded-[10px] text-[13px] text-[#a1a1a1] hover:text-white hover:bg-white/[0.03] cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#737373]" />
              <span>Approvals &amp; Settings</span>
            </button>
            <div className="h-[56px] px-3 flex items-center gap-2.5 bg-black/25 border-t border-white/[0.06]">
              <div className="relative w-8 h-8 rounded-full shrink-0 flex items-center justify-center">
                <MemberBadge initials="WL" tone="orange" size="md" ringClass="ring-0 w-8 h-8 text-[11px]" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22c55e] ring-2 ring-[#0d0d0d]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-white truncate">Workspace Lead</div>
                <div className="text-[11px] text-[#22c55e] leading-none mt-0.5">Online</div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-[#737373]" />
            </div>
          </div>
        </aside>

        {/* Main Workspace Surface */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#0a0a0a] overflow-hidden">
          <div className="h-[54px] border-b border-white/[0.08] px-5 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-white/[0.08] p-1 rounded-[10px]">
              {[
                { key: 'dashboard' as PreviewView, label: 'Dashboard' },
                { key: 'tasks' as PreviewView, label: 'Tasks Board' },
                { key: 'chat' as PreviewView, label: 'Chat' },
                { key: 'inbox' as PreviewView, label: 'Inbox' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setView(tab.key)}
                  className={`px-3 py-1 rounded-[7px] text-[12px] font-medium cursor-pointer transition-colors ${
                    view === tab.key
                      ? 'bg-[#1e1e1e] text-white'
                      : 'text-[#737373] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              {searchOpen ? (
                <div className="flex items-center gap-2 px-3 h-8 rounded-[10px] bg-[#0f0f0f] border border-[#f94500]/50 min-w-[236px]">
                  <Search className="w-3.5 h-3.5 text-[#f94500]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tasks..."
                    autoFocus
                    className="flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#737373]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="text-[#737373] hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="flex items-center gap-2 px-3 h-8 rounded-[10px] bg-[#0f0f0f] border border-white/[0.08] min-w-[216px] text-[12px] text-[#737373] hover:text-white hover:border-white/[0.18] cursor-pointer transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search workspace… ⌘K</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setView('inbox')}
                aria-label="Open inbox notifications"
                className="relative w-8 h-8 rounded-[9px] bg-[#0f0f0f] border border-white/[0.08] flex items-center justify-center text-[#737373] hover:text-white cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                {!proposalApproved && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ef4444] text-[9px] font-bold text-white flex items-center justify-center">
                    1
                  </span>
                )}
              </button>
            </div>
          </div>

          {view === 'dashboard' && (
            <div className="flex-1 overflow-hidden px-6 pb-6 flex flex-col">
              <div
                className="pt-7 pb-5 -mx-6 px-6 mb-5 border-b border-white/[0.08] flex items-start justify-between gap-4 shrink-0"
                style={{
                  background:
                    'radial-gradient(65% 110% at 88% 0%, rgba(249, 69, 0, 0.1), transparent 72%)',
                }}
              >
                <div className="min-w-0 max-w-[560px]">
                  <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#737373] mb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#737373]" />
                    Interactive Preview
                  </div>
                  <h2 className="text-[32px] font-semibold leading-[1.06] tracking-[-0.025em] text-white">
                    Good evening, Team.
                  </h2>
                  <p className="mt-3 text-[13.5px] leading-[1.5] text-[#a1a1a1]">
                    You have{' '}
                    <span className="font-bold text-[18px] text-[#ef4444] tabular-nums">{overdueCount}</span>{' '}
                    <button
                      type="button"
                      onClick={() => setView('tasks')}
                      className="underline decoration-white/20 underline-offset-4 text-[#d4d4d4] hover:text-white cursor-pointer"
                    >
                      overdue
                    </button>
                    ,{' '}
                    <span className="font-bold text-[18px] text-[#e26b08] tabular-nums">{dueTodayCount}</span> due today, and{' '}
                    <span className="font-bold text-[18px] text-[#3b82f6] tabular-nums">3</span> in progress.
                    {' '}Across the workspace,{' '}
                    <button
                      type="button"
                      onClick={() => setView('chat')}
                      className="underline decoration-white/20 underline-offset-4 text-[#f94500] cursor-pointer"
                    >
                      <span className="font-bold text-[18px] tabular-nums">{totalUnread}</span> unread messages
                    </button>{' '}
                    across 3 spaces.
                  </p>
                </div>

                {/* Working Action Pill Dock */}
                <div className="shrink-0 flex items-center gap-1 p-1 rounded-[14px] bg-[#0f0f0f] border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setNewTaskOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#f94500] hover:bg-[#ff6207] text-white text-[12px] font-medium cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3" /> New task
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChannel('eng-release');
                      setView('chat');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] text-[#a1a1a1] hover:text-white hover:bg-white/[0.04] text-[12px] cursor-pointer transition-colors"
                  >
                    <MessageSquare className="w-3 h-3" /> Message
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChannel('folie-ai');
                      setView('chat');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] text-[#a1a1a1] hover:text-white hover:bg-white/[0.04] text-[12px] cursor-pointer transition-colors"
                  >
                    <Bot className="w-3 h-3" /> Ask Folie
                  </button>
                  <span className="w-px h-4 bg-white/[0.08] mx-0.5" />
                  <button
                    type="button"
                    onClick={() => setStandupOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] text-[12px] cursor-pointer transition-colors ${
                      standupOpen
                        ? 'text-white bg-[#e26b08]/25'
                        : 'text-[#e26b08] bg-[#e26b08]/10 hover:bg-[#e26b08]/20'
                    }`}
                  >
                    <Sunrise className="w-3 h-3" /> Standup
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomizeMode((v) => !v)}
                    title="Customize bento widgets"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] text-[12px] cursor-pointer transition-colors ${
                      customizeMode ? 'bg-white/10 text-white' : 'text-[#a1a1a1] hover:text-white'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {newTaskOpen && (
                <form
                  onSubmit={handleAddTask}
                  className="mb-4 p-3 rounded-[12px] bg-[#141414] border border-[#f94500]/40 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a sample task to Today & To Do..."
                    autoFocus
                    className="flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-[#737373]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-[8px] bg-[#f94500] text-white text-[12px] font-medium cursor-pointer"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTaskOpen(false)}
                    className="px-2 py-1.5 text-[12px] text-[#737373] hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {standupOpen && (
                <div className="mb-4 p-3.5 rounded-[12px] bg-[#141414] border border-[#e26b08]/35 flex items-center justify-between gap-4 shrink-0">
                  <div className="text-[12.5px] text-[#d4d4d4]">
                    <span className="font-semibold text-[#ff852f]">Daily Standup Summary:</span>{' '}
                    1 overdue (CORE-14), {dueTodayCount} due today, and{' '}
                    {proposalApproved ? 'all Folie proposals approved.' : '1 Folie proposal awaiting approval.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStandupOpen(false)}
                    className="text-[#737373] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex-1 grid grid-cols-12 gap-3.5 min-h-0 overflow-hidden">
                {/* TODAY widget */}
                <div
                  className={`col-span-7 rounded-[15px] bg-[#0f0f0f] border p-4 flex flex-col overflow-hidden ${
                    customizeMode ? 'border-[#f94500]/40' : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1a1a1]">Today</span>
                    <button
                      type="button"
                      onClick={() => setView('tasks')}
                      className="text-[11px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      View →
                    </button>
                  </div>
                  <div className="space-y-1 flex-1 overflow-hidden">
                    {visibleTodayItems.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => toggleTodayTask(t.key)}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] hover:bg-white/[0.03] text-left cursor-pointer"
                      >
                        {t.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 shrink-0" style={{ color: t.priority }} />
                        )}
                        <span
                          className={`text-[13px] truncate flex-1 ${
                            t.done ? 'line-through text-[#737373]' : 'text-white/95'
                          }`}
                        >
                          {t.title}
                        </span>
                        {t.overdue && !t.done && (
                          <span className="px-1.5 py-0.5 rounded bg-[#ef4444]/15 text-[#ef4444] text-[9px] font-bold uppercase tracking-wider">
                            Overdue
                          </span>
                        )}
                        <span className="text-[10.5px] font-mono text-[#737373]">{t.key}</span>
                        <span className="text-[10.5px] font-mono text-[#737373] w-11 text-right">{t.due}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* UNREAD widget */}
                <div
                  className={`col-span-5 rounded-[15px] bg-[#0f0f0f] border p-4 flex flex-col overflow-hidden ${
                    customizeMode ? 'border-[#f94500]/40' : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1a1a1]">Unread</span>
                    <button
                      type="button"
                      onClick={() => setView('chat')}
                      className="text-[11px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      View →
                    </button>
                  </div>
                  <div className="space-y-2 flex-1 overflow-hidden">
                    {[
                      { id: 'eng-release', name: 'eng-release', type: 'space', msg: 'Eng Lead: Pushed Docker pgvector init check', count: 4 },
                      { id: 'folie-ai', name: 'Folie AI', type: 'dm', msg: 'Proposed task draft CORE-24 ready for review', count: proposalApproved ? 0 : 2 },
                      { id: 'design-system', name: 'design-system', type: 'space', msg: 'Obsidian cards + Switzer typography synced', count: 1 },
                    ].map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setActiveChannel(u.id);
                          setView('chat');
                        }}
                        className="w-full flex items-center gap-2.5 py-1.5 px-1.5 rounded-[8px] hover:bg-white/[0.03] text-left cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 rounded-[6px] flex items-center justify-center shrink-0 text-[9px] font-bold ${
                            u.type === 'dm'
                              ? 'bg-[#f94500]/15 text-[#f94500]'
                              : 'bg-white/[0.05] text-[#a1a1a1]'
                          }`}
                        >
                          {u.type === 'dm' ? 'FA' : <Hash className="w-3 h-3" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[12.5px] font-medium text-white truncate">{u.name}</div>
                          <div className="text-[11px] text-[#737373] truncate">{u.msg}</div>
                        </div>
                        {u.count > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded bg-[#f94500]/15 text-[#f94500] text-[10px] font-mono font-semibold flex items-center justify-center">
                            {u.count}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* MY WORK widget */}
                <div
                  className={`col-span-7 rounded-[15px] bg-[#0f0f0f] border p-4 flex flex-col overflow-hidden ${
                    customizeMode ? 'border-[#f94500]/40' : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1a1a1]">My Work</span>
                    <button
                      type="button"
                      onClick={() => setView('tasks')}
                      className="text-[11px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      View →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 flex-1 overflow-hidden">
                    {MY_WORK_COLS.map((col) => (
                      <div key={col.label} className="min-w-0">
                        <div className="flex items-center gap-1.5 pb-2 mb-2 border-b border-white/[0.06]">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: col.dot }} />
                          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#a1a1a1]">
                            {col.label}
                          </span>
                          <span className="ml-auto text-[10px] font-mono text-[#737373]">
                            {col.items.length}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {col.items.map((card) => (
                            <button
                              key={card.key}
                              type="button"
                              onClick={() => setView('tasks')}
                              className="w-full p-2.5 rounded-[10px] bg-[#141414] border border-white/[0.06] hover:border-white/[0.16] text-left cursor-pointer transition-colors"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[9.5px] font-mono text-[#737373]">{card.key}</span>
                                <span className="text-[9px] font-bold" style={{ color: card.color }}>
                                  {card.pri}
                                </span>
                              </div>
                              <div className="text-[11.5px] text-white/95 leading-[1.3] line-clamp-2">
                                {card.title}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AGENT widget */}
                <div
                  className={`col-span-5 rounded-[15px] bg-[#0f0f0f] border p-4 flex flex-col overflow-hidden ${
                    customizeMode ? 'border-[#f94500]/40' : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1a1a1]">Agent</span>
                    <button
                      type="button"
                      onClick={() => setView('inbox')}
                      className="text-[11px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      Approvals →
                    </button>
                  </div>
                  <div className="space-y-3 flex-1 overflow-hidden">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`w-5 h-5 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 ${
                          proposalApproved
                            ? 'bg-[#22c55e]/15 text-[#22c55e]'
                            : 'bg-[#e26b08]/15 text-[#e26b08]'
                        }`}
                      >
                        <Bot className="w-3 h-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] text-white/95 truncate">
                          Folie proposed task CORE-24 in #eng-release
                        </div>
                        <div className="text-[10px] text-[#737373] mt-0.5">
                          {proposalApproved ? 'Approved · Action receipt stored' : 'Awaiting approval · 2m ago'}
                        </div>
                        {!proposalApproved && (
                          <button
                            type="button"
                            onClick={() => setView('inbox')}
                            className="inline-block mt-1.5 px-2 py-0.5 rounded-[6px] border border-white/[0.1] bg-[#171717] hover:bg-[#222222] text-[10px] font-semibold text-[#d4d4d4] cursor-pointer"
                          >
                            Review in Inbox
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 bg-[#22c55e]/15 text-[#22c55e]">
                        <Bot className="w-3 h-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] text-white/95 truncate">
                          Captured deployment runbook to Knowledge
                        </div>
                        <div className="text-[10px] text-[#737373] mt-0.5">18m ago</div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 bg-[#22c55e]/15 text-[#22c55e]">
                        <Bot className="w-3 h-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] text-white/95 truncate">
                          Updated #ops weekly sync due date via MCP
                        </div>
                        <div className="text-[10px] text-[#737373] mt-0.5">1h ago</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'tasks' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="px-6 pt-5 pb-4 border-b border-white/[0.06] shrink-0">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#737373] mb-1">
                      <span>Projects</span>
                      <ChevronRight className="w-3 h-3" />
                      <span className="text-[#a1a1a1]">Core Workspace</span>
                    </div>
                    <h2 className="text-[20px] font-semibold text-white tracking-[-0.01em]">
                      Core Workspace
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-[12px] text-[#737373]">
                    <span className="inline-flex items-center gap-1.5"><Filter className="w-3 h-3" /> Filter</span>
                    <span className="inline-flex items-center gap-1.5"><ListFilter className="w-3 h-3" /> Sort</span>
                    <span className="inline-flex items-center gap-1.5"><Layers className="w-3 h-3" /> Group by</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 p-5 grid grid-cols-4 gap-3.5 overflow-hidden">
                {columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex flex-col rounded-[14px] bg-[#0f0f0f] border border-white/[0.06] p-2.5 overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-1.5 py-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-medium text-[#d4d4d4]">{col.name}</span>
                        <span
                          className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-semibold"
                          style={{ color: col.accentColor, backgroundColor: col.accentBg }}
                        >
                          {col.cards.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setView('dashboard')}
                        aria-label="Back to dashboard"
                        className="text-[#525252] hover:text-white cursor-pointer"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1 overflow-hidden">
                      {col.cards
                        .filter(
                          (card) =>
                            !normalizedQuery ||
                            card.title.toLowerCase().includes(normalizedQuery) ||
                            card.id.toLowerCase().includes(normalizedQuery),
                        )
                        .map((card) => (
                          <div
                            key={card.id}
                            className="rounded-[12px] bg-[#171717] border border-white/[0.06] p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono text-[#737373]">{card.id}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${PRIORITY_STYLES[card.priority]}`}
                              >
                                {card.priority}
                              </span>
                            </div>
                            <p className="text-[13px] font-medium leading-[1.35] text-[#f5f5f5]">
                              {card.title}
                            </p>
                            <div className="flex items-center justify-between pt-0.5">
                              <div className="flex items-center -space-x-1.5">
                                {card.badges.map((badge, i) => (
                                  <MemberBadge
                                    key={i}
                                    initials={badge.initials}
                                    tone={badge.tone}
                                    size="sm"
                                    ringClass="ring-2 ring-[#171717]"
                                  />
                                ))}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-[#737373]">
                                {card.attachments !== undefined && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#212121]">
                                    <Paperclip className="w-2.5 h-2.5" />
                                    {card.attachments}
                                  </span>
                                )}
                                {card.comments !== undefined && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#212121]">
                                    <MessageSquare className="w-2.5 h-2.5" />
                                    {card.comments}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'chat' && (
            <div className="flex-1 flex flex-col p-6 overflow-hidden">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className="text-[#f94500] font-semibold">
                    {activeChannel === 'folie-ai' ? '@Folie AI' : `#${activeChannel}`}
                  </span>
                  <span className="text-[12px] text-[#737373]">Interactive space preview</span>
                </div>
                <div className="flex items-center gap-2">
                  {['eng-release', 'design-system', 'folie-ai'].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setActiveChannel(ch)}
                      className={`px-2.5 py-1 rounded-[7px] text-[11px] font-medium cursor-pointer ${
                        activeChannel === ch
                          ? 'bg-[#1e1e1e] text-white border border-white/[0.08]'
                          : 'text-[#737373] hover:text-white'
                      }`}
                    >
                      {ch === 'folie-ai' ? 'Folie AI' : `#${ch}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 py-5 space-y-4 overflow-y-auto">
                {(channels[activeChannel] ?? []).map((m) => (
                  <div key={m.id} className="flex items-start gap-3">
                    <MemberBadge initials={m.initials} tone={m.tone} size="md" ringClass="ring-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-white">{m.sender}</span>
                        <span className="text-[11px] text-[#737373]">{m.time}</span>
                      </div>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[#d4d4d4]">{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="pt-3 border-t border-white/[0.08] flex items-center gap-2.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${activeChannel === 'folie-ai' ? 'Folie AI' : `#${activeChannel}`} (try "@folie draft task")...`}
                  className="flex-1 h-10 px-3.5 rounded-[10px] bg-[#141414] border border-white/[0.08] text-[13px] text-white outline-none focus:border-[#f94500]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-[10px] bg-[#f94500] hover:bg-[#ff6207] text-white text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </div>
          )}

          {view === 'inbox' && (
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <h3 className="text-[18px] font-semibold text-white">Inbox &amp; Governed Approvals</h3>
                  <p className="text-[12.5px] text-[#737373]">
                    Inspect proposed agent writes before anything executes against your workspace.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('dashboard')}
                  className="px-3 py-1.5 rounded-[8px] bg-[#171717] border border-white/[0.08] text-[12px] text-[#d4d4d4] hover:text-white cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>

              <div className="rounded-[14px] bg-[#121212] border border-white/[0.08] p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#ff852f]">
                      <Bot className="w-3.5 h-3.5" /> Folie AI Proposal · #CORE-24
                    </span>
                    <h4 className="mt-1 text-[16px] font-semibold text-white">
                      Audit scoped MCP token expiry &amp; rotate keys
                    </h4>
                    <p className="mt-1 text-[13px] text-[#a1a1a1]">
                      Source: #eng-release · Priority: High · Owner: Workspace Lead
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                      proposalApproved
                        ? 'bg-[#22c55e]/15 text-[#22c55e]'
                        : 'bg-[#e26b08]/15 text-[#ff852f]'
                    }`}
                  >
                    {proposalApproved ? 'Approved · Receipt recorded' : 'Awaiting Approval'}
                  </span>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setProposalApproved(true)}
                    disabled={proposalApproved}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#f94500] hover:bg-[#ff6207] disabled:opacity-50 text-white text-[12.5px] font-medium cursor-pointer"
                  >
                    {proposalApproved ? <Check className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    {proposalApproved ? 'Receipt Logged' : 'Approve & record receipt'}
                  </button>
                  {proposalApproved && (
                    <button
                      type="button"
                      onClick={() => setProposalApproved(false)}
                      className="text-[12px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      Reset demo
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {(view === 'notes' || view === 'knowledge' || view === 'calendar' || view === 'contacts') && (
            <div className="flex-1 p-6 flex flex-col justify-between overflow-hidden">
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/[0.08]">
                  <div>
                    <h3 className="text-[18px] font-semibold text-white capitalize">{view}</h3>
                    <p className="text-[12.5px] text-[#737373]">
                      {view === 'notes' && 'Collaborative rich-text docs linked directly to tasks & spaces.'}
                      {view === 'knowledge' && 'Durable workspace decisions indexed with PostgreSQL pgvector.'}
                      {view === 'calendar' && 'Task milestones and read-only ICS team calendar feeds.'}
                      {view === 'contacts' && 'Built-in Contacts module running on native collections.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('dashboard')}
                    className="px-3 py-1.5 rounded-[8px] bg-[#171717] border border-white/[0.08] text-[12px] text-[#d4d4d4] hover:text-white cursor-pointer"
                  >
                    Back to Dashboard
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  {[
                    {
                      title:
                        view === 'notes'
                          ? 'Release Readiness Checklist'
                          : view === 'knowledge'
                            ? 'Hybrid pgvector Retrieval ADR'
                            : view === 'calendar'
                              ? 'Weekly Engineering Sync'
                              : 'Workspace Contacts Directory',
                      meta:
                        view === 'notes'
                          ? 'Updated 12m ago · Linked to #eng-release'
                          : view === 'knowledge'
                            ? 'Durable Decision · Indexed for Folie & MCP'
                            : view === 'calendar'
                              ? 'ICS Feed · Every Tuesday 10:00 AM'
                              : 'Native Module · People, Companies & Deals',
                    },
                    {
                      title:
                        view === 'notes'
                          ? 'MCP Client Security Guidelines'
                          : view === 'knowledge'
                            ? 'Scoped Approval Trust Policy'
                            : view === 'calendar'
                              ? 'Sprint Milestone Review'
                              : 'Protocol 7 Shared Substrate',
                      meta:
                        view === 'notes'
                          ? 'Shared with engineering team'
                          : view === 'knowledge'
                            ? 'Verified · Receipt audit enabled'
                            : view === 'calendar'
                              ? 'Due Friday · 4 tasks linked'
                              : 'Custom views & permissions',
                    },
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="rounded-[14px] bg-[#121212] border border-white/[0.08] p-5 space-y-2"
                    >
                      <h4 className="text-[15px] font-semibold text-white">{card.title}</h4>
                      <p className="text-[12.5px] text-[#737373]">{card.meta}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Web Workspace Preview (< md) */}
      <div className="md:hidden mx-auto max-w-[368px] rounded-[18px] bg-[#0a0a0a] border border-white/[0.08] p-4 shadow-2xl overflow-hidden text-left">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-3.5">
          <div className="inline-flex items-center gap-2 text-white">
            <svg
              viewBox={ACCRETION_SVGS.logoMark.viewBox}
              className="w-5 h-5 shrink-0"
              dangerouslySetInnerHTML={{ __html: ACCRETION_SVGS.logoMark.inner }}
            />
            <span className="text-[14px] font-semibold tracking-[0.03em] leading-none">
              Folio
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#141414] border border-white/[0.08] text-[10px] text-[#737373]">
            <Search className="w-3 h-3" /> Search… ⌘K
          </span>
        </div>
        <div className="text-[10px] uppercase tracking-[0.08em] text-[#737373] mb-1">Interactive Preview</div>
        <div className="text-[20px] font-semibold text-white mb-1">Good evening, Team.</div>
        <div className="text-[12px] text-[#a1a1a1] mb-4">
          <span className="font-bold text-[#ef4444]">{overdueCount}</span> overdue ·{' '}
          <span className="font-bold text-[#e26b08]">{dueTodayCount}</span> due today ·{' '}
          <span className="font-bold text-[#f94500]">{totalUnread}</span> unread
        </div>
        <div className="space-y-2.5">
          {todayItems.slice(0, 2).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleTodayTask(item.key)}
              className="w-full text-left rounded-[12px] bg-[#121212] border border-white/[0.06] p-3.5 space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-[#737373]">{item.key}</span>
                {item.done ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#22c55e]/15 text-[#22c55e] text-[10px]">Done</span>
                ) : item.overdue ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#ef4444]/15 text-[#ef4444] text-[10px]">Overdue</span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-[#e26b08]/15 text-[#ff852f] text-[10px]">Today</span>
                )}
              </div>
              <p className={`text-[13px] font-medium ${item.done ? 'line-through text-[#737373]' : 'text-white'}`}>
                {item.title}
              </p>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
