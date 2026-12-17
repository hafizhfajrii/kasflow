import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockGetUser = vi.fn();
const mockUpdateUser = vi.fn();
const mockServerFrom = vi.fn();

const mockAdminCreateUser = vi.fn();
const mockAdminDeleteUser = vi.fn();
const mockAdminFrom = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  isSupabaseConfigured: () => true,
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
      getUser: mockGetUser,
      updateUser: mockUpdateUser,
    },
    from: mockServerFrom,
  })),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabaseClient: vi.fn(() => ({
    auth: {
      admin: {
        createUser: mockAdminCreateUser,
        deleteUser: mockAdminDeleteUser,
      },
    },
    from: mockAdminFrom,
  })),
}));

import {
  signUpWithUsername,
  signInWithUsername,
  changePassword,
} from '@/app/(auth)/actions';
import { clearLoginFailures } from '@/lib/auth/rate-limit';

describe('Auth Server Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearLoginFailures('login:budi_test');
  });

  it('rejects duplicate username on signUpWithUsername', async () => {
    mockAdminFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: 'existing-id' }, error: null }),
        }),
      }),
    });

    const res = await signUpWithUsername({ nama: 'budi_test', password: 'password123' });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/sudah dipakai/i);
    expect(mockAdminCreateUser).not.toHaveBeenCalled();
  });

  it('returns generic error and triggers rate limit after 5 failed logins', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    for (let i = 0; i < 5; i++) {
      const res = await signInWithUsername({ nama: 'budi_test', password: 'wrongpassword' });
      expect(res.ok).toBe(false);
      expect(res.error).toBe('Nama atau password salah.');
    }

    const blocked = await signInWithUsername({ nama: 'budi_test', password: 'wrongpassword' });
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/terlalu banyak percobaan/i);
    expect(mockSignInWithPassword).toHaveBeenCalledTimes(5);
  });

  it('verifies old password and signs out other devices when requested in changePassword', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'budi_test@kasflow.internal' } },
      error: null,
    });
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    const wrongOld = await changePassword({
      currentPassword: 'wrongoldpassword',
      newPassword: 'newpassword123',
      signOutOthers: true,
    });
    expect(wrongOld.ok).toBe(false);
    expect(wrongOld.error).toMatch(/password lama salah/i);
    expect(mockUpdateUser).not.toHaveBeenCalled();

    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: { id: 'u1' }, session: {} },
      error: null,
    });
    mockUpdateUser.mockResolvedValueOnce({ data: { user: { id: 'u1' } }, error: null });
    mockSignOut.mockResolvedValueOnce({ error: null });

    const okRes = await changePassword({
      currentPassword: 'oldpassword123',
      newPassword: 'newpassword123',
      signOutOthers: true,
    });
    expect(okRes.ok).toBe(true);
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'newpassword123' });
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'others' });
  });
});
