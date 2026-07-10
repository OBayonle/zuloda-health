import { Router } from 'express';
import { authController } from '../controllers';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils';
import { loginSchema } from '../validators';

const router = Router();

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(authController.login),
);

export default router;
