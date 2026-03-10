import { redirect } from 'next/navigation';

export default function TimeTrackingPage() {
  redirect('/time-tracking/hours-by-person');
}
