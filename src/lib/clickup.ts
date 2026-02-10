const CLICKUP_API_BASE = 'https://api.clickup.com/api/v2';
const RATE_LIMIT_DELAY = 650; // ms between requests to stay under 100/min

interface ClickUpTask {
  id: string;
  name: string;
  status: { status: string };
  custom_fields: Array<{
    id: string;
    name: string;
    value: unknown;
    type_config?: { options?: Array<{ id: string; name: string; orderindex: number }> };
  }>;
  parent?: string;
  list?: { id: string; name: string };
  folder?: { id: string; name: string };
  space?: { id: string };
  assignees?: Array<{ id: number; username: string; email: string }>;
}

interface ClickUpTimeEntry {
  id: string;
  task: { id: string; name: string };
  user: { id: number; username: string; email: string };
  duration: string; // ms as string
  start: string;
  end: string;
}

interface ClickUpSpace {
  id: string;
  name: string;
}

interface ClickUpFolder {
  id: string;
  name: string;
}

interface ClickUpList {
  id: string;
  name: string;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getHeaders(): HeadersInit {
  const token = process.env.CLICKUP_API_TOKEN;
  if (!token) throw new Error('CLICKUP_API_TOKEN not configured');
  return {
    'Authorization': token,
    'Content-Type': 'application/json',
  };
}

async function clickupFetch<T>(url: string): Promise<T> {
  await sleep(RATE_LIMIT_DELAY);
  const response = await fetch(url, { headers: getHeaders() });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`ClickUp API error ${response.status}: ${text}`);
  }
  return response.json();
}

// ============================================
// Workspace Structure
// ============================================

export async function getSpaces(workspaceId: string): Promise<ClickUpSpace[]> {
  const data = await clickupFetch<{ spaces: ClickUpSpace[] }>(
    `${CLICKUP_API_BASE}/team/${workspaceId}/space?archived=false`
  );
  return data.spaces;
}

export async function getFolders(spaceId: string): Promise<ClickUpFolder[]> {
  const data = await clickupFetch<{ folders: ClickUpFolder[] }>(
    `${CLICKUP_API_BASE}/space/${spaceId}/folder?archived=false`
  );
  return data.folders;
}

export async function getLists(folderId: string): Promise<ClickUpList[]> {
  const data = await clickupFetch<{ lists: ClickUpList[] }>(
    `${CLICKUP_API_BASE}/folder/${folderId}/list?archived=false`
  );
  return data.lists;
}

// ============================================
// Tasks
// ============================================

export async function getTasksInList(listId: string, page = 0): Promise<ClickUpTask[]> {
  const allTasks: ClickUpTask[] = [];
  let currentPage = page;
  let hasMore = true;

  while (hasMore) {
    const data = await clickupFetch<{ tasks: ClickUpTask[]; last_page: boolean }>(
      `${CLICKUP_API_BASE}/list/${listId}/task?archived=false&page=${currentPage}&include_closed=true&subtasks=true&custom_fields=true`
    );
    allTasks.push(...data.tasks);
    hasMore = !data.last_page;
    currentPage++;
  }

  return allTasks;
}

export async function getTask(taskId: string): Promise<ClickUpTask> {
  return clickupFetch<ClickUpTask>(
    `${CLICKUP_API_BASE}/task/${taskId}?custom_fields=true&include_subtasks=true`
  );
}

export async function getSubtasks(taskId: string): Promise<ClickUpTask[]> {
  const data = await clickupFetch<{ tasks: ClickUpTask[] }>(
    `${CLICKUP_API_BASE}/task/${taskId}/subtask`
  );
  return data.tasks || [];
}

// ============================================
// Time Entries
// ============================================

export async function getTimeEntries(
  teamId: string,
  startDate: number, // unix ms
  endDate: number,   // unix ms
  assignee?: string[]
): Promise<ClickUpTimeEntry[]> {
  let url = `${CLICKUP_API_BASE}/team/${teamId}/time_entries?start_date=${startDate}&end_date=${endDate}`;
  if (assignee && assignee.length > 0) {
    url += `&assignee=${assignee.join(',')}`;
  }
  const data = await clickupFetch<{ data: ClickUpTimeEntry[] }>(url);
  return data.data || [];
}

export async function getTaskTimeEntries(taskId: string): Promise<ClickUpTimeEntry[]> {
  const data = await clickupFetch<{ data: ClickUpTimeEntry[] }>(
    `${CLICKUP_API_BASE}/task/${taskId}/time`
  );
  return data.data || [];
}

// ============================================
// Custom Field Helpers
// ============================================

export function extractCustomField(task: ClickUpTask, fieldName: string): unknown {
  const field = task.custom_fields?.find(
    f => f.name.toLowerCase().includes(fieldName.toLowerCase())
  );
  return field?.value ?? null;
}

export function extractBudgetMonth(task: ClickUpTask): string | null {
  const field = task.custom_fields?.find(
    f => f.name.toLowerCase().includes('budget month')
  );
  if (!field || field.value === null || field.value === undefined) return null;

  // For dropdown/single-select fields, value is the option orderindex
  if (field.type_config?.options) {
    const optionIndex = typeof field.value === 'number' ? field.value : parseInt(field.value as string);
    const option = field.type_config.options.find(o => o.orderindex === optionIndex);
    return option?.name ?? null;
  }

  return field.value as string;
}

export function extractProjectId(task: ClickUpTask): string | null {
  const val = extractCustomField(task, 'project id');
  return val ? String(val) : null;
}

export function extractFreelancerCost(task: ClickUpTask): number | null {
  const val = extractCustomField(task, 'freelancer cost');
  if (val === null || val === undefined) return null;
  return typeof val === 'number' ? val : parseFloat(val as string);
}

export function extractTaskType(task: ClickUpTask): string | null {
  const field = task.custom_fields?.find(
    f => f.name.toLowerCase() === 'task type'
  );
  if (!field || field.value === null || field.value === undefined) return null;

  if (field.type_config?.options) {
    const optionIndex = typeof field.value === 'number' ? field.value : parseInt(field.value as string);
    const option = field.type_config.options.find(o => o.orderindex === optionIndex);
    return option?.name ?? null;
  }

  return field.value as string;
}

// ============================================
// Workspace Members
// ============================================

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getWorkspaceMembers(workspaceId: string) {
  const data = await clickupFetch<{ teams: Array<{ members: Array<{ user: { id: number; username: string; email: string } }> }> }>(
    `${CLICKUP_API_BASE}/team`
  );
  const team = data.teams?.[0];
  return team?.members?.map(m => m.user) || [];
}

export type { ClickUpTask, ClickUpTimeEntry, ClickUpSpace, ClickUpFolder, ClickUpList };
