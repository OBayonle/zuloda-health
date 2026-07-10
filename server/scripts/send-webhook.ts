/**
 * Manual webhook test script.
 *
 * Usage:
 *   npm run webhook:send
 *   npm run webhook:send -- --type heart_rate --value 82
 *   npm run webhook:send -- --type steps --value 4200
 *   npm run webhook:send -- --type spo2 --value 98
 *   npm run webhook:send -- --url http://localhost:3001/api/webhooks/readings
 *   npm run webhook:send -- --repeat 2   # send twice to test deduplication
 */
import 'dotenv/config';
import crypto from 'crypto';

const WEBHOOK_SIGNATURE_HEADER = 'x-webhook-signature';

interface CliOptions {
  url: string;
  deviceId: string;
  patientId: string;
  type: string;
  value: number;
  recordedAt: string;
  repeat: number;
  prefixSignature: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    url: process.env.WEBHOOK_URL ?? 'http://localhost:3001/api/webhooks/readings',
    deviceId: 'watch-001',
    patientId: 'patient-001',
    type: 'heart_rate',
    value: 78,
    recordedAt: new Date().toISOString(),
    repeat: 1,
    prefixSignature: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];

    switch (arg) {
      case '--url':
        options.url = next;
        i++;
        break;
      case '--device-id':
        options.deviceId = next;
        i++;
        break;
      case '--patient-id':
        options.patientId = next;
        i++;
        break;
      case '--type':
        options.type = next;
        i++;
        break;
      case '--value':
        options.value = Number(next);
        i++;
        break;
      case '--recorded-at':
        options.recordedAt = next;
        i++;
        break;
      case '--repeat':
        options.repeat = Math.max(1, Number(next));
        i++;
        break;
      case '--prefix-signature':
        options.prefixSignature = true;
        break;
      case '--help':
      case '-h':
        printHelp();
        process.exit(0);
    }
  }

  return options;
}

function printHelp(): void {
  console.log(`
Send a signed webhook to the vitals ingestion API.

Options:
  --url <url>              Target URL (default: http://localhost:3001/api/webhooks/readings)
  --device-id <id>         Device ID (default: watch-001)
  --patient-id <id>        Patient ID (default: patient-001)
  --type <type>            heart_rate | steps | spo2 (default: heart_rate)
  --value <number>         Reading value (default: 78)
  --recorded-at <iso>      ISO timestamp (default: now)
  --repeat <n>             Send the same payload n times (default: 1)
  --prefix-signature       Send signature as sha256=<hex> instead of raw hex
  -h, --help               Show this help

Environment:
  WEBHOOK_HMAC_SECRET      Required — must match server config
  WEBHOOK_URL              Optional default URL override

Examples:
  npm run webhook:send
  npm run webhook:send -- --type steps --value 4200
  npm run webhook:send -- --repeat 2
`);
}

function signBody(body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

async function sendWebhook(
  options: CliOptions,
  secret: string,
  attempt: number,
): Promise<void> {
  const payload = {
    deviceId: options.deviceId,
    patientId: options.patientId,
    type: options.type,
    value: options.value,
    recordedAt: options.recordedAt,
  };

  const body = JSON.stringify(payload);
  const digest = signBody(body, secret);
  const signature = options.prefixSignature ? `sha256=${digest}` : digest;

  console.log(`\n── Request ${attempt} ──`);
  console.log('POST', options.url);
  console.log('Payload:', payload);
  console.log('Signature:', signature);

  const res = await fetch(options.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [WEBHOOK_SIGNATURE_HEADER]: signature,
    },
    body,
  });

  const text = await res.text();
  let parsed: unknown = text;

  try {
    parsed = JSON.parse(text);
  } catch {
    // keep raw text
  }

  console.log('Status:', res.status, res.statusText);
  console.log('Response:', parsed);
}

async function main(): Promise<void> {
  const secret = process.env.WEBHOOK_HMAC_SECRET;

  if (!secret) {
    console.error('Error: WEBHOOK_HMAC_SECRET is not set.');
    console.error('Set it in server/.env or export it before running this script.');
    process.exit(1);
  }

  const options = parseArgs(process.argv.slice(2));

  if (!['heart_rate', 'steps', 'spo2'].includes(options.type)) {
    console.error(`Error: invalid type "${options.type}". Use heart_rate, steps, or spo2.`);
    process.exit(1);
  }

  if (!Number.isFinite(options.value)) {
    console.error('Error: --value must be a number.');
    process.exit(1);
  }

  console.log('Webhook test script');
  console.log('HMAC secret loaded:', `${secret.slice(0, 4)}…`);

  for (let i = 1; i <= options.repeat; i++) {
    await sendWebhook(options, secret, i);
  }

  if (options.repeat > 1) {
    console.log('\nTip: the second request should return duplicate: true if the payload is identical.');
  }
}

main().catch((error) => {
  console.error('Webhook send failed:', error);
  process.exit(1);
});
