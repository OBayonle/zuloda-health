import type { Patient } from '@prisma/client';
import { prisma } from '../config/database';

export const patientRepository = {
  findById(id: string): Promise<Patient | null> {
    return prisma.patient.findUnique({ where: { id } });
  },

  findByUserId(userId: string): Promise<Patient | null> {
    return prisma.patient.findUnique({ where: { userId } });
  },
};
