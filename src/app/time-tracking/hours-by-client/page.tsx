'use client';

import { Suspense } from 'react';
import { useTimeEntries } from '@/components/time-tracking/useTimeEntries';
import GlobalFilters from '@/components/time-tracking/GlobalFilters';
import HoursByClientChart from '@/components/time-tracking/HoursByClientChart';
import SkeletonChart, { ErrorCard } from '@/components/time-tracking/SkeletonChart';

function HoursByClientContent() {
  const { entries, loading, error } = useTimeEntries();

  return (
    <>
      <GlobalFilters entries={entries} />
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Hours by Client</h1>
          <p className="text-sm text-[#555] mt-1">
            Time spent per client, segmented by team member. Toggle between absolute hours and percentage split.
          </p>
        </div>

        {error ? (
          <ErrorCard message={error} />
        ) : loading ? (
          <SkeletonChart height={420} />
        ) : (
          <div className="bg-[#131313] border border-[#222] rounded-xl p-5">
            <HoursByClientChart entries={entries} />
          </div>
        )}
      </div>
    </>
  );
}

export default function HoursByClientPage() {
  return (
    <Suspense>
      <HoursByClientContent />
    </Suspense>
  );
}
