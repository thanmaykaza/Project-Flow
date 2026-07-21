import { supabase } from './supabase';

/* ================================================================== */
/*  PROJECTS                                                           */
/* ================================================================== */

export async function getProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });
  return { data: data ?? [], error };
}

export async function getProject(id: string) {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();
  return { data, error };
}

export async function createProject(project: {
  name: string;
  key: string;
  description: string;
  owner_id: string;
}) {
  const { data, error } = await supabase
    .from('projects')
    .insert(project)
    .select()
    .single();
  return { data, error };
}

/* ================================================================== */
/*  ISSUES                                                             */
/* ================================================================== */

export async function getIssues(projectId: string) {
  const { data, error } = await supabase
    .from('issues')
    .select('*, projects(name, key)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return { data: data ?? [], error };
}

export async function getIssue(id: string) {
  const { data, error } = await supabase
    .from('issues')
    .select('*, projects(name, key)')
    .eq('id', id)
    .single();
  return { data, error };
}

export async function createIssue(issue: {
  project_id: string;
  title: string;
  description: string;
  type: string;
  priority: string;
  reporter_id: string;
  status?: string;
}) {
  const { count } = await supabase
    .from('issues')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', issue.project_id);

  const { data, error } = await supabase
    .from('issues')
    .insert({
      ...issue,
      status: issue.status ?? 'open',
      issue_number: (count ?? 0) + 1,
    })
    .select()
    .single();
  return { data, error };
}

export async function updateIssue(
  id: string,
  updates: Partial<{
    status: string;
    priority: string;
    type: string;
    assignee_id: string | null;
    title: string;
    description: string;
  }>
) {
  const { data, error } = await supabase
    .from('issues')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  return { data, error };
}

export async function getRecentIssues(limit: number) {
  const { data, error } = await supabase
    .from('issues')
    .select('*, projects(name, key)')
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data: data ?? [], error };
}

export async function getMyIssues(userId: string) {
  const { data, error } = await supabase
    .from('issues')
    .select('*, projects(name, key)')
    .eq('assignee_id', userId)
    .order('created_at', { ascending: false });
  return { data: data ?? [], error };
}

export async function getAllIssues() {
  const { data, error } = await supabase
    .from('issues')
    .select('*, projects(name, key)')
    .order('created_at', { ascending: false })
    .limit(500);
  return { data: data ?? [], error };
}

/* ================================================================== */
/*  COMMENTS                                                           */
/* ================================================================== */

export async function getComments(issueId: string) {
  const { data, error } = await supabase
    .from('comments')
    .select('*')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  return { data: data ?? [], error };
}

export async function createComment(comment: {
  issue_id: string;
  user_id: string;
  content: string;
}) {
  const { data, error } = await supabase
    .from('comments')
    .insert(comment)
    .select()
    .single();
  return { data, error };
}

/* ================================================================== */
/*  DASHBOARD STATS                                                    */
/* ================================================================== */

export async function getDashboardStats(userId: string) {
  const [projectsRes, openRes, myRes, doneRes] = await Promise.all([
    supabase.from('projects').select('*', { count: 'exact', head: true }),
    supabase
      .from('issues')
      .select('*', { count: 'exact', head: true })
      .in('status', ['open', 'in_progress', 'review']),
    supabase
      .from('issues')
      .select('*', { count: 'exact', head: true })
      .eq('assignee_id', userId),
    supabase
      .from('issues')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'done'),
  ]);

  return {
    totalProjects: projectsRes.count ?? 0,
    openIssues: openRes.count ?? 0,
    myIssues: myRes.count ?? 0,
    doneIssues: doneRes.count ?? 0,
  };
}

/* ================================================================== */
/*  AI — free, no API key (Pollinations.ai OpenAI-compatible)          */
/* ================================================================== */

const POLLINATIONS_URL = 'https://text.pollinations.ai/openai';

