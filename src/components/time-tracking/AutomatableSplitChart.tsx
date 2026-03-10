'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';
import {
  msToHours,
  groupByWeek,
  formatWeekLabel,
  getUniqueUsers,
  CATEGORY_COLORS,
} from './chartUtils';

interface Props {
  entries: EnrichedTimeEntry[];
}

function TaskBar({ task, hours, maxHours }: { task: string; hours: number; maxHours: number }) {
  const pct = maxHours > 0 ? (hours / maxHours) * 100 : 0;
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-0.5">
        <span className="text-[#aaa] truncate max-w-[75%]">{task}</span>
        <span className="text-[#666]">{hours.toFixed(1)}h</span>
      </div>
      <div className="h-1 bg-[#222] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, background: CATEGORY_COLORS.automatable }}
        />
      </div>
    </div>
  );
}

export default function AutomatableSplitChart({ entries }: Props) {
  const users = getUniqueUsers(entries);

  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#555] text-sm">
        No time entries found for this period.
      </div>
    );
  }

  // Overall totals for donut
  const totalAuto = msToHours(
    entries.filter(e => e.taskCategory === 'automatable').reduce((s, e) => s + e.duration, 0)
  );
  const totalStrategic = msToHours(
    entries.filter(e => e.taskCategory === 'strategic' && e.roleCategory !== 'other' && e.roleCategory !== 'internal').reduce((s, e) => s + e.duration, 0)
  );
  const totalOther = msToHours(
    entries.filter(e => e.roleCategory === 'other' || e.roleCategory === 'internal').reduce((s, e) => s + e.duration, 0)
  );

  const donutData = [
    { name: 'Automatable', value: totalAuto, color: CATEGORY_COLORS.automatable },
    { name: 'Strategic', value: totalStrategic, color: CATEGORY_COLORS.strategic },
    { name: 'Other / Internal', value: totalOther, color: CATEGORY_COLORS.other },
  ].filter(d => d.value > 0);

  // Weekly trend data
  const byWeek = groupByWeek(entries);
  const weeklyData = Array.from(byWeek.entries()).map(([week, we]) => ({
    weekLabel: formatWeekLabel(week),
    Automatable: msToHours(we.filter(e => e.taskCategory === 'automatable').reduce((s, e) => s + e.duration, 0)),
    Strategic: msToHours(we.filter(e => e.taskCategory === 'strategic').reduce((s, e) => s + e.duration, 0)),
    Other: msToHours(we.filter(e => e.roleCategory === 'other' || e.roleCategory === 'internal').reduce((s, e) => s + e.duration, 0)),
  }));

  return (
    <div className="space-y-8">
      {/* Summary row: donut + weekly trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut */}
        <div className="bg-[#131313] border border-[#222] rounded-xl p-5">
          <h3 className="text-sm font-medium text-[#ccc] mb-4">Overall Split</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {donutData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8 }}
                  formatter={(value, name) => [`${Number(value).toFixed(1)}h`, String(name)]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {donutData.map(d => (
                <div key={d.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color }} />
                  <div>
                    <p className="text-xs text-[#ccc]">{d.name}</p>
                    <p className="text-sm font-semibold text-white">{d.value.toFixed(1)}h</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Weekly stacked bar */}
        <div className="bg-[#131313] border border-[#222] rounded-xl p-5">
          <h3 className="text-sm font-medium text-[#ccc] mb-4">Weekly Trend</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <XAxis
                dataKey="weekLabel"
                tick={{ fill: '#666', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={v => `${v}h`}
                tick={{ fill: '#555', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8 }}
                formatter={(value, name) => [`${Number(value).toFixed(1)}h`, String(name)]}
              />
              <Bar dataKey="Automatable" stackId="a" fill={CATEGORY_COLORS.automatable} radius={[0, 0, 0, 0]} />
              <Bar dataKey="Strategic" stackId="a" fill={CATEGORY_COLORS.strategic} radius={[0, 0, 0, 0]} />
              <Bar dataKey="Other" stackId="a" fill={CATEGORY_COLORS.other} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-person breakdown */}
      <div>
        <h3 className="text-sm font-medium text-[#888] mb-4 uppercase tracking-wide">
          Per Person
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map(user => {
            const ue = entries.filter(e => e.user.id === user.id);
            const autoH = msToHours(ue.filter(e => e.taskCategory === 'automatable').reduce((s, e) => s + e.duration, 0));
            const stratH = msToHours(ue.filter(e => e.taskCategory === 'strategic').reduce((s, e) => s + e.duration, 0));
            const otherH = msToHours(ue.filter(e => e.roleCategory === 'other' || e.roleCategory === 'internal').reduce((s, e) => s + e.duration, 0));
            const totalH = autoH + stratH + otherH;

            // Top automatable tasks
            const autoTaskMap = new Map<string, number>();
            for (const e of ue.filter(e => e.taskCategory === 'automatable')) {
              autoTaskMap.set(e.task.name, (autoTaskMap.get(e.task.name) || 0) + msToHours(e.duration));
            }
            const topAutoTasks = Array.from(autoTaskMap.entries())
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5);
            const maxTaskHours = topAutoTasks[0]?.[1] || 0;

            const personData = [
              { name: 'Automatable', value: autoH, color: CATEGORY_COLORS.automatable },
              { name: 'Strategic', value: stratH, color: CATEGORY_COLORS.strategic },
              { name: 'Other', value: otherH, color: CATEGORY_COLORS.other },
            ].filter(d => d.value > 0);

            return (
              <div key={user.id} className="bg-[#131313] border border-[#222] rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-white">{user.username}</h4>
                  <span className="text-xs text-[#555]">{totalH.toFixed(1)}h total</span>
                </div>

                {/* Mini donut */}
                <div className="flex items-center gap-4 mb-4">
                  <ResponsiveContainer width={80} height={80}>
                    <PieChart>
                      <Pie
                        data={personData}
                        cx="50%"
                        cy="50%"
                        innerRadius={24}
                        outerRadius={36}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {personData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1">
                    {personData.map(d => (
                      <div key={d.name} className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-sm" style={{ background: d.color }} />
                        <span className="text-xs text-[#666]">{d.name}</span>
                        <span className="text-xs font-medium text-[#aaa] ml-auto pl-2">
                          {totalH > 0 ? Math.round((d.value / totalH) * 100) : 0}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top automatable tasks */}
                {topAutoTasks.length > 0 && (
                  <div>
                    <p className="text-xs text-[#555] uppercase tracking-wide mb-2">
                      Top automatable tasks
                    </p>
                    {topAutoTasks.map(([task, hours]) => (
                      <TaskBar key={task} task={task} hours={hours} maxHours={maxTaskHours} />
                    ))}
                  </div>
                )}
                {topAutoTasks.length === 0 && (
                  <p className="text-xs text-[#444]">No automatable tasks logged.</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
