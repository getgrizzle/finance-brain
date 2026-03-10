import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';

export type { EnrichedTimeEntry };

export const ROLE_COLORS: Record<string, string> = {
  'Account Manager': '#6366f1',
  'Content Marketing Specialist': '#8b5cf6',
  'Strategist': '#0ea5e9',
  'Producer': '#10b981',
  'Content Writer': '#f59e0b',
  'Lead Editor': '#ef4444',
  'Manager': '#6b7280',
  'Employee': '#9ca3af',
  'Rock Supporter': '#d1d5db',
  'Client': '#f97316',
  'Untagged': '#374151',
};

export const CATEGORY_COLORS: Record<string, string> = {
  automatable: '#f59e0b',
  strategic: '#6366f1',
  other: '#6b7280',
};

// Fallback color for unknown roles
export function getRoleColor(role: string): string {
  return ROLE_COLORS[role] || '#4b5563';
}

export function msToHours(ms: number): number {
  return Math.round((ms / 3600000) * 10) / 10;
}

export function formatHours(hours: number): string {
  return `${hours.toFixed(1)}h`;
}

/** Returns the ISO date string of the Monday at or before the given unix ms */
export function getWeekStart(unixMs: number): string {
  const d = new Date(unixMs);
  const day = d.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diff = (day === 0 ? -6 : 1 - day);
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().split('T')[0];
}

/** Format a week start date for display, e.g. "Mar 3" */
export function formatWeekLabel(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00Z');
  return d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function getUniqueUsers(
  entries: EnrichedTimeEntry[]
): Array<{ id: string; username: string }> {
  const seen = new Map<string, string>();
  for (const e of entries) {
    if (!seen.has(e.user.id)) seen.set(e.user.id, e.user.username);
  }
  return Array.from(seen.entries()).map(([id, username]) => ({ id, username }));
}

export function getUniqueRoles(entries: EnrichedTimeEntry[]): string[] {
  return Array.from(new Set(entries.map(e => e.deliveryRole)));
}

export function getUniqueClients(entries: EnrichedTimeEntry[]): string[] {
  return Array.from(new Set(entries.map(e => e.client))).filter(c => c !== 'Untagged').concat(
    entries.some(e => e.client === 'Untagged') ? ['Untagged'] : []
  );
}

/** Group entries by week start date */
export function groupByWeek(
  entries: EnrichedTimeEntry[]
): Map<string, EnrichedTimeEntry[]> {
  const map = new Map<string, EnrichedTimeEntry[]>();
  for (const entry of entries) {
    const week = getWeekStart(entry.start);
    const bucket = map.get(week) || [];
    bucket.push(entry);
    map.set(week, bucket);
  }
  // Sort by week
  return new Map(Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])));
}

/** Sum hours per delivery role within a set of entries */
export function sumHoursByRole(
  entries: EnrichedTimeEntry[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const e of entries) {
    result[e.deliveryRole] = (result[e.deliveryRole] || 0) + msToHours(e.duration);
  }
  return result;
}

/** Sum hours per user within a set of entries */
export function sumHoursByUser(
  entries: EnrichedTimeEntry[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const e of entries) {
    result[e.user.username] = (result[e.user.username] || 0) + msToHours(e.duration);
  }
  return result;
}

/** Sum hours per client within a set of entries */
export function sumHoursByClient(
  entries: EnrichedTimeEntry[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const e of entries) {
    result[e.client] = (result[e.client] || 0) + msToHours(e.duration);
  }
  return result;
}

/** Build weekly chart data: array of { week, weekLabel, [role]: hours, ... } */
export function buildWeeklyRoleData(
  entries: EnrichedTimeEntry[],
  roles: string[]
): Array<Record<string, string | number>> {
  const byWeek = groupByWeek(entries);
  return Array.from(byWeek.entries()).map(([week, weekEntries]) => {
    const roleHours = sumHoursByRole(weekEntries);
    const row: Record<string, string | number> = {
      week,
      weekLabel: formatWeekLabel(week),
    };
    for (const role of roles) {
      row[role] = roleHours[role] || 0;
    }
    return row;
  });
}

/** Calculate % change between last two weeks in the dataset */
export function calcWeekOnWeekChange(
  weeklyData: Array<Record<string, string | number>>,
  roles: string[]
): number | null {
  if (weeklyData.length < 2) return null;
  const last = weeklyData[weeklyData.length - 1];
  const prev = weeklyData[weeklyData.length - 2];
  const sumLast = roles.reduce((s, r) => s + (Number(last[r]) || 0), 0);
  const sumPrev = roles.reduce((s, r) => s + (Number(prev[r]) || 0), 0);
  if (sumPrev === 0) return null;
  return Math.round(((sumLast - sumPrev) / sumPrev) * 100);
}

/** Default date range: last 30 days */
export function defaultDateRange(): { start: number; end: number } {
  const end = Date.now();
  const start = end - 30 * 24 * 60 * 60 * 1000;
  return { start, end };
}
