'use client';

import type { Reading } from '../services/api';

function formatType(type: string): string {
  switch (type) {
    case 'heart_rate':
      return 'Heart Rate';
    case 'spo2':
      return 'SpO₂';
    case 'steps':
      return 'Steps';
    default:
      return type;
  }
}

function formatValue(type: string, value: number): string {
  if (type === 'heart_rate') return `${value} bpm`;
  if (type === 'spo2') return `${value}%`;
  return value.toLocaleString();
}

export function ReadingsTable({ readings }: { readings: Reading[] }) {
  if (readings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
        <p className="text-gray-500">No readings yet.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Type
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Value
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Recorded At
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {readings.map((reading) => (
            <tr key={reading.id}>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                {formatType(reading.type)}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                {formatValue(reading.type, reading.value)}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {new Date(reading.recordedAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
