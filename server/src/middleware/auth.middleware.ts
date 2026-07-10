import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole, type UserRoleValue } from '../constants';
import { AppError } from './error.middleware';

export interface AuthPayload {
  sub: string;
  role: UserRoleValue;
  patientId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    return;
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthPayload;

    if (!payload.sub || !Object.values(UserRole).includes(payload.role)) {
      next(new AppError(401, 'Invalid token', 'UNAUTHORIZED'));
      return;
    }

    req.user = payload;
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
  }
}
