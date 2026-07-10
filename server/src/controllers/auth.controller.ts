import type { Request, Response } from 'express';
import { authService } from '../services';
import type { LoginInput } from '../validators';

export const authController = {
  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body as LoginInput);
    res.status(200).json(result);
  },
};
