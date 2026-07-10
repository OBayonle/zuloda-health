import { Router } from 'express';
import { readingController } from '../controllers';
import { authenticate } from '../middleware/auth.middleware';
import { requireClinician } from '../middleware/rbac.middleware';
import { asyncHandler } from '../utils';

const router = Router();

router.use(authenticate);

router.get('/stats', asyncHandler(readingController.getStats));
router.get('/', asyncHandler(readingController.getOwnReadings));

export default router;

export const patientReadingsRouter = Router();

patientReadingsRouter.use(authenticate, requireClinician);
patientReadingsRouter.get(
  '/:id/readings',
  asyncHandler(readingController.getPatientReadings),
);
