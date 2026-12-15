/** PINs are never stored. We keep a PBKDF2-SHA-256 hash with a per-worker random salt. */
const ITERATIONS = 120_000;

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

export function newSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

export async function verifyPin(pin: string, salt: string, expectedHash: string): Promise<boolean> {
  const actual = await hashPin(pin, salt);
  // Constant-time compare: the length is fixed, so compare every character.
  let diff = actual.length ^ expectedHash.length;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ (expectedHash.charCodeAt(i) || 0);
  return diff === 0;
}

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);