async function aiText(system: string, user: string): Promise<string> {
  const res = await fetch(POLLINATIONS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error('AI request failed');
  const json = await res.json();
  return json.choices?.[0]?.message?.content?.trim() ?? '';
}

function stripFences(s: string) {
  return s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function extractJson(s: string): string | null {
  const cleaned = stripFences(s);
  // Try direct parse first
  try { JSON.parse(cleaned); return cleaned; } catch { /* fall through */ }
  // Try to find first balanced {...} or [...] block
  for (const open of ['{', '[']) {
    const close = open === '{' ? '}' : ']';
    const start = cleaned.indexOf(open);
    if (start === -1) continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (esc) { esc = false; continue; }
      if (ch === '\\' && inStr) { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) {
          const candidate = cleaned.slice(start, i + 1);
          try { JSON.parse(candidate); return candidate; } catch { /* keep scanning */ }
        }
      }
    }
  }
  return null;
}

async function aiJSON<T>(system: string, user: string): Promise<T | null> {
  try {
    const raw = await aiText(system, user);
    const json = extractJson(raw);
    if (!json) return null;
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

/* -------- Existing AI features -------- */

export async function aiDraftIssue(oneLiner: string): Promise<{
  title: string;
  description: string;
  type: 'bug' | 'task' | 'feature';
  priority: 'low' | 'medium' | 'high' | 'critical';
} | null> {
  const parsed = await aiJSON<any>(
    'You draft project-management issues. Reply ONLY with a JSON object matching this shape: {"title": string (imperative, <80 chars), "description": string (2-3 sentences), "type": "bug"|"task"|"feature", "priority": "low"|"medium"|"high"|"critical"}. No markdown, no prose.',
    `Short description: "${oneLiner}"`
  );
  if (!parsed?.title) return null;
  const validType = ['bug', 'task', 'feature'].includes(parsed.type) ? parsed.type : 'task';
  const validPriority = ['low', 'medium', 'high', 'critical'].includes(parsed.priority) ? parsed.priority : 'medium';
  return {
    title: String(parsed.title).slice(0, 200),
    description: String(parsed.description || ''),
    type: validType,
    priority: validPriority,
  };
}

export async function aiBriefing(input: {
  projects: number;
  openIssues: number;
  myIssues: number;
  recent: Array<{ title: string; type: string; status: string; priority: string }>;
}): Promise<string> {
  try {
    const list = input.recent
      .slice(0, 10)
      .map((i, n) => `${n + 1}. [${i.type}/${i.priority}/${i.status}] ${i.title}`)
      .join('\n');
    return await aiText(
      "You are a sharp project-management briefer. Given a dashboard snapshot, write ONE short paragraph (2-3 sentences) highlighting what matters most right now, then a blank line, then exactly 3 bullet next-actions each starting with '• '. Plain text only. No headers, no markdown.",
      `Stats: ${input.openIssues} open, ${input.myIssues} assigned to me, ${input.projects} projects.\n\nRecent:\n${list || '(nothing yet)'}`
    );
  } catch {
    return '';
  }
}

export async function aiTriageIssue(issue: {
  title: string;
  description: string;
  type: string;
  priority: string;
}): Promise<{
  type: 'bug' | 'task' | 'feature';
  priority: 'low' | 'medium' | 'high' | 'critical';
  rationale: string;
} | null> {
  const parsed = await aiJSON<any>(
    'You triage project issues. Reply ONLY with JSON: {"type": "bug"|"task"|"feature", "priority": "low"|"medium"|"high"|"critical", "rationale": string (one short sentence)}. No markdown.',
    `Title: ${issue.title}\nCurrent: ${issue.type}/${issue.priority}\n\nDescription: ${issue.description || '(none)'}`
  );
  if (!parsed?.type || !parsed?.priority) return null;
  return parsed;
}

export async function aiSmartReply(
  issue: { title: string; description: string },
  comments: Array<{ content: string }>
): Promise<string> {
  try {
    const thread = comments.slice(-6).map((c, i) => `Comment ${i + 1}: ${c.content}`).join('\n');
    return await aiText(
      "You draft helpful comments on project issues. Write 1-2 sentences as a concise, natural-sounding reply that moves the conversation forward (ask a clarifying question, propose a next step, or confirm understanding). Plain text only. No prefixes like 'Reply:'.",
      `Issue: ${issue.title}\n${issue.description ? 'Description: ' + issue.description + '\n' : ''}\n${thread || '(no comments yet — draft an opening reply)'}`
    );
  } catch {
    return '';
  }
}

export async function aiProjectKickoff(oneLiner: string): Promise<{
  name: string;
  key: string;
  description: string;
  starterIssues: Array<{ title: string; type: 'bug' | 'task' | 'feature'; priority: 'low' | 'medium' | 'high' | 'critical' }>;
} | null> {
  const parsed = await aiJSON<any>(
    'You scaffold new software projects. Reply ONLY with JSON: {"name": string (concise project name), "key": string (2-5 uppercase letters), "description": string (1-2 sentences), "starterIssues": array of 3 items each {"title": string, "type": "bug"|"task"|"feature", "priority": "low"|"medium"|"high"|"critical"}}. No markdown.',
    `Project idea: "${oneLiner}"`
  );
  if (!parsed?.name || !parsed?.key) return null;
  parsed.key = String(parsed.key).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  if (!parsed.key) return null;
  return parsed;
}

export async function aiAskProjects(
  question: string,
  context: {
    projects: Array<{ name: string; key: string }>;
    issues: Array<{ title: string; type: string; status: string; priority: string; projects?: { key: string } }>;
  }
): Promise<string> {
  try {
    const projList = context.projects.map((p) => `${p.key}: ${p.name}`).join('\n');
    const issList = context.issues
      .slice(0, 40)
      .map((i, n) => `${n + 1}. [${i.projects?.key ?? '?'} · ${i.type}/${i.priority}/${i.status}] ${i.title}`)
      .join('\n');
    return await aiText(
      "You answer questions about a project tracker. Use ONLY the data provided. If the data can't answer it, say so briefly. Keep replies 1-3 sentences. Plain text.",
      `Projects:\n${projList || '(none)'}\n\nIssues:\n${issList || '(none)'}\n\nQuestion: ${question}`
    );
  } catch {
    return '';
  }
}

export async function aiSummarizeIssue(
  issue: { title: string; description: string; type: string; status: string; priority: string },
  comments: Array<{ content: string }>
): Promise<string> {
  try {
    const discussion = comments.slice(-10).map((c, i) => `Comment ${i + 1}: ${c.content}`).join('\n');
    return await aiText(
      "Summarize a project issue and its discussion for a busy manager. Write 3-4 sentences, then a blank line, then one line starting exactly with 'Next step: ' suggesting the clearest next action. Plain text only.",
      `Title: ${issue.title}\nMeta: ${issue.type} / priority ${issue.priority} / status ${issue.status}\n\nDescription:\n${issue.description || '(none)'}\n\n${discussion || '(no comments yet)'}`
    );
  } catch {
    return '';
  }
}

/* -------- NEW AI features -------- */

export async function aiAcceptanceCriteria(issue: { title: string; description: string; type: string }): Promise<string[]> {
  const parsed = await aiJSON<{ criteria: string[] }>(
    'You write Gherkin-flavored acceptance criteria for software issues. Reply ONLY with JSON: {"criteria": string[]} where each item is a single, verifiable bullet (no leading dashes/numbers). Aim for 4-6 items, mix of happy path and edge cases. No markdown.',
    `Title: ${issue.title}\nType: ${issue.type}\n\nDescription:\n${issue.description || '(none)'}`
  );
  return parsed?.criteria?.filter(Boolean).slice(0, 8) ?? [];
}

export async function aiDecomposeIssue(issue: { title: string; description: string; type: string }): Promise<Array<{
  title: string;
  type: 'bug' | 'task' | 'feature';
  priority: 'low' | 'medium' | 'high' | 'critical';
}>> {
  const parsed = await aiJSON<{ subtasks: Array<{ title: string; type: 'bug' | 'task' | 'feature'; priority: 'low' | 'medium' | 'high' | 'critical' }> }>(
    'You break a software issue into 3-5 concrete subtasks. Reply ONLY with JSON: {"subtasks": [{"title": string (imperative, <70 chars), "type": "bug"|"task"|"feature", "priority": "low"|"medium"|"high"|"critical"}]}. No markdown.',
    `Parent: ${issue.title} (${issue.type})\n\nDescription:\n${issue.description || '(none)'}`
  );
  return parsed?.subtasks?.slice(0, 6) ?? [];
}

export async function aiSimilarIssues(
  current: { id: string; title: string; description: string },
  pool: Array<{ id: string; title: string; description?: string; projects?: { key: string }; status: string }>
): Promise<Array<{ id: string; reason: string }>> {
  const candidates = pool.filter((i) => i.id !== current.id).slice(0, 80);
  if (!candidates.length) return [];
  const list = candidates
    .map((i, n) => `${n}. [${i.projects?.key ?? '?'}/${i.status}] ${i.title}`)
    .join('\n');
  const parsed = await aiJSON<{ matches: Array<{ index: number; reason: string }> }>(
    'You find duplicate or closely-related project issues. Reply ONLY with JSON: {"matches": [{"index": number, "reason": string (under 12 words)}]}. Return at most 3 strong matches. If none, return {"matches": []}. No markdown.',
    `Current: ${current.title}\n${current.description ? 'Desc: ' + current.description.slice(0, 200) : ''}\n\nCandidates:\n${list}`
  );
  if (!parsed?.matches) return [];
  return parsed.matches
    .map((m) => ({ id: candidates[m.index]?.id, reason: m.reason }))
    .filter((m): m is { id: string; reason: string } => !!m.id);
}

export async function aiEffortEstimate(issue: { title: string; description: string; type: string }): Promise<{
  size: 'XS' | 'S' | 'M' | 'L' | 'XL';
  hours: string;
  rationale: string;
} | null> {
  const parsed = await aiJSON<any>(
    'You estimate engineering effort for an issue. Reply ONLY with JSON: {"size": "XS"|"S"|"M"|"L"|"XL", "hours": string (e.g. "1-2h", "1-2d", "3-5d"), "rationale": string (one short sentence)}. No markdown.',
    `Title: ${issue.title}\nType: ${issue.type}\n\n${issue.description || '(no description)'}`
  );
  if (!parsed?.size) return null;
  return parsed;
}

export async function aiSprintPlan(open: Array<{ title: string; type: string; priority: string; status: string }>): Promise<Array<{
  title: string;
  reason: string;
}>> {
  if (!open.length) return [];
  const list = open.slice(0, 30).map((i, n) => `${n}. [${i.type}/${i.priority}/${i.status}] ${i.title}`).join('\n');
  const parsed = await aiJSON<{ picks: Array<{ index: number; reason: string }> }>(
    'You plan a focused next sprint. Pick 3-5 issues a small team should tackle next. Balance priority and dependencies; lead with critical/high. Reply ONLY with JSON: {"picks": [{"index": number, "reason": string (under 14 words)}]}. No markdown.',
    `Open issues:\n${list}`
  );
  if (!parsed?.picks) return [];
  return parsed.picks
    .map((p) => ({ title: open[p.index]?.title, reason: p.reason }))
    .filter((p): p is { title: string; reason: string } => !!p.title);
}

export async function aiHealthScore(issues: Array<{ status: string; priority: string; created_at: string; updated_at: string }>): Promise<{
  score: number;
  label: 'healthy' | 'watch' | 'at-risk';
  signal: string;
}> {
  // Compute deterministic baseline so the model sees real data
  const total = issues.length || 1;
  const open = issues.filter((i) => i.status === 'open').length;
  const inProgress = issues.filter((i) => i.status === 'in_progress').length;
  const done = issues.filter((i) => i.status === 'done' || i.status === 'closed').length;
  const critical = issues.filter((i) => i.priority === 'critical' && i.status !== 'done' && i.status !== 'closed').length;
  const now = Date.now();
  const stale = issues.filter(
    (i) => i.status !== 'done' && i.status !== 'closed' && now - new Date(i.updated_at).getTime() > 7 * 24 * 3600 * 1000
  ).length;

  // Heuristic score 0-100
  let score = 100;
  score -= critical * 15;
  score -= Math.min(30, stale * 5);
  score -= Math.max(0, open - inProgress - done) * 2;
  score = Math.max(5, Math.min(100, score));
  const label = score >= 75 ? 'healthy' : score >= 45 ? 'watch' : 'at-risk';

  let signal = '';
  if (critical > 0) signal = `${critical} critical issue${critical > 1 ? 's' : ''} still open`;
  else if (stale > 2) signal = `${stale} issues haven't moved in a week`;
  else if (done > 0 && total > 0) signal = `${Math.round((done / total) * 100)}% complete · ${inProgress} in flight`;
  else signal = `${open} open · ${inProgress} in progress`;

  return { score, label, signal };
}

export async function aiStaleIssues(
  issues: Array<{ id: string; title: string; status: string; updated_at: string; priority: string; projects?: { key: string } }>
): Promise<Array<{ id: string; title: string; daysStale: number; priority: string; projectKey?: string }>> {
  const now = Date.now();
  return issues
    .filter((i) => i.status !== 'done' && i.status !== 'closed')
    .map((i) => ({
      id: i.id,
      title: i.title,
      daysStale: Math.floor((now - new Date(i.updated_at).getTime()) / (24 * 3600 * 1000)),
      priority: i.priority,
      projectKey: i.projects?.key,
    }))
    .filter((i) => i.daysStale >= 5)
    .sort((a, b) => b.daysStale - a.daysStale)
    .slice(0, 5);
}

export async function aiStandup(myIssues: Array<{ title: string; status: string; updated_at: string; projects?: { key: string } }>): Promise<string> {
  if (!myIssues.length) return '';
  const list = myIssues
    .slice(0, 20)
    .map((i) => `[${i.projects?.key ?? '?'}/${i.status}] ${i.title}`)
    .join('\n');
  try {
    return await aiText(
      "Write a daily standup post for the user based on their assigned issues. Three labelled lines exactly: 'Yesterday: …', 'Today: …', 'Blockers: …'. Each one short sentence. Be specific — reference actual issues. No markdown.",
      `Assigned:\n${list}`
    );
  } catch {
    return '';
  }
}

export async function aiRewriteTone(text: string, tone: 'concise' | 'friendly' | 'direct' | 'formal'): Promise<string> {
  if (!text.trim()) return '';
  try {
    return await aiText(
      `You rewrite a project comment in a "${tone}" tone. Preserve all facts. Output only the rewritten comment, no quotes, no preface.`,
      text
    );
  } catch {
    return '';
  }
}

export async function aiRetrospective(
  doneIssues: Array<{ title: string; type: string; priority: string }>
): Promise<string> {
  if (!doneIssues.length) return '';
  const list = doneIssues.slice(0, 30).map((i, n) => `${n + 1}. [${i.type}/${i.priority}] ${i.title}`).join('\n');
  try {
    return await aiText(
      "Write a project retrospective summary. Three sections, each labelled exactly on its own line: 'What went well:', 'What to improve:', 'Action items:'. Two short bullets per section, each starting with '• '. Plain text.",
      `Recently completed:\n${list}`
    );
  } catch {
    return '';
  }
}

/* ================================================================== */
/*  TEST CASES                                                         */
/* ================================================================== */

export async function getTestCasesForIssue(issueId: string) {
  const { data, error } = await supabase
    .from('test_cases')
    .select('*')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  return { data: data ?? [], error };
}

export async function getTestCasesForProject(projectId: string) {
  const { data, error } = await supabase
    .from('test_cases')
    .select('*, issues(title, issue_number)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return { data: data ?? [], error };
}

export async function createTestCase(tc: {
  issue_id?: string | null;
  project_id: string;
  title: string;
  preconditions?: string;
  steps?: string[];
  expected_result?: string;
  reporter_id: string;
}) {
  const { data, error } = await supabase
    .from('test_cases')
    .insert({
      issue_id: tc.issue_id ?? null,
      project_id: tc.project_id,
      title: tc.title,
      preconditions: tc.preconditions ?? '',
      steps: tc.steps ?? [],
      expected_result: tc.expected_result ?? '',
      reporter_id: tc.reporter_id,
    })
    .select()
    .single();
  return { data, error };
}

export async function updateTestCase(
  id: string,
  updates: Partial<{ title: string; preconditions: string; steps: string[]; expected_result: string }>
) {
  const { data, error } = await supabase
    .from('test_cases')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  return { data, error };
}

export async function deleteTestCase(id: string) {
  const { error } = await supabase.from('test_cases').delete().eq('id', id);
  return { error };
}

/* ================================================================== */
/*  TEST CYCLES                                                        */
/* ================================================================== */

export async function getTestCycles(projectId: string) {
  const { data, error } = await supabase
    .from('test_cycles')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return { data: data ?? [], error };
}

export async function getTestCycle(id: string) {
  const { data, error } = await supabase
    .from('test_cycles')
    .select('*')
    .eq('id', id)
    .single();
  return { data, error };
}

export async function getCycleCases(cycleId: string) {
  const { data, error } = await supabase
    .from('test_cycle_cases')
    .select('*, test_cases(*)')
    .eq('cycle_id', cycleId)
    .order('id', { ascending: true });
  return { data: data ?? [], error };
}

export async function createTestCycle(cycle: {
  project_id: string;
  name: string;
  description?: string;
  reporter_id: string;
}) {
  const { data, error } = await supabase
    .from('test_cycles')
    .insert({
      project_id: cycle.project_id,
      name: cycle.name,
      description: cycle.description ?? '',
      status: 'active',
      reporter_id: cycle.reporter_id,
    })
    .select()
    .single();
  return { data, error };
}

export async function updateTestCycle(id: string, updates: Partial<{ name: string; description: string; status: string }>) {
  const { data, error } = await supabase
    .from('test_cycles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  return { data, error };
}

export async function deleteTestCycle(id: string) {
  const { error } = await supabase.from('test_cycles').delete().eq('id', id);
  return { error };
}

export async function addCasesToCycle(cycleId: string, testCaseIds: string[]) {
  if (!testCaseIds.length) return { data: [], error: null };
  const rows = testCaseIds.map((id) => ({ cycle_id: cycleId, test_case_id: id, status: 'not_run' }));
  const { data, error } = await supabase
    .from('test_cycle_cases')
    .upsert(rows, { onConflict: 'cycle_id,test_case_id', ignoreDuplicates: true })
    .select();
  return { data: data ?? [], error };
}

export async function removeCaseFromCycle(linkId: string) {
  const { error } = await supabase.from('test_cycle_cases').delete().eq('id', linkId);
  return { error };
}

export async function setCycleCaseStatus(
  linkId: string,
  status: 'not_run' | 'pass' | 'fail' | 'blocked' | 'skipped',
  notes: string,
  executedBy: string
) {
  const { data, error } = await supabase
    .from('test_cycle_cases')
    .update({
      status,
      notes,
      executed_by: executedBy,
      executed_at: status === 'not_run' ? null : new Date().toISOString(),
    })
    .eq('id', linkId)
    .select()
    .single();
  return { data, error };
}

/* ================================================================== */
/*  AI — generate test cases from issue                                */
/* ================================================================== */

export async function aiGenerateTestCases(issue: { title: string; description: string; type: string }): Promise<Array<{
  title: string;
  preconditions: string;
  steps: string[];
  expected_result: string;
}>> {
  const parsed = await aiJSON<{ cases: Array<{ title: string; preconditions: string; steps: string[]; expected_result: string }> }>(
    'You write QA test cases for software issues. Reply ONLY with JSON: {"cases": [{"title": string (imperative, <80 chars), "preconditions": string (one line, can be empty), "steps": string[] (3-6 short imperative steps, no numbering), "expected_result": string (one sentence)}]}. Generate 3-5 cases covering happy path, edge cases, and a negative path. No markdown.',
    `Issue: ${issue.title}\nType: ${issue.type}\n\n${issue.description || '(no description)'}`
  );
  return (parsed?.cases || [])
    .filter((c) => c?.title && Array.isArray(c?.steps))
    .slice(0, 8)
    .map((c) => ({
      title: c.title,
      preconditions: c.preconditions || '',
      steps: c.steps.filter(Boolean),
      expected_result: c.expected_result || '',
    }));
}

/* ================================================================== */
/*  AI CHAT — streaming                                                */
/* ================================================================== */

const AI_SYSTEM_PROMPT =
  "You are a helpful assistant for ProjectFlow, a project-management app similar to JIRA. " +
  "Help users with creating projects, tracking issues (bug, task, feature), statuses " +
  "(open, in_progress, review, done, closed), priorities (low, medium, high, critical), " +
  "assignments, and comments. Be concise and practical.";

export async function sendAIMessage(
  messages: Array<{ role: string; content: string }>
) {
  try {
    const response = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages: [{ role: 'system', content: AI_SYSTEM_PROMPT }, ...messages],
        stream: true,
      }),
    });

    if (!response.ok || !response.body) throw new Error('AI service unavailable');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    return (async function* () {
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') return;
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) yield { choices: [{ delta: { content } }] };
          } catch {
            /* skip */
          }
        }
      }
    })();
  } catch {
    return (async function* () {
      yield { choices: [{ delta: { content: "Sorry, the AI service is temporarily unreachable. Please try again in a moment." } }] };
    })();
  }
}
