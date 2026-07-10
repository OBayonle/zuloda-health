import crypto from 'crypto';
import { env } from '../src/config/env';

export function signWebhookPayload(payload: object): { body: string; signature: string } {
  const body = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', env.WEBHOOK_HMAC_SECRET)
    .update(body)
    .digest('hex');

  return { body, signature };
}

export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
