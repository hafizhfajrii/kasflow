import { describe, it, expect } from 'vitest';
import nextConfig from '../../next.config';

describe('Security Headers', () => {
  it('defines essential HTTP security headers in next.config.ts', async () => {
    expect(typeof nextConfig.headers).toBe('function');
    const rules = await nextConfig.headers!();
    const headers = rules[0]?.headers ?? [];
    const keys = headers.map((h) => h.key);
    expect(keys).toContain('X-Content-Type-Options');
    expect(keys).toContain('X-Frame-Options');
    expect(keys).toContain('Referrer-Policy');
  });
});
