import { Router } from 'express';
import authRoutes from './auth.routes';
import readingRoutes, { patientReadingsRouter } from './reading.routes';
import webhookRoutes from './webhook.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/readings', readingRoutes);
router.use('/patients', patientReadingsRouter);

export default router;
