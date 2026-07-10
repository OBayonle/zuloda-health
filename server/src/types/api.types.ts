export interface ReadingResponse {
  id: string;
  patientId: string;
  deviceId: string;
  type: string;
  value: number;
  recordedAt: string;
}

export interface StatsResponse {
  latestHeartRate: number | null;
  todaysSteps: number | null;
  latestSpo2: number | null;
  readingCount: number;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    role: string;
    patientId?: string;
  };
}

export interface WebhookResponse {
  id: string;
  duplicate: boolean;
}
