import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { WEBHOOK_SIGNATURE_HEADER } from '../../src/constants';
import { authHeader, signWebhookPayload } from '../helpers';

const app = createApp();

describe('POST /api/webhooks/readings', () => {
  const payload = {
    deviceId: 'watch-001',
    patientId: 'patient-001',
    type: 'heart_rate',
    value: 72,
    recordedAt: '2026-07-10T12:10:00Z',
  };

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.reading.deleteMany();
    await prisma.webhookEvent.deleteMany();
  });

  it('rejects requests without HMAC signature', async () => {
    const res = await request(app).post('/api/webhooks/readings').send(payload);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('MISSING_SIGNATURE');
  });

  it('rejects invalid HMAC signature', async () => {
    const { body } = signWebhookPayload(payload);

    const res = await request(app)
      .post('/api/webhooks/readings')
      .set('Content-Type', 'application/json')
      .set(WEBHOOK_SIGNATURE_HEADER, 'invalid')
      .send(body);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_SIGNATURE');
  });

  it('ingests a valid signed reading', async () => {
    const { body, signature } = signWebhookPayload(payload);

    const res = await request(app)
      .post('/api/webhooks/readings')
      .set('Content-Type', 'application/json')
      .set(WEBHOOK_SIGNATURE_HEADER, signature)
      .send(body);

    expect(res.status).toBe(201);
    expect(res.body.duplicate).toBe(false);
  });

  it('returns 200 for duplicate events', async () => {
    const { body, signature } = signWebhookPayload(payload);

    await request(app)
      .post('/api/webhooks/readings')
      .set('Content-Type', 'application/json')
      .set(WEBHOOK_SIGNATURE_HEADER, signature)
      .send(body);

    const res = await request(app)
      .post('/api/webhooks/readings')
      .set('Content-Type', 'application/json')
      .set(WEBHOOK_SIGNATURE_HEADER, signature)
      .send(body);

    expect(res.status).toBe(200);
    expect(res.body.duplicate).toBe(true);
  });
});

describe('Auth & RBAC', () => {
  let patientToken: string;
  let clinicianToken: string;

  beforeAll(async () => {
    const patientLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'password123' });

    const clinicianLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'clinician@example.com', password: 'password123' });

    patientToken = patientLogin.body.token;
    clinicianToken = clinicianLogin.body.token;
  });

  it('issues JWT on valid login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('PATIENT');
    expect(res.body.user.patientId).toBe('patient-001');
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'wrong' });

    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated access to readings', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  it('allows patient to read own readings', async () => {
    const res = await request(app)
      .get('/api/readings')
      .set(authHeader(patientToken));

    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('forbids patient from clinician-only patient endpoint', async () => {
    const res = await request(app)
      .get('/api/patients/patient-001/readings')
      .set(authHeader(patientToken));

    expect(res.status).toBe(403);
  });

  it('allows clinician to read patient readings', async () => {
    const res = await request(app)
      .get('/api/patients/patient-001/readings')
      .set(authHeader(clinicianToken));

    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('returns stats for authenticated patient', async () => {
    const res = await request(app)
      .get('/api/readings/stats')
      .set(authHeader(patientToken));

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('readingCount');
    expect(res.body).toHaveProperty('latestHeartRate');
    expect(res.body).toHaveProperty('todaysSteps');
    expect(res.body).toHaveProperty('latestSpo2');
  });
});
