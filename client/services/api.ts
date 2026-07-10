export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    role: string;
    patientId?: string;
  };
}

export interface Reading {
  id: string;
  patientId: string;
  deviceId: string;
  type: string;
  value: number;
  recordedAt: string;
}

export interface Stats {
  latestHeartRate: number | null;
  todaysSteps: number | null;
  latestSpo2: number | null;
  readingCount: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  login(email: string, password: string): Promise<LoginResponse> {
    return apiFetch<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getReadings(token: string): Promise<{ data: Reading[] }> {
    return apiFetch('/api/readings', {}, token);
  },

  getStats(token: string): Promise<Stats> {
    return apiFetch('/api/readings/stats', {}, token);
  },
};
