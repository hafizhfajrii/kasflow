import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import DaftarPage from '@/app/(auth)/daftar/page';
import MasukPage from '@/app/(auth)/masuk/page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

describe('Auth Pages', () => {
  it('renders /daftar without email input and shows no-recovery warning', () => {
    render(<DaftarPage />);
    expect(screen.queryByRole('textbox', { name: /email/i })).toBeNull();
    expect(screen.getByLabelText(/nama/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByText(/lupa tidak bisa dipulihkan/i)).toBeInTheDocument();
  });

  it('renders /masuk without email input', () => {
    render(<MasukPage />);
    expect(screen.queryByRole('textbox', { name: /email/i })).toBeNull();
    expect(screen.getByLabelText(/nama/i)).toBeInTheDocument();
  });
});
