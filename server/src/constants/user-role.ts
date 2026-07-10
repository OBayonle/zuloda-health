export const UserRole = {
  PATIENT: 'PATIENT',
  CLINICIAN: 'CLINICIAN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];
