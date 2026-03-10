'use client';

import { Suspense } from 'react';
import { useTimeEntries } from '@/components/time-tracking/useTimeEntries';
import GlobalFilters from '@/components/time-tracking/GlobalFilters';
import WeeklyTrendsChart from '@/components/time-tracking/WeeklyTrendsChart';
import SkeletonChart, { ErrorCard } from '@/components/time-tracking/SkeletonChart';

function TrendsContent() {
  const { entries, loading, error } = useTimeEntries();

  return (
    <>
      <GlobalFilters entries={entries} />
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Week-on-Week Trends</h1>
          <p className="text-sm text-[#555] mt-1">
            Hours logged per week, broken down by delivery role. Toggle to view by individual team member.
          </p>
        </div>

        {error ? (
          <ErrorCard message={error} />
        ) : loading ? (
          <SkeletonChart height={380} />
        ) : (
          <div className="bg-[#131313] border border-[#222] rounded-xl p-5">
            <WeeklyTrendsChart entries={entries} />
          </div>
        )}
      </div>
    </>
  );
}

export default function TrendsPage() {
  return (
    <Suspense>
      <TrendsContent />
    </Suspense>
  );
}
