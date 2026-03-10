import { NextRequest, NextResponse } from 'next/server';
import { getTimeEntries, getTask } from '@/lib/clickup';
import type { ClickUpTask } from '@/lib/clickup';

// Dynamic import for config.js (plain JS at root)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ROLE_CATEGORY, AUTOMATABLE_KEYWORDS } = require('../../../../config.js');

export interface EnrichedTimeEntry {
  id: string;
  user: { id: string; username: string };
  task: { id: string; name: string };
  client: string;
  deliveryRole: string;
  roleCategory: string;
  taskCategory: string;
  duration: number;
  start: number;
  end: number;
}

function extractClientField(task: ClickUpTask): string {
  const field = task.custom_fields?.find(
    f => f.name === '⭐️ Client' || f.name.toLowerCase().includes('client')
  );
  if (!field || field.value === null || field.value === undefined) return 'Untagged';

  const val = field.value;

  // Label field: array of {id, name} objects
  if (Array.isArray(val)) {
    const first = (val as Array<{ name?: string }>)[0];
    return first?.name || 'Untagged';
  }

  // Dropdown field: numeric orderindex resolved via type_config.options
  if (typeof val === 'number' && field.type_config?.options) {
    const option = field.type_config.options.find(o => o.orderindex === val);
    return option?.name || 'Untagged';
  }

  // Text field: plain string
  if (typeof val === 'string' && val.trim()) return val.trim();

  return 'Untagged';
}

function extractDeliveryRoleField(task: ClickUpTask): string {
  const field = task.custom_fields?.find(
    f => f.name === '⭐️ Delivery Role (drop down)' ||
         f.name.toLowerCase().includes('delivery role')
  );
  if (!field || field.value === null || field.value === undefined) return 'Untagged';

  const val = field.value;

  // Dropdown: value is option orderindex (number)
  if (typeof val === 'number' && field.type_config?.options) {
    const option = field.type_config.options.find(o => o.orderindex === val);
    return option?.name || 'Untagged';
  }

  // String already resolved
  if (typeof val === 'string' && val.trim()) return val.trim();

  return 'Untagged';
}

function classifyTask(taskName: string): 'automatable' | 'strategic' {
  const lower = taskName.toLowerCase();
  for (const keyword of AUTOMATABLE_KEYWORDS as string[]) {
    if (lower.includes(keyword.toLowerCase())) return 'automatable';
  }
  return 'strategic';
}

async function batchFetchTasks(
  taskIds: string[],
  cache: Map<string, { client: string; deliveryRole: string }>
): Promise<void> {
  const missing = taskIds.filter(id => !cache.has(id));
  const BATCH_SIZE = 5;

  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const chunk = missing.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      chunk.map(id => getTask(id).catch(() => null))
    );
    for (let j = 0; j < chunk.length; j++) {
      const task = results[j];
      const id = chunk[j];
      if (task) {
        cache.set(id, {
          client: extractClientField(task),
          deliveryRole: extractDeliveryRoleField(task),
        });
      } else {
        cache.set(id, { client: 'Untagged', deliveryRole: 'Untagged' });
      }
    }
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get('start');
  const endParam = searchParams.get('end');

  const now = Date.now();
  const start = startParam ? parseInt(startParam) : now - 30 * 24 * 60 * 60 * 1000;
  const end = endParam ? parseInt(endParam) : now;

  const teamId =
    process.env.CLICKUP_TEAM_ID || process.env.CLICKUP_WORKSPACE_ID || '';

  if (!teamId) {
    return NextResponse.json(
      { error: 'CLICKUP_TEAM_ID not configured' },
      { status: 500 }
    );
  }

  try {
    const rawEntries = await getTimeEntries(teamId, start, end);

    // Collect unique task IDs
    const taskIds = Array.from(new Set(rawEntries.map(e => e.task?.id).filter(Boolean))) as string[];

    // Fetch and cache task details
    const taskCache = new Map<string, { client: string; deliveryRole: string }>();
    await batchFetchTasks(taskIds, taskCache);

    // Enrich entries
    const enriched: EnrichedTimeEntry[] = rawEntries.map(entry => {
      const taskId = entry.task?.id || '';
      const cached = taskCache.get(taskId) || { client: 'Untagged', deliveryRole: 'Untagged' };
      const deliveryRole = cached.deliveryRole;
      const roleCategory =
        (ROLE_CATEGORY as Record<string, string>)[deliveryRole] || 'untagged';

      return {
        id: entry.id,
        user: {
          id: String(entry.user.id),
          username: entry.user.username,
        },
        task: {
          id: taskId,
          name: entry.task?.name || '',
        },
        client: cached.client,
        deliveryRole,
        roleCategory,
        taskCategory: classifyTask(entry.task?.name || ''),
        duration: parseInt(entry.duration) || 0,
        start: parseInt(entry.start) || 0,
        end: parseInt(entry.end) || 0,
      };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
