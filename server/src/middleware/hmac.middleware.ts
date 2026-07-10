import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { WEBHOOK_SIGNATURE_HEADER } from '../constants';
import { AppError } from './error.middleware';

declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
    }
  }
}

export function verifyWebhookSignature(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const signature = req.headers[WEBHOOK_SIGNATURE_HEADER] as string | undefined;

  if (!signature) {
    next(new AppError(401, 'Missing webhook signature', 'MISSING_SIGNATURE'));
    return;
  }

  if (!req.rawBody) {
    next(new AppError(500, 'Raw body not available for signature verification'));
    return;
  }

  const expected = crypto
    .createHmac('sha256', env.WEBHOOK_HMAC_SECRET)
    .update(req.rawBody)
    .digest('hex');

  const received = signature.startsWith('sha256=') ? signature.slice(7) : signature;

  const expectedBuf = Buffer.from(expected, 'hex');
  const receivedBuf = Buffer.from(received, 'hex');

  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    next(new AppError(401, 'Invalid webhook signature', 'INVALID_SIGNATURE'));
    return;
  }

  next();
}
