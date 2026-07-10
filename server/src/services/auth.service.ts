import bcrypt from 'bcrypt';
import { UserRole } from '../constants';
import { AppError } from '../middleware/error.middleware';
import { patientRepository, userRepository } from '../repositories';
import type { LoginResponse } from '../types';
import { signToken } from '../utils';
import type { LoginInput } from '../validators';

export const authService = {
  async login(input: LoginInput): Promise<LoginResponse> {
    const user = await userRepository.findByEmail(input.email);

    if (!user) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);

    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    let patientId: string | undefined;

    if (user.role === UserRole.PATIENT) {
      const patient = await patientRepository.findByUserId(user.id);

      if (!patient) {
        throw new AppError(500, 'Patient profile not found');
      }

      patientId = patient.id;
    }

    const token = signToken({
      sub: user.id,
      role: user.role as typeof UserRole.PATIENT | typeof UserRole.CLINICIAN,
      patientId,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        patientId,
      },
    };
  },
};
