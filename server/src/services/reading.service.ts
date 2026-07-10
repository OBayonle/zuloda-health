import type { Reading } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { UserRole } from '../constants';
import { prisma } from '../config/database';
import type { AuthPayload } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import {
  deviceRepository,
  patientRepository,
  readingRepository,
  webhookEventRepository,
} from '../repositories';
import type { ReadingResponse, StatsResponse, WebhookResponse } from '../types';
import { generateEventHash } from '../utils';
import type { WebhookReadingInput } from '../validators';

function toReadingResponse(reading: Reading): ReadingResponse {
  return {
    id: reading.id,
    patientId: reading.patientId,
    deviceId: reading.deviceId,
    type: reading.type,
    value: reading.value,
    recordedAt: reading.recordedAt.toISOString(),
  };
}

export const webhookService = {
  async ingest(payload: WebhookReadingInput): Promise<WebhookResponse> {
    const eventHash = generateEventHash(payload);

    const existing = await webhookEventRepository.findByHash(eventHash);

    if (existing) {
      return { id: existing.id, duplicate: true };
    }

    const device = await deviceRepository.findByDeviceId(payload.deviceId);

    if (!device) {
      throw new AppError(404, 'Device not registered', 'DEVICE_NOT_FOUND');
    }

    if (device.patientId !== payload.patientId) {
      throw new AppError(403, 'Device does not belong to patient', 'DEVICE_PATIENT_MISMATCH');
    }

    const patient = await patientRepository.findById(payload.patientId);

    if (!patient) {
      throw new AppError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
    }

    try {
      const webhookEvent = await prisma.$transaction(async (tx) => {
        await tx.reading.create({
          data: {
            patientId: patient.id,
            deviceId: device.id,
            type: payload.type,
            value: payload.value,
            recordedAt: new Date(payload.recordedAt),
          },
        });

        return tx.webhookEvent.create({ data: { eventHash } });
      });

      return { id: webhookEvent.id, duplicate: false };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const duplicate = await webhookEventRepository.findByHash(eventHash);
        return { id: duplicate!.id, duplicate: true };
      }
      throw error;
    }
  },
};

export const readingService = {
  async getReadings(
    user: AuthPayload,
    options: { patientId?: string; limit?: number; offset?: number } = {},
  ): Promise<ReadingResponse[]> {
    const scope = this.resolveReadScope(user, options.patientId);
    const readings = await readingRepository.findMany({
      patientId: scope,
      limit: options.limit,
      offset: options.offset,
    });

    return readings.map(toReadingResponse);
  },

  async getStats(user: AuthPayload, patientId?: string): Promise<StatsResponse> {
    const scope = this.resolveReadScope(user, patientId);

    const [latestHeartRate, todaysSteps, latestSpo2, readingCount] = await Promise.all([
      readingRepository.findLatestByType('heart_rate', { patientId: scope }),
      readingRepository.findLatestStepsToday({ patientId: scope }),
      readingRepository.findLatestByType('spo2', { patientId: scope }),
      readingRepository.count({ patientId: scope }),
    ]);

    return {
      latestHeartRate: latestHeartRate?.value ?? null,
      todaysSteps: todaysSteps?.value ?? null,
      latestSpo2: latestSpo2?.value ?? null,
      readingCount,
    };
  },

  resolveReadScope(user: AuthPayload, requestedPatientId?: string): string | undefined {
    if (user.role === UserRole.PATIENT) {
      if (!user.patientId) {
        throw new AppError(403, 'Patient profile not linked', 'FORBIDDEN');
      }

      if (requestedPatientId && requestedPatientId !== user.patientId) {
        throw new AppError(403, 'Cannot access another patient\'s readings', 'FORBIDDEN');
      }

      return user.patientId;
    }

    return requestedPatientId;
  },

  async assertPatientExists(patientId: string): Promise<void> {
    const patient = await patientRepository.findById(patientId);

    if (!patient) {
      throw new AppError(404, 'Patient not found', 'PATIENT_NOT_FOUND');
    }
  },
};
