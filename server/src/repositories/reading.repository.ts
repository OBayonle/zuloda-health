import type { Reading, ReadingType } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateReadingData {
  patientId: string;
  deviceId: string;
  type: ReadingType;
  value: number;
  recordedAt: Date;
}

export interface ReadingFilters {
  patientId?: string;
  limit?: number;
  offset?: number;
}

export const readingRepository = {
  create(data: CreateReadingData): Promise<Reading> {
    return prisma.reading.create({ data });
  },

  findMany(filters: ReadingFilters = {}): Promise<Reading[]> {
    const { patientId, limit = 50, offset = 0 } = filters;

    return prisma.reading.findMany({
      where: patientId ? { patientId } : undefined,
      orderBy: { recordedAt: 'desc' },
      take: limit,
      skip: offset,
    });
  },

  count(filters: { patientId?: string } = {}): Promise<number> {
    return prisma.reading.count({
      where: filters.patientId ? { patientId: filters.patientId } : undefined,
    });
  },

  findLatestByType(
    type: ReadingType,
    filters: { patientId?: string } = {},
  ): Promise<Reading | null> {
    return prisma.reading.findFirst({
      where: {
        type,
        ...(filters.patientId && { patientId: filters.patientId }),
      },
      orderBy: { recordedAt: 'desc' },
    });
  },

  findLatestStepsToday(filters: { patientId?: string } = {}): Promise<Reading | null> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    return prisma.reading.findFirst({
      where: {
        type: 'steps',
        recordedAt: { gte: startOfDay },
        ...(filters.patientId && { patientId: filters.patientId }),
      },
      orderBy: { recordedAt: 'desc' },
    });
  },
};
