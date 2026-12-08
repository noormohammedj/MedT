import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Role } from '@medt/shared';

/**
 * Minimal signed bearer tokens for the pilot. This is NOT a production
 * identity system: replace with an OIDC provider (with MFA for brokers and
 * staff) before real users. Tokens carry only an opaque user id and role.
 */
export interface Principal {
  sub: string;
  role: Role;
  /** Set for hospital staff: the only hospital whose inquiries they may see. */
  hospitalId?: string;
  exp: number;
}

const b64 = (s: string) => Buffer.from(s).toString('base64url');

export function signToken(principal: Omit<Principal, 'exp'>, secret: string, ttlMinutes: number, now = Date.now()): string {
  const payload = b64(JSON.stringify({ ...principal, exp: Math.floor(now / 1000) + ttlMinutes * 60 }));
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string, secret: string, now = Date.now()): Principal | null {
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra !== undefined) return null;
  const expected = createHmac('sha256', secret).update(payload).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Principal;
    if (typeof parsed.exp !== 'number' || parsed.exp * 1000 <= now) return null;
    if (!['patient', 'broker', 'coordinator', 'hospital_staff', 'admin'].includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Fictional personas available only when DEMO_AUTH_ENABLED=true. */
export const DEMO_PERSONAS = {
  patient: { sub: 'usr_demo_patient', role: 'patient' },
  broker_a: { sub: 'usr_demo_broker_a', role: 'broker' },
  broker_b: { sub: 'usr_demo_broker_b', role: 'broker' },
  coordinator: { sub: 'usr_demo_coordinator', role: 'coordinator' },
  hospital_staff_h1: { sub: 'usr_demo_staff_h1', role: 'hospital_staff', hospitalId: 'demo-h1' },
  admin: { sub: 'usr_demo_admin', role: 'admin' },
} as const satisfies Record<string, Omit<Principal, 'exp'>>;

export type DemoPersona = keyof typeof DEMO_PERSONAS;

/**
 * Pilot email sign-in: derives a stable opaque patient id from the email so
 * different emails get separate accounts. No code is sent and nothing proves
 * the person owns the email. Replace with OIDC or email OTP before real users.
 */
export function demoPatientFromEmail(email: string, secret: string): Omit<Principal, 'exp'> {
  const digest = createHash('sha256').update(`${secret}:${email}`).digest('hex').slice(0, 20);
  return { sub: `usr_p_${digest}`, role: 'patient' };
}
