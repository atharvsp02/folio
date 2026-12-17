import { and, asc, eq, sql } from 'drizzle-orm';
import {
  labels,
  messages,
  notes,
  orgMembers,
  orgs,
  projects,
  spaces,
  taskLabels,
  tasks,
  teams,
  users,
  wikiPages,
} from '@folio/db/schema';
import { db } from './db.js';

const PRIVATE_ASSISTANT_SCHEMA = 'folio.private_folie_message.v1';

export type WorkspaceJsonExport = {
  schema_version: 'folio.workspace_json.v1';
  exported_at: string;
  workspace: {
    id: string;
    name: string;
    slug: string;
    timezone: string;
    created_at: Date;
  };
  members: Array<{
    user_id: string;
    name: string;
    email: string | null;
    kind: string;
    role: string;
    is_active: boolean;
    title: string | null;
    joined_at: Date;
  }>;
  spaces: Array<{
    id: string;
    name: string;
    description: string | null;
    topic: string | null;
    type: string;
    is_default: boolean;
    is_archived: boolean;
    created_by: string | null;
    created_at: Date;
    updated_at: Date;
  }>;
  messages: Array<{
    id: string;
    space_id: string;
    parent_id: string | null;
    user_id: string;
    content: string | null;
    content_omitted: boolean;
    is_pinned: boolean;
    edited_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string | null;
    prefix: string;
    icon: string | null;
    color: string | null;
    lead_id: string | null;
    is_archived: boolean;
    created_at: Date;
    updated_at: Date;
  }>;
  labels: Array<{
    id: string;
    name: string;
    color: string;
    created_at: Date;
  }>;
  tasks: Array<{
    id: string;
    project_id: string;
    number: number;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    assignee_id: string | null;
    created_by: string;
    due_date: Date | null;
    start_date: Date | null;
    estimation: string | null;
    recurrence: string | null;
    parent_task_id: string | null;
    created_at: Date;
    updated_at: Date;
  }>;
  task_labels: Array<{
    task_id: string;
    label_id: string;
  }>;
  notes: Array<{
    id: string;
    user_id: string;
    folder_id: string | null;
    title: string;
    content: string | null;
    icon: string | null;
    is_pinned: boolean;
    is_template: boolean;
    visibility: string;
    visibility_space_id: string | null;
    created_at: Date;
    updated_at: Date;
  }>;
  wiki_pages: Array<{
    id: string;
    scope: string;
    space_id: string | null;
    type: string;
    title: string;
    slug: string;
    summary: string | null;
    content: string;
    tags: string[] | null;
    user_id: string | null;
    created_via: string | null;
    version: number;
    created_at: Date;
    updated_at: Date;
  }>;
  teams: Array<{
    id: string;
    name: string;
    handle: string;
    description: string | null;
    type: string;
    visibility: string;
    color: string | null;
    lead_user_id: string | null;
    default_space_id: string | null;
    is_archived: boolean;
    created_at: Date;
  }>;
};

/**
 * Builds a sanitized, org-scoped JSON snapshot of a workspace for admin export.
 * Explicitly selects only non-secret fields so password hashes, AI API keys,
 * tokens, and encrypted private assistant transcripts never leave the server.
 */
