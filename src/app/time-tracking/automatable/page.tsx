'use client';

import { Suspense } from 'react';
import { useTimeEntries } from '@/components/time-tracking/useTimeEntries';
import GlobalFilters from '@/components/time-tracking/GlobalFilters';
import AutomatableSplitChart from '@/components/time-tracking/AutomatableSplitChart';
import SkeletonChart, { SkeletonDonut, ErrorCard } from '@/components/time-tracking/SkeletonChart';

function AutomatableContent() {
  const { entries, loading, error } = useTimeEntries();

  return (
    <>
      <GlobalFilters entries={entries} />
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Automatable vs Strategic Split</h1>
          <p className="text-sm text-[#555] mt-1">
            How much of each person&apos;s time is spent on automatable tasks vs strategic work.
          </p>
        </div>

        {error ? (
          <ErrorCard message={error} />
        ) : loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonDonut />
            <SkeletonChart height={256} />
          </div>
        ) : (
          <AutomatableSplitChart entries={entries} />
        )}
      </div>
    </>
  );
}

export default function AutomatablePage() {
  return (
    <Suspense>
      <AutomatableContent />
    </Suspense>
  );
}
