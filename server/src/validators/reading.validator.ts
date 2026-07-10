import { z } from 'zod';
import { READING_TYPE_VALUES } from '../constants';

export const webhookReadingSchema = z.object({
  deviceId: z.string().min(1).max(255),
  patientId: z.string().min(1).max(255),
  type: z.enum(READING_TYPE_VALUES),
  value: z.number().finite(),
  recordedAt: z.string().datetime({ offset: true }),
});

export type WebhookReadingInput = z.infer<typeof webhookReadingSchema>;
