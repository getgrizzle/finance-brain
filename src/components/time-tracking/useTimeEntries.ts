'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import type { EnrichedTimeEntry } from '@/app/api/time-entries/route';
import { defaultDateRange } from './chartUtils';

interface UseTimeEntriesResult {
  entries: EnrichedTimeEntry[];
  loading: boolean;
  error: string | null;
}

export function useTimeEntries(): UseTimeEntriesResult {
  const searchParams = useSearchParams();
  const [entries, setEntries] = useState<EnrichedTimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { start: defaultStart, end: defaultEnd } = defaultDateRange();
  const start = searchParams.get('start') || String(defaultStart);
  const end = searchParams.get('end') || String(defaultEnd);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/time-entries?start=${start}&end=${end}`)
      .then(async res => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        return res.json() as Promise<EnrichedTimeEntry[]>;
      })
      .then(data => {
        if (!cancelled) {
          setEntries(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.message || 'Failed to load time entries');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [start, end]);

  // Filter by member selection from URL params
  const membersParam = searchParams.get('members');
  const filteredEntries =
    membersParam && membersParam !== 'all'
      ? entries.filter(e => membersParam.split(',').includes(e.user.id))
      : entries;

  return { entries: filteredEntries, loading, error };
}
