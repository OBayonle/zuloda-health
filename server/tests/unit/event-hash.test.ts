import { describe, expect, it } from 'vitest';
import { generateEventHash } from '../../src/utils/event-hash';

describe('generateEventHash', () => {
  const payload = {
    deviceId: 'watch-001',
    patientId: 'patient-001',
    type: 'heart_rate' as const,
    value: 78,
    recordedAt: '2026-07-10T12:10:00Z',
  };

  it('produces a deterministic SHA-256 hex digest', () => {
    const hash1 = generateEventHash(payload);
    const hash2 = generateEventHash(payload);

    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
  });

  it('changes when any field changes', () => {
    const base = generateEventHash(payload);
    const changed = generateEventHash({ ...payload, value: 79 });

    expect(base).not.toBe(changed);
  });
});
