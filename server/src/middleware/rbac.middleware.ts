import type { NextFunction, Request, Response } from 'express';
import { UserRole, type UserRoleValue } from '../constants';
import { AppError } from './error.middleware';

export function requireRole(...roles: UserRoleValue[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'Insufficient permissions', 'FORBIDDEN'));
      return;
    }

    next();
  };
}

export const requireClinician = requireRole(UserRole.CLINICIAN);
