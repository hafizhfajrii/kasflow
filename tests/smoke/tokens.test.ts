import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Design Tokens', () => {
  it('defines required light and dark color tokens in globals.css', () => {
    const css = fs.readFileSync(path.resolve('src/app/globals.css'), 'utf-8');
    expect(css).toContain('#0F766E');
    expect(css).toContain('#2DD4BF');
    expect(css).toContain('#16A34A');
    expect(css).toContain('#E11D48');
    expect(css).toContain('--color-primary');
  });
});
