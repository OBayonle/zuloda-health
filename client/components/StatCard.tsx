'use client';

interface StatCardProps {
  label: string;
  value: string;
  unit?: string;
}

export function StatCard({ label, value, unit }: StatCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-gray-900">
        {value}
        {unit && <span className="ml-1 text-lg font-normal text-gray-500">{unit}</span>}
      </p>
    </div>
  );
}
