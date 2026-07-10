import { Router } from 'express';
import { webhookController } from '../controllers';
import { verifyWebhookSignature } from '../middleware/hmac.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils';
import { webhookReadingSchema } from '../validators';

const router = Router();

router.post(
  '/readings',
  verifyWebhookSignature,
  validateBody(webhookReadingSchema),
  asyncHandler(webhookController.ingestReading),
);

export default router;