export async function buildWorkspaceJsonExport(orgId: string): Promise<WorkspaceJsonExport | null> {
  const [workspace] = await db
    .select({
      id: orgs.id,
      name: orgs.name,
      slug: orgs.slug,
      timezone: orgs.timezone,
      created_at: orgs.created_at,
    })
    .from(orgs)
    .where(eq(orgs.id, orgId))
    .limit(1);

  if (!workspace) return null;

  const [
    memberRows,
    spaceRows,
    messageRows,
    projectRows,
    labelRows,
    taskRows,
    taskLabelRows,
    noteRows,
    wikiRows,
    teamRows,
  ] = await Promise.all([
    db
      .select({
        user_id: users.id,
        name: users.name,
        email: users.email,
        kind: users.kind,
        role: orgMembers.role,
        is_active: orgMembers.is_active,
        title: users.title,
        joined_at: orgMembers.joined_at,
      })
      .from(orgMembers)
      .innerJoin(users, eq(users.id, orgMembers.user_id))
      .where(eq(orgMembers.org_id, orgId))
      .orderBy(asc(orgMembers.joined_at), asc(users.id)),

    db
      .select({
        id: spaces.id,
        name: spaces.name,
        description: spaces.description,
        topic: spaces.topic,
        type: spaces.type,
        is_default: spaces.is_default,
        is_archived: spaces.is_archived,
        created_by: spaces.created_by,
        created_at: spaces.created_at,
        updated_at: spaces.updated_at,
      })
      .from(spaces)
      .where(eq(spaces.org_id, orgId))
      .orderBy(asc(spaces.created_at), asc(spaces.id)),

    db
      .select({
        id: messages.id,
        space_id: messages.space_id,
        parent_id: messages.parent_id,
        user_id: messages.user_id,
        content: sql<string | null>`CASE WHEN ${messages.metadata}->>'schema_version' = ${PRIVATE_ASSISTANT_SCHEMA} THEN NULL ELSE ${messages.content} END`,
        content_omitted: sql<boolean>`(${messages.metadata}->>'schema_version' = ${PRIVATE_ASSISTANT_SCHEMA}) IS TRUE`,
        is_pinned: messages.is_pinned,
        edited_at: messages.edited_at,
        created_at: messages.created_at,
        updated_at: messages.updated_at,
      })
      .from(messages)
      .where(
        and(
          eq(messages.org_id, orgId),
          eq(messages.is_deleted, false),
          sql`coalesce(${messages.metadata}->>'kind', '') <> 'tool_result'`,
          sql`coalesce(${messages.metadata}->>'hidden', '') <> 'true'`,
        ),
      )
      .orderBy(asc(messages.created_at), asc(messages.id)),

    db
      .select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        prefix: projects.prefix,
        icon: projects.icon,
        color: projects.color,
        lead_id: projects.lead_id,
        is_archived: projects.is_archived,
        created_at: projects.created_at,
        updated_at: projects.updated_at,
      })
      .from(projects)
      .where(and(eq(projects.org_id, orgId), eq(projects.is_deleted, false)))
      .orderBy(asc(projects.created_at), asc(projects.id)),

    db
      .select({
        id: labels.id,
        name: labels.name,
        color: labels.color,
        created_at: labels.created_at,
      })
      .from(labels)
      .where(eq(labels.org_id, orgId))
      .orderBy(asc(labels.created_at), asc(labels.id)),

    db
      .select({
        id: tasks.id,
        project_id: tasks.project_id,
        number: tasks.number,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        priority: tasks.priority,
        assignee_id: tasks.assignee_id,
        created_by: tasks.created_by,
        due_date: tasks.due_date,
        start_date: tasks.start_date,
        estimation: tasks.estimation,
        recurrence: tasks.recurrence,
        parent_task_id: tasks.parent_task_id,
        created_at: tasks.created_at,
        updated_at: tasks.updated_at,
      })
      .from(tasks)
      .where(and(eq(tasks.org_id, orgId), eq(tasks.is_deleted, false)))
      .orderBy(asc(tasks.project_id), asc(tasks.number), asc(tasks.id)),

    db
      .select({
        task_id: taskLabels.task_id,
        label_id: taskLabels.label_id,
      })
      .from(taskLabels)
      .innerJoin(tasks, eq(tasks.id, taskLabels.task_id))
      .innerJoin(labels, eq(labels.id, taskLabels.label_id))
      .where(and(eq(tasks.org_id, orgId), eq(labels.org_id, orgId), eq(tasks.is_deleted, false)))
      .orderBy(asc(taskLabels.task_id), asc(taskLabels.label_id)),

    db
      .select({
        id: notes.id,
        user_id: notes.user_id,
        folder_id: notes.folder_id,
        title: notes.title,
        content: notes.content,
        icon: notes.icon,
        is_pinned: notes.is_pinned,
        is_template: notes.is_template,
        visibility: notes.visibility,
        visibility_space_id: notes.visibility_space_id,
        created_at: notes.created_at,
        updated_at: notes.updated_at,
      })
      .from(notes)
      .where(and(eq(notes.org_id, orgId), eq(notes.is_deleted, false)))
      .orderBy(asc(notes.created_at), asc(notes.id)),

    db
      .select({
        id: wikiPages.id,
        scope: wikiPages.scope,
        space_id: wikiPages.space_id,
        type: wikiPages.type,
        title: wikiPages.title,
        slug: wikiPages.slug,
        summary: wikiPages.summary,
        content: wikiPages.content,
        tags: wikiPages.tags,
        user_id: wikiPages.user_id,
        created_via: wikiPages.created_via,
        version: wikiPages.version,
        created_at: wikiPages.created_at,
        updated_at: wikiPages.updated_at,
      })
      .from(wikiPages)
      .where(and(eq(wikiPages.org_id, orgId), eq(wikiPages.is_deleted, false)))
      .orderBy(asc(wikiPages.created_at), asc(wikiPages.id)),

    db
      .select({
        id: teams.id,
        name: teams.name,
        handle: teams.handle,
        description: teams.description,
        type: teams.type,
        visibility: teams.visibility,
        color: teams.color,
        lead_user_id: teams.lead_user_id,
        default_space_id: teams.default_space_id,
        is_archived: teams.is_archived,
        created_at: teams.created_at,
      })
      .from(teams)
      .where(eq(teams.org_id, orgId))
      .orderBy(asc(teams.created_at), asc(teams.id)),
  ]);

  return {
    schema_version: 'folio.workspace_json.v1',
    exported_at: new Date().toISOString(),
    workspace,
    members: memberRows,
    spaces: spaceRows,
    messages: messageRows,
    projects: projectRows,
    labels: labelRows,
    tasks: taskRows,
    task_labels: taskLabelRows,
    notes: noteRows,
    wiki_pages: wikiRows,
    teams: teamRows,
  };
}
