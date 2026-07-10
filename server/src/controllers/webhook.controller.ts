import type { Request, Response } from 'express';
import { webhookService } from '../services';
import type { WebhookReadingInput } from '../validators';

export const webhookController = {
  async ingestReading(req: Request, res: Response): Promise<void> {
    const result = await webhookService.ingest(req.body as WebhookReadingInput);

    if (result.duplicate) {
      res.status(200).json({ message: 'Duplicate event ignored', ...result });
      return;
    }

    res.status(201).json({ message: 'Reading ingested', ...result });
  },
};
