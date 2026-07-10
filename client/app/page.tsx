'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoginForm } from '../components/LoginForm';
import { ReadingsTable } from '../components/ReadingsTable';
import { StatCard } from '../components/StatCard';
import { api, type Reading, type Stats } from '../services/api';

export default function DashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoading(true);
    setError(null);

    try {
      const [readingsRes, statsRes] = await Promise.all([
        api.getReadings(authToken),
        api.getStats(authToken),
      ]);
      setReadings(readingsRes.data);
      setStats(statsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('token');
    if (stored) {
      setToken(stored);
      loadDashboard(stored);
    }
  }, [loadDashboard]);

  function handleLogin(authToken: string) {
    setToken(authToken);
    loadDashboard(authToken);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setReadings([]);
    setStats(null);
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <LoginForm onLogin={handleLogin} />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl p-6">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Vitals Dashboard</h1>
          <p className="text-sm text-gray-500">Latest readings from your wearable devices</p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          Sign out
        </button>
      </header>

      {loading && (
        <div className="mb-6 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
          Loading readings…
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {stats && !loading && (
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Heart Rate"
            value={stats.latestHeartRate !== null ? String(stats.latestHeartRate) : '—'}
            unit={stats.latestHeartRate !== null ? 'bpm' : undefined}
          />
          <StatCard
            label="Today's Steps"
            value={stats.todaysSteps !== null ? stats.todaysSteps.toLocaleString() : '—'}
          />
          <StatCard
            label="SpO₂"
            value={stats.latestSpo2 !== null ? String(stats.latestSpo2) : '—'}
            unit={stats.latestSpo2 !== null ? '%' : undefined}
          />
          <StatCard label="Total Readings" value={String(stats.readingCount)} />
        </section>
      )}

      <section>
        <h2 className="mb-4 text-lg font-medium text-gray-900">Recent Readings</h2>
        {!loading && !error && <ReadingsTable readings={readings} />}
      </section>
    </main>
  );
}
