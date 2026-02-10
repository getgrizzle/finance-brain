interface StatusBadgeProps {
  active: boolean;
}

export function StatusBadge({ active }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

interface TypeBadgeProps {
  type: string;
}

const typeColors: Record<string, string> = {
  in_house_uk: 'bg-blue-100 text-blue-800',
  in_house_remote: 'bg-purple-100 text-purple-800',
  freelancer_hourly: 'bg-amber-100 text-amber-800',
  freelancer_fixed: 'bg-orange-100 text-orange-800',
};

const typeLabels: Record<string, string> = {
  in_house_uk: 'In-House UK',
  in_house_remote: 'In-House Remote',
  freelancer_hourly: 'Freelancer (Hourly)',
  freelancer_fixed: 'Freelancer (Fixed)',
};

export function TypeBadge({ type }: TypeBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        typeColors[type] || 'bg-gray-100 text-gray-800'
      }`}
    >
      {typeLabels[type] || type}
    </span>
  );
}
