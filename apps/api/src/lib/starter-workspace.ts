import { and, eq, sql } from 'drizzle-orm';
import {
  labels,
  messages,
  notes,
  onboardingState,
  projects,
  projectSpaces,
  spaceMembers,
  spaces,
  taskLabels,
  tasks,
  wikiPages,
} from '@folio/db/schema';
import { db } from './db.js';

export type StarterWorkspaceSeedResult =
  | {
      seeded: false;
      alreadyHasData: true;
    }
  | {
      seeded: true;
      alreadyHasData: false;
      projectId: string;
      spaceIds: string[];
      taskCount: number;
      wikiPageCount: number;
      noteCount: number;
    };

/**
 * Seeds a compact, neutral starter dataset into an empty workspace inside a
 * single transaction. Refuses cleanly when the workspace already has live
 * projects or tasks so repeated calls never duplicate sample records.
 */
export async function seedStarterWorkspaceForOrg(
  orgId: string,
  userId: string,
): Promise<StarterWorkspaceSeedResult> {
  return db.transaction(async (tx) => {
    // Serialize starter seeding per workspace so concurrent requests cannot race.
    await tx.execute(sql`SELECT id FROM orgs WHERE id = ${orgId} FOR UPDATE`);

    const [existingProject] = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.org_id, orgId), eq(projects.is_deleted, false)))
      .limit(1);
    const [existingTask] = await tx
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.org_id, orgId), eq(tasks.is_deleted, false)))
      .limit(1);

    if (existingProject || existingTask) {
      return { seeded: false, alreadyHasData: true };
    }

    // Reuse existing #general when present; otherwise create one.
    let [generalSpace] = await tx
      .select({ id: spaces.id })
      .from(spaces)
      .where(and(eq(spaces.org_id, orgId), eq(spaces.name, 'general')))
      .limit(1);

    if (!generalSpace) {
      [generalSpace] = await tx
        .insert(spaces)
        .values({
          org_id: orgId,
          name: 'general',
          description: 'Team-wide announcements and general coordination',
          type: 'public',
          is_default: true,
          created_by: userId,
        })
        .returning({ id: spaces.id });
    }

    let [launchSpace] = await tx
      .select({ id: spaces.id })
      .from(spaces)
      .where(and(eq(spaces.org_id, orgId), eq(spaces.name, 'product-launch')))
      .limit(1);

    if (!launchSpace) {
      [launchSpace] = await tx
        .insert(spaces)
        .values({
          org_id: orgId,
          name: 'product-launch',
          description: 'Release milestones, checklists, and QA triage',
          topic: 'Core Platform v1 release',
          type: 'public',
          is_default: false,
          created_by: userId,
        })
        .returning({ id: spaces.id });
    }

    await tx
      .insert(spaceMembers)
      .values([
        { space_id: generalSpace!.id, user_id: userId },
        { space_id: launchSpace!.id, user_id: userId },
      ])
      .onConflictDoNothing();

    await tx.insert(messages).values([
      {
        org_id: orgId,
        space_id: generalSpace!.id,
        user_id: userId,
        content: 'Welcome to the workspace! Use #general for team announcements, @Folie to draft tasks or summarize threads, and #product-launch for release prep.',
      },
      {
        org_id: orgId,
        space_id: launchSpace!.id,
        user_id: userId,
        content: 'Kickoff note: Core Platform tasks are set up across Board, Table, and Calendar views. Mention @Folie here anytime to triage open items.',
      },
    ]);

    const [project] = await tx
      .insert(projects)
      .values({
        org_id: orgId,
        name: 'Core Platform',
        description: 'Starter project covering workspace onboarding, AI provider setup, and release readiness.',
        prefix: 'CORE',
        icon: 'layers',
        color: '#f94500',
        lead_id: userId,
        task_counter: 5,
      })
      .returning({ id: projects.id });

    await tx
      .insert(projectSpaces)
      .values([
        { project_id: project!.id, space_id: generalSpace!.id },
        { project_id: project!.id, space_id: launchSpace!.id },
      ])
      .onConflictDoNothing();

    const createdLabels = await tx
      .insert(labels)
      .values([
        { org_id: orgId, name: 'Engineering', color: '#3b82f6' },
        { org_id: orgId, name: 'Documentation', color: '#10b981' },
        { org_id: orgId, name: 'Security', color: '#f59e0b' },
      ])
      .returning({ id: labels.id, name: labels.name });

    const labelByName = new Map(createdLabels.map((l) => [l.name, l.id]));
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const starterTasks = [
      {
        number: 1,
        title: 'Set up workspace spaces and roles',
        description: 'Verify default channels (#general, #product-launch) and member permissions.',
        status: 'done' as const,
        priority: 'p1' as const,
        due_date: new Date(now - dayMs),
        sort_order: 100,
        labelName: 'Engineering',
      },
      {
        number: 2,
        title: 'Configure preferred AI provider in Settings',
        description: 'Add an API key for Gemini, DeepSeek, OpenRouter, OpenAI, Anthropic, or point to local Ollama.',
        status: 'in_review' as const,
        priority: 'p1' as const,
        due_date: new Date(now + dayMs),
        sort_order: 200,
        labelName: 'Engineering',
      },
      {
        number: 3,
        title: 'Review release checklist and approval workflow',
        description: 'Confirm human-in-the-loop inbox approvals are enabled before automating external writes.',
        status: 'in_progress' as const,
        priority: 'p0' as const,
        due_date: new Date(now + 2 * dayMs),
        sort_order: 300,
        labelName: 'Security',
      },
      {
        number: 4,
        title: 'Publish onboarding notes to Knowledge',
        description: 'Keep architectural decisions and team runbooks linked to active tasks.',
        status: 'todo' as const,
        priority: 'p2' as const,
        due_date: new Date(now + 4 * dayMs),
        sort_order: 400,
        labelName: 'Documentation',
      },
      {
        number: 5,
        title: 'Generate scoped MCP token for CLI tools',
        description: 'Connect external MCP clients using a least-privilege workspace token from Settings → MCP Access.',
        status: 'backlog' as const,
        priority: 'p3' as const,
        due_date: new Date(now + 7 * dayMs),
        sort_order: 500,
        labelName: 'Security',
      },
    ];

    const insertedTasks = await tx
      .insert(tasks)
      .values(
        starterTasks.map(({ labelName: _label, ...task }) => ({
          org_id: orgId,
          project_id: project!.id,
          assignee_id: userId,
          created_by: userId,
          ...task,
        })),
      )
      .returning({ id: tasks.id, number: tasks.number });

    const taskIdByNumber = new Map(insertedTasks.map((t) => [t.number, t.id]));
    const taskLabelRows = starterTasks
      .map((item) => {
        const taskId = taskIdByNumber.get(item.number);
        const labelId = labelByName.get(item.labelName);
        return taskId && labelId ? { task_id: taskId, label_id: labelId } : null;
      })
      .filter((row): row is { task_id: string; label_id: string } => row !== null);

    if (taskLabelRows.length > 0) {
      await tx.insert(taskLabels).values(taskLabelRows).onConflictDoNothing();
    }

    const wikiDefs = [
      {
        type: 'procedure' as const,
        title: 'Workspace Quick Guide',
        slug: 'workspace-quick-guide',
        summary: 'How Spaces, Core Platform tasks, Knowledge pages, and Folie approvals fit together.',
        content: [
          '## Getting around Folio',
          '',
          '- **Spaces**: Discuss topics in `#general` or `#product-launch` and link threads straight into tasks.',
          '- **Tasks**: Switch cleanly between Board, Table, Timeline, and Calendar views inside **Core Platform**.',
          '- **Knowledge**: Record team runbooks and key architectural decisions with full source traceability.',
          '- **Command Palette**: Press `Cmd+K` (`Ctrl+K`) anywhere to jump across views or search workspace records.',
        ].join('\n'),
        tags: ['onboarding', 'guide'],
      },
      {
        type: 'decision' as const,
        title: 'Human-in-the-Loop Approvals',
        slug: 'human-in-the-loop-approvals',
        summary: 'Every workspace mutation proposed by Folie is queued for human review before execution.',
        content: [
          '## Decision',
          '',
          'Agent-proposed task mutations and external actions are routed through the **Inbox → Approvals** queue rather than running silently.',
          '',
          '## Why',
          '',
          'Keeping an inspectable diff and audit receipt preserves clear human accountability while still speeding up triage and drafting.',
        ].join('\n'),
        tags: ['governance', 'ai'],
      },
      {
        type: 'concept' as const,
        title: 'Release Readiness Checklist',
        slug: 'release-readiness-checklist',
        summary: 'Baseline checklist for shipping workspace updates cleanly.',
        content: [
          '## Pre-flight checks',
          '',
          '1. Verify database migrations and `pgvector` health.',
          '2. Confirm AI provider credentials in **Settings → AI** (or keep core features running without AI).',
          '3. Export a portable workspace JSON backup from **Settings** before major upgrades.',
        ].join('\n'),
        tags: ['release', 'ops'],
      },
    ];

    let wikiPageCount = 0;
    for (const def of wikiDefs) {
      const [existingSlug] = await tx
        .select({ id: wikiPages.id })
        .from(wikiPages)
        .where(and(eq(wikiPages.org_id, orgId), eq(wikiPages.slug, def.slug)))
        .limit(1);
      const slug = existingSlug ? `${def.slug}-${project!.id.slice(0, 6)}` : def.slug;
      await tx.insert(wikiPages).values({
        org_id: orgId,
        scope: 'org',
        origin_space_id: launchSpace!.id,
        created_via: 'starter_seed',
        user_id: userId,
        type: def.type,
        title: def.title,
        slug,
        summary: def.summary,
        content: def.content,
        tags: def.tags,
      });
      wikiPageCount += 1;
    }

    await tx.insert(notes).values({
      org_id: orgId,
      user_id: userId,
      title: 'Workspace scratchpad',
      content:
        '<p>Use private notes for rough specs, meeting prep, and sprint ideas. Promote finalized docs to Knowledge or share with a Space anytime.</p>',
      icon: '📝',
      visibility: 'private',
      is_pinned: true,
    });

    await tx
      .update(onboardingState)
      .set({
        first_space_created: true,
        first_message_sent: true,
        first_task_created: true,
      })
      .where(eq(onboardingState.user_id, userId));

    return {
      seeded: true,
      alreadyHasData: false,
      projectId: project!.id,
      spaceIds: [generalSpace!.id, launchSpace!.id],
      taskCount: insertedTasks.length,
      wikiPageCount,
      noteCount: 1,
    };
  });
}
