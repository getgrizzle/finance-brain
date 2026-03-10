'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { BarChart2, TrendingUp, Users, Zap } from 'lucide-react';

const navItems = [
  { href: '/time-tracking/hours-by-person', label: 'Hours by Person', icon: Users },
  { href: '/time-tracking/trends', label: 'Week-on-Week', icon: TrendingUp },
  { href: '/time-tracking/hours-by-client', label: 'Hours by Client', icon: BarChart2 },
  { href: '/time-tracking/automatable', label: 'Automatable Split', icon: Zap },
];

export default function TimeTrackingNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = searchParams.toString();

  return (
    <aside className="w-48 shrink-0 bg-[#131313] border-r border-[#222] flex flex-col">
      <div className="px-4 py-4 border-b border-[#222]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#666]">
          Time Tracking
        </p>
      </div>
      <nav className="flex-1 p-3">
        <ul className="space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            const href = params ? `${item.href}?${params}` : item.href;
            return (
              <li key={item.href}>
                <Link
                  href={href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-[#1e1e1e] text-white font-medium'
                      : 'text-[#888] hover:bg-[#1a1a1a] hover:text-white'
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
