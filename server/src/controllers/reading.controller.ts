import type { Request, Response } from 'express';
import { readingService } from '../services';

function parsePagination(query: Request['query']): { limit: number; offset: number } {
  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  return { limit, offset };
}

export const readingController = {
  async getOwnReadings(req: Request, res: Response): Promise<void> {
    const { limit, offset } = parsePagination(req.query);
    const readings = await readingService.getReadings(req.user!, { limit, offset });
    res.status(200).json({ data: readings });
  },

  async getPatientReadings(req: Request, res: Response): Promise<void> {
    const patientId = req.params.id as string;
    const { limit, offset } = parsePagination(req.query);

    await readingService.assertPatientExists(patientId);
    const readings = await readingService.getReadings(req.user!, {
      patientId,
      limit,
      offset,
    });

    res.status(200).json({ data: readings });
  },

  async getStats(req: Request, res: Response): Promise<void> {
    const patientId = typeof req.query.patientId === 'string' ? req.query.patientId : undefined;
    const stats = await readingService.getStats(req.user!, patientId);
    res.status(200).json(stats);
  },
};
