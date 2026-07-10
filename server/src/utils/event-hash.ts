import crypto from 'crypto';
import type { WebhookReadingInput } from '../validators';

export function generateEventHash(payload: WebhookReadingInput): string {
  const canonical = [
    payload.deviceId,
    payload.patientId,
    payload.type,
    payload.value.toString(),
    payload.recordedAt,
  ].join('|');

  return crypto.createHash('sha256').update(canonical).digest('hex');
}
