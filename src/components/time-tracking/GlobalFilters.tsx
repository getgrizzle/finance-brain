'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';
import { defaultDateRange, getUniqueUsers } from './chartUtils';

const PRESETS = [
  { label: 'Last 7d', days: 7 },
  { label: 'Last 30d', days: 30 },
  { label: 'Last 90d', days: 90 },
];

interface GlobalFiltersProps {
  entries: EnrichedTimeEntry[];
}

export default function GlobalFilters({ entries }: GlobalFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customOpen, setCustomOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);

  const { start: defaultStart, end: defaultEnd } = defaultDateRange();
  const currentStart = parseInt(searchParams.get('start') || String(defaultStart));
  const currentEnd = parseInt(searchParams.get('end') || String(defaultEnd));
  const currentMembers = searchParams.get('members') || 'all';

  const users = useMemo(() => getUniqueUsers(entries), [entries]);

  const selectedMemberIds = useMemo(
    () => (currentMembers === 'all' ? [] : currentMembers.split(',')),
    [currentMembers]
  );

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val) params.set(key, val);
        else params.delete(key);
      }
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  function applyPreset(days: number) {
    const end = Date.now();
    const start = end - days * 24 * 60 * 60 * 1000;
    updateParams({ start: String(start), end: String(end) });
    setCustomOpen(false);
  }

  function isPresetActive(days: number) {
    const expectedStart = Date.now() - days * 24 * 60 * 60 * 1000;
    return Math.abs(currentStart - expectedStart) < 60 * 60 * 1000; // within 1h
  }

  function toggleMember(id: string) {
    const current = selectedMemberIds.includes(id)
      ? selectedMemberIds.filter(m => m !== id)
      : [...selectedMemberIds, id];
    updateParams({ members: current.length === 0 ? 'all' : current.join(',') });
  }

  function clearMembers() {
    updateParams({ members: 'all' });
  }

  // Format date to YYYY-MM-DD for input[type=date]
  function toDateInput(ms: number) {
    return new Date(ms).toISOString().split('T')[0];
  }

  return (
    <div className="flex items-center gap-3 px-5 py-3 border-b border-[#222] bg-[#0f0f0f] flex-wrap">
      {/* Date presets */}
      <div className="flex items-center gap-1">
        {PRESETS.map(p => (
          <button
            key={p.days}
            onClick={() => applyPreset(p.days)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
              isPresetActive(p.days)
                ? 'bg-[#2a2a2a] text-white'
                : 'text-[#888] hover:text-white hover:bg-[#1a1a1a]'
            }`}
          >
            {p.label}
          </button>
        ))}

        {/* Custom range */}
        <div className="relative">
          <button
            onClick={() => setCustomOpen(!customOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md text-[#888] hover:text-white hover:bg-[#1a1a1a] transition-colors"
          >
            <Calendar size={12} />
            Custom
          </button>
          {customOpen && (
            <div className="absolute top-full left-0 mt-1 bg-[#1a1a1a] border border-[#333] rounded-lg p-3 z-20 shadow-xl min-w-[220px]">
              <div className="flex flex-col gap-2">
                <label className="text-xs text-[#666]">
                  From
                  <input
                    type="date"
                    defaultValue={toDateInput(currentStart)}
                    onChange={e => {
                      const ms = new Date(e.target.value).getTime();
                      if (!isNaN(ms)) updateParams({ start: String(ms) });
                    }}
                    className="mt-1 block w-full bg-[#111] border border-[#333] rounded px-2 py-1 text-white text-xs"
                  />
                </label>
                <label className="text-xs text-[#666]">
                  To
                  <input
                    type="date"
                    defaultValue={toDateInput(currentEnd)}
                    onChange={e => {
                      const ms = new Date(e.target.value).getTime() + 86399999;
                      if (!isNaN(ms)) updateParams({ end: String(ms) });
                    }}
                    className="mt-1 block w-full bg-[#111] border border-[#333] rounded px-2 py-1 text-white text-xs"
                  />
                </label>
                <button
                  onClick={() => setCustomOpen(false)}
                  className="text-xs text-[#555] hover:text-white mt-1"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-px h-4 bg-[#333]" />

      {/* Team member filter */}
      <div className="relative">
        <button
          onClick={() => setMemberOpen(!memberOpen)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${
            selectedMemberIds.length > 0
              ? 'bg-[#2a2a2a] text-white'
              : 'text-[#888] hover:text-white hover:bg-[#1a1a1a]'
          }`}
        >
          {selectedMemberIds.length === 0
            ? 'All Members'
            : `${selectedMemberIds.length} selected`}
          <ChevronDown size={12} />
        </button>

        {memberOpen && (
          <div className="absolute top-full left-0 mt-1 bg-[#1a1a1a] border border-[#333] rounded-lg p-2 z-20 shadow-xl min-w-[180px]">
            {users.map(u => (
              <label
                key={u.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#222] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedMemberIds.includes(u.id)}
                  onChange={() => toggleMember(u.id)}
                  className="accent-indigo-500"
                />
                <span className="text-xs text-[#ccc]">{u.username}</span>
              </label>
            ))}
            {users.length === 0 && (
              <p className="text-xs text-[#555] px-2 py-1">No data yet</p>
            )}
            {selectedMemberIds.length > 0 && (
              <button
                onClick={clearMembers}
                className="flex items-center gap-1 text-xs text-[#666] hover:text-white mt-1 px-2"
              >
                <X size={10} /> Clear
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
