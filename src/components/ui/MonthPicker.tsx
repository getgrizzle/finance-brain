'use client';

interface MonthPickerProps {
  value: string;
  onChange: (month: string) => void;
  className?: string;
}

function generateMonths(): string[] {
  const months: string[] = [];
  const now = new Date();
  // Generate 12 months back and 3 months forward
  for (let i = -12; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    months.push(`${year}_${month}`);
  }
  return months;
}

function formatMonth(month: string): string {
  const [year, m] = month.split('_');
  const date = new Date(parseInt(year), parseInt(m) - 1, 1);
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

export function MonthPicker({ value, onChange, className = '' }: MonthPickerProps) {
  const months = generateMonths();

  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${className}`}
    >
      {months.map(m => (
        <option key={m} value={m}>
          {formatMonth(m)}
        </option>
      ))}
    </select>
  );
}

export function getCurrentMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}_${month}`;
}
