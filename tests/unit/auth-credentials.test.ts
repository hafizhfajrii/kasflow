import { describe, it, expect } from 'vitest';
import { normalizeUsername, toInternalEmail, validateAuthInput } from '@/lib/auth/credentials';
import { checkLoginRateLimit, recordLoginFailure, clearLoginFailures } from '@/lib/auth/rate-limit';

describe('Auth credentials', () => {
  it('normalizes valid username and maps to internal email', () => {
    expect(normalizeUsername('  Budi_Malang ')).toBe('budi_malang');
    expect(toInternalEmail('Budi_Malang')).toBe('budi_malang@kasflow.internal');
  });

  it('rejects username with @, spaces inside, or < 3 chars', () => {
    expect(validateAuthInput('budi@gmail.com', 'password123').ok).toBe(false);
    expect(validateAuthInput('bu di', 'password123').ok).toBe(false);
    expect(validateAuthInput('ab', 'password123').ok).toBe(false);
  });

  it('rejects password shorter than 8 chars', () => {
    expect(validateAuthInput('budi', '1234567').ok).toBe(false);
    expect(validateAuthInput('budi', '12345678').ok).toBe(true);
  });
});

describe('Login rate limiter', () => {
  it('blocks after 5 consecutive failures and clears on success', () => {
    const key = 'test-user-ip';
    clearLoginFailures(key);
    for (let i = 0; i < 5; i++) {
      expect(checkLoginRateLimit(key).allowed).toBe(true);
      recordLoginFailure(key);
    }
    expect(checkLoginRateLimit(key).allowed).toBe(false);
    clearLoginFailures(key);
    expect(checkLoginRateLimit(key).allowed).toBe(true);
  });
});
