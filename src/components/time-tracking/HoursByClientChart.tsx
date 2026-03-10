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
  Cell,
  LabelList,
} from 'recharts';
import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';
import {
  getUniqueClients,
  getUniqueUsers,
  msToHours,
} from './chartUtils';

// Consistent colours per team member (cycling palette)
const PERSON_PALETTE = [
  '#6366f1', '#8b5cf6', '#0ea5e9', '#10b981',
  '#f59e0b', '#ef4444', '#f97316', '#06b6d4',
];

function personColor(idx: number) {
  return PERSON_PALETTE[idx % PERSON_PALETTE.length];
}

interface Props {
  entries: EnrichedTimeEntry[];
}

export default function HoursByClientChart({ entries }: Props) {
  const [mode, setMode] = useState<'absolute' | 'percent'>('absolute');
  const [filterUser, setFilterUser] = useState<string>('all');

  const users = getUniqueUsers(entries);
  const clients = getUniqueClients(entries);

  const filtered = filterUser === 'all' ? entries : entries.filter(e => e.user.id === filterUser);

  if (clients.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#555] text-sm">
        No time entries found for this period.
      </div>
    );
  }

  // Build data: one row per client
  const data = clients.map(client => {
    const clientEntries = filtered.filter(e => e.client === client);
    const row: Record<string, string | number> = { client };
    let total = 0;
    users.forEach((u, idx) => {
      const hours = msToHours(
        clientEntries.filter(e => e.user.id === u.id).reduce((s, e) => s + e.duration, 0)
      );
      row[u.username] = hours;
      total += hours;
      void idx; // used below
    });
    row._total = Math.round(total * 10) / 10;
    return row;
  }).filter(d => (d._total as number) > 0);

  // Sort by total desc
  data.sort((a, b) => (b._total as number) - (a._total as number));

  // Convert to percent if needed
  const chartData = data.map(row => {
    if (mode === 'absolute') return row;
    const total = row._total as number;
    const pct: Record<string, string | number> = { client: row.client };
    users.forEach(u => {
      pct[u.username] = total > 0 ? Math.round(((row[u.username] as number) / total) * 100) : 0;
    });
    pct._total = 100;
    return pct;
  });

  const activeUsers = users.filter(u => data.some(d => (d[u.username] as number) > 0));

  const barHeight = Math.max(320, data.length * 48);

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-1">
          {(['absolute', 'percent'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                mode === m
                  ? 'bg-[#2a2a2a] text-white'
                  : 'text-[#666] hover:text-white hover:bg-[#1a1a1a]'
              }`}
            >
              {m === 'absolute' ? 'Hours' : '% of Client'}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-[#333]" />
        <select
          value={filterUser}
          onChange={e => setFilterUser(e.target.value)}
          className="bg-[#1a1a1a] border border-[#333] text-xs text-[#ccc] rounded-md px-2 py-1.5 outline-none"
        >
          <option value="all">All Members</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.username}</option>
          ))}
        </select>
      </div>

      <ResponsiveContainer width="100%" height={barHeight}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 5, right: 60, left: 0, bottom: 5 }}
        >
          <XAxis
            type="number"
            tickFormatter={v => mode === 'percent' ? `${v}%` : `${v}h`}
            tick={{ fill: '#666', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="client"
            width={120}
            tick={{ fill: '#888', fontSize: 12 }}
            axisLine={{ stroke: '#333' }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8 }}
            labelStyle={{ color: '#ccc', fontWeight: 600 }}
            itemStyle={{ color: '#aaa' }}
            formatter={(value, name) => [
              mode === 'percent' ? `${Number(value)}%` : `${Number(value).toFixed(1)}h`,
              String(name),
            ]}
          />
          <Legend
            wrapperStyle={{ paddingTop: 12 }}
            formatter={(value: string) => (
              <span style={{ color: '#888', fontSize: 12 }}>{value}</span>
            )}
          />
          {activeUsers.map((u, idx) => (
            <Bar key={u.id} dataKey={u.username} stackId="a" radius={idx === activeUsers.length - 1 ? [0, 3, 3, 0] : [0, 0, 0, 0]}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={personColor(idx)} />
              ))}
              {u.id === activeUsers[activeUsers.length - 1].id && (
                <LabelList
                  dataKey="_total"
                  position="right"
                  formatter={(v) => mode === 'percent' ? '' : `${Number(v).toFixed(1)}h`}
                  style={{ fill: '#666', fontSize: 11 }}
                />
              )}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
