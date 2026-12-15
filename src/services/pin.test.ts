import { describe, expect, it } from 'vitest';
import { hashPin, isValidPin, newSalt, verifyPin } from './pin';

describe('PIN hashing', () => {
  it('never stores the PIN and verifies only the right one', async () => {
    const salt = newSalt();
    const hash = await hashPin('2468', salt);
    expect(hash).not.toContain('2468');
    expect(hash).toHaveLength(64);
    expect(await verifyPin('2468', salt, hash)).toBe(true);
    expect(await verifyPin('2469', salt, hash)).toBe(false);
  });
  it('salts each hash', async () => {
    expect(await hashPin('1234', newSalt())).not.toBe(await hashPin('1234', newSalt()));
  });
  it('accepts exactly four digits', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });
});
