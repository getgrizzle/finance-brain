'use client';

import { Suspense } from 'react';
import { useTimeEntries } from '@/components/time-tracking/useTimeEntries';
import GlobalFilters from '@/components/time-tracking/GlobalFilters';
import HoursByPersonChart, { RoleLegend } from '@/components/time-tracking/HoursByPersonChart';
import SkeletonChart, { ErrorCard } from '@/components/time-tracking/SkeletonChart';

function HoursByPersonContent() {
  const { entries, loading, error } = useTimeEntries();

  return (
    <>
      <GlobalFilters entries={entries} />
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Hours by Person + Role</h1>
          <p className="text-sm text-[#555] mt-1">
            Total hours logged per team member, broken down by delivery role.
          </p>
        </div>

        {error ? (
          <ErrorCard message={error} />
        ) : loading ? (
          <SkeletonChart height={380} />
        ) : (
          <div className="bg-[#131313] border border-[#222] rounded-xl p-5">
            <HoursByPersonChart entries={entries} />
            <RoleLegend />
          </div>
        )}
      </div>
    </>
  );
}

export default function HoursByPersonPage() {
  return (
    <Suspense>
      <HoursByPersonContent />
    </Suspense>
  );
}
