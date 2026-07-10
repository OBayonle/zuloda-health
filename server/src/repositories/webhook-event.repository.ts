import { prisma } from '../config/database';

export const webhookEventRepository = {
  findByHash(eventHash: string) {
    return prisma.webhookEvent.findUnique({ where: { eventHash } });
  },

  create(eventHash: string) {
    return prisma.webhookEvent.create({ data: { eventHash } });
  },
};
