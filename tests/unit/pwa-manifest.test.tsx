import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import OfflinePage from '@/app/offline/page';

describe('PWA Setup', () => {
  it('has valid manifest.json with standalone display and KasFlow theme', () => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve('public/manifest.json'), 'utf-8'));
    expect(manifest.name).toBe('KasFlow');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#0F766E');
  });

  it('renders Indonesian offline fallback page', () => {
    render(<OfflinePage />);
    expect(screen.getByText(/tidak ada koneksi/i)).toBeInTheDocument();
  });
});
