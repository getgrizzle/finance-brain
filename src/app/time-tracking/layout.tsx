import { Suspense } from 'react';
import TimeTrackingNav from '@/components/time-tracking/TimeTrackingNav';

export const metadata = {
  title: 'Time Tracking — Grizzle Dashboard',
};

export default function TimeTrackingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Negative margin cancels the parent <main> padding (p-8 = 2rem)
    <div className="-m-8 flex min-h-screen bg-[#0c0c0c]">
      <Suspense>
        <TimeTrackingNav />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0">
        {children}
      </div>
    </div>
  );
}
