import { describe, expect, it } from 'vitest';
import { webhookReadingSchema } from '../../src/validators';

describe('webhookReadingSchema', () => {
  const valid = {
    deviceId: 'watch-001',
    patientId: 'patient-001',
    type: 'heart_rate',
    value: 78,
    recordedAt: '2026-07-10T12:10:00Z',
  };

  it('accepts a valid payload', () => {
    const result = webhookReadingSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('rejects unknown reading types', () => {
    const result = webhookReadingSchema.safeParse({ ...valid, type: 'blood_pressure' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid datetime', () => {
    const result = webhookReadingSchema.safeParse({ ...valid, recordedAt: 'not-a-date' });
    expect(result.success).toBe(false);
  });

  it('rejects empty deviceId', () => {
    const result = webhookReadingSchema.safeParse({ ...valid, deviceId: '' });
    expect(result.success).toBe(false);
  });
});
