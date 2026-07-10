import type { Device } from '@prisma/client';
import { prisma } from '../config/database';

export const deviceRepository = {
  findByDeviceId(deviceId: string): Promise<Device | null> {
    return prisma.device.findUnique({ where: { deviceId } });
  },
};
