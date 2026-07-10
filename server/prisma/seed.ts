import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 12;

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash('password123', BCRYPT_ROUNDS);

  const clinician = await prisma.user.upsert({
    where: { email: 'clinician@example.com' },
    update: {},
    create: {
      email: 'clinician@example.com',
      passwordHash,
      role: Role.CLINICIAN,
    },
  });

  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@example.com' },
    update: {},
    create: {
      email: 'patient@example.com',
      passwordHash,
      role: Role.PATIENT,
      patient: {
        create: {
          id: 'patient-001',
          fullName: 'Jane Doe',
        },
      },
    },
    include: { patient: true },
  });

  const patient = patientUser.patient!;

  await prisma.device.upsert({
    where: { deviceId: 'watch-001' },
    update: {},
    create: {
      deviceId: 'watch-001',
      patientId: patient.id,
      provider: 'wearable-co',
    },
  });

  console.log('Seed complete:');
  console.log(`  Clinician: ${clinician.email} (${clinician.id})`);
  console.log(`  Patient:   ${patientUser.email} (${patient.id})`);
  console.log('  Device:    watch-001');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
