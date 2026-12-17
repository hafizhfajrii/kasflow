import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

describe('createAdminSupabaseClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('throws if called in browser context', () => {
    vi.stubGlobal('window', {});
    expect(() => createAdminSupabaseClient()).toThrow(/server/i);
  });

  it('throws if SUPABASE_SERVICE_ROLE_KEY is missing', () => {
    vi.stubGlobal('window', undefined);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    expect(() => createAdminSupabaseClient()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });
});
