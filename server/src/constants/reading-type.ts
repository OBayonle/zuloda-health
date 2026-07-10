export const ReadingType = {
  HEART_RATE: 'heart_rate',
  STEPS: 'steps',
  SPO2: 'spo2',
} as const;

export const READING_TYPE_VALUES = [
  ReadingType.HEART_RATE,
  ReadingType.STEPS,
  ReadingType.SPO2,
] as const;

export type ReadingType = (typeof ReadingType)[keyof typeof ReadingType];
