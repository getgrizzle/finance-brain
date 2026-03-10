'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';
import {
  getUniqueRoles,
  getUniqueUsers,
  msToHours,
  getRoleColor,
  ROLE_COLORS,
} from './chartUtils';

interface Props {
  entries: EnrichedTimeEntry[];
}

export default function HoursByPersonChart({ entries }: Props) {
  const users = getUniqueUsers(entries);
  const roles = getUniqueRoles(entries);

  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#555] text-sm">
        No time entries found for this period.
      </div>
    );
  }

  // Build chart data: one row per user
  const data = users.map(user => {
    const userEntries = entries.filter(e => e.user.id === user.id);
    const row: Record<string, string | number> = { name: user.username };
    let total = 0;
    for (const role of roles) {
      const hours = msToHours(
        userEntries.filter(e => e.deliveryRole === role).reduce((s, e) => s + e.duration, 0)
      );
      row[role] = hours;
      total += hours;
    }
    row._total = Math.round(total * 10) / 10;
    return row;
  });

  // Sort by total hours desc
  data.sort((a, b) => (b._total as number) - (a._total as number));

  // Only render bars for roles that have at least some hours
  const activeRoles = roles.filter(r => data.some(d => (d[r] as number) > 0));

  // Label on the last stacked bar segment
  const lastRole = activeRoles[activeRoles.length - 1];

  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart data={data} margin={{ top: 28, right: 20, left: 0, bottom: 5 }}>
        <XAxis
          dataKey="name"
          tick={{ fill: '#888', fontSize: 12 }}
          axisLine={{ stroke: '#333' }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={v => `${v}h`}
          tick={{ fill: '#666', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8 }}
          labelStyle={{ color: '#ccc', fontWeight: 600 }}
          itemStyle={{ color: '#aaa' }}
          formatter={(value, name) => [`${Number(value).toFixed(1)}h`, String(name)]}
        />
        <Legend
          wrapperStyle={{ paddingTop: 12 }}
          formatter={(value: string) => (
            <span style={{ color: '#888', fontSize: 12 }}>{value}</span>
          )}
        />
        {activeRoles.map((role, idx) => (
          <Bar key={role} dataKey={role} stackId="a" fill={getRoleColor(role)} radius={idx === activeRoles.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}>
            {role === lastRole && (
              <LabelList
                dataKey="_total"
                position="top"
                formatter={(v) => `${Number(v).toFixed(1)}h`}
                style={{ fill: '#aaa', fontSize: 11, fontWeight: 500 }}
              />
            )}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// Legend dots for role colour key
export function RoleLegend() {
  return (
    <div className="flex flex-wrap gap-3 mt-2">
      {Object.entries(ROLE_COLORS).map(([role, color]) => (
        <div key={role} className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: color }} />
          <span className="text-xs text-[#666]">{role}</span>
        </div>
      ))}
    </div>
  );
}
