import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppShell } from '@/components/layout/AppShell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/harian',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe('AppShell', () => {
  it('renders space switcher for Harian and Bisnis and + Catat button', () => {
    render(
      <AppShell activeSpace="harian" userName="budi">
        <div>Konten</div>
      </AppShell>
    );
    expect(screen.getByRole('link', { name: /harian/i })).toHaveAttribute('href', '/harian');
    expect(screen.getByRole('link', { name: /bisnis/i })).toHaveAttribute('href', '/bisnis');
    expect(screen.getAllByRole('button', { name: /catat/i }).length).toBeGreaterThanOrEqual(1);
  });
});
