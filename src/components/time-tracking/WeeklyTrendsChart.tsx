'use client';

import { useState } from 'react';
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
  buildWeeklyRoleData,
  calcWeekOnWeekChange,
  getUniqueRoles,
  getUniqueUsers,
  getRoleColor,
} from './chartUtils';

interface Props {
  entries: EnrichedTimeEntry[];
}

// Custom label for the most-recent bar total + WoW change
function WoWLabel(props: {
  x?: number;
  y?: number;
  width?: number;
  value?: number;
  isLast?: boolean;
  change?: number | null;
}) {
  const { x = 0, y = 0, width = 0, value, isLast, change } = props;
  if (!isLast || value === undefined || value === 0) return null;
  const label = change !== null && change !== undefined
    ? `${change > 0 ? '+' : ''}${change}%`
    : '';
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill={change != null && change > 0 ? '#10b981' : change != null && change < 0 ? '#ef4444' : '#888'}
      textAnchor="middle"
      fontSize={10}
      fontWeight={600}
    >
      {label}
    </text>
  );
}

export default function WeeklyTrendsChart({ entries }: Props) {
  const users = getUniqueUsers(entries);
  const [selectedUser, setSelectedUser] = useState<string>('all');

  const filteredEntries =
    selectedUser === 'all'
      ? entries
      : entries.filter(e => e.user.id === selectedUser);

  const roles = getUniqueRoles(filteredEntries);
  const weeklyData = buildWeeklyRoleData(filteredEntries, roles);
  const wowChange = calcWeekOnWeekChange(weeklyData, roles);
  const activeRoles = roles.filter(r => weeklyData.some(d => (d[r] as number) > 0));
  const lastWeekIdx = weeklyData.length - 1;

  if (weeklyData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#555] text-sm">
        No time entries found for this period.
      </div>
    );
  }

  return (
    <div>
      {/* Person toggle */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setSelectedUser('all')}
          className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
            selectedUser === 'all'
              ? 'bg-[#2a2a2a] text-white'
              : 'text-[#666] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          All Team
        </button>
        {users.map(u => (
          <button
            key={u.id}
            onClick={() => setSelectedUser(u.id)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
              selectedUser === u.id
                ? 'bg-[#2a2a2a] text-white'
                : 'text-[#666] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            {u.username}
          </button>
        ))}
      </div>

      {wowChange !== null && (
        <p className="text-xs text-[#666] mb-3">
          Latest week vs previous:{' '}
          <span className={wowChange > 0 ? 'text-emerald-400' : wowChange < 0 ? 'text-red-400' : 'text-[#888]'}>
            {wowChange > 0 ? '+' : ''}{wowChange}%
          </span>
        </p>
      )}

      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={weeklyData} margin={{ top: 28, right: 20, left: 0, bottom: 5 }}>
          <XAxis
            dataKey="weekLabel"
            tick={{ fill: '#888', fontSize: 11 }}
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
          {activeRoles.map((role, roleIdx) => (
            <Bar
              key={role}
              dataKey={role}
              stackId="a"
              fill={getRoleColor(role)}
              radius={roleIdx === activeRoles.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
            >
              {/* WoW annotation on the last bar's top segment */}
              {role === activeRoles[activeRoles.length - 1] && (
                <LabelList
                  content={barProps => {
                    // Find index of the current bar
                    const idx = weeklyData.findIndex(
                      d => d.weekLabel === (barProps as { value?: unknown }).value
                    );
                    const isLast = idx === lastWeekIdx;
                    const total = activeRoles.reduce(
                      (s, r) => s + Number(weeklyData[idx]?.[r] || 0),
                      0
                    );
                    return (
                      <WoWLabel
                        {...(barProps as { x?: number; y?: number; width?: number })}
                        value={total}
                        isLast={isLast}
                        change={wowChange}
                      />
                    );
                  }}
                />
              )}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
