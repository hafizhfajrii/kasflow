import { z } from 'zod';

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export const usernameSchema = z
  .string()
  .transform((val) => normalizeUsername(val))
  .refine((val) => val.length >= 3, {
    message: 'Nama minimal 3 karakter.',
  })
  .refine((val) => val.length <= 30, {
    message: 'Nama maksimal 30 karakter.',
  })
  .refine((val) => /^[a-z0-9_]+$/.test(val), {
    message: 'Nama hanya boleh berisi huruf kecil, angka, dan garis bawah (_), tanpa spasi atau @.',
  });

export const passwordSchema = z
  .string()
  .min(8, { message: 'Password minimal 8 karakter.' });

export function toInternalEmail(nama: string): string {
  return `${normalizeUsername(nama)}@kasflow.internal`;
}

export type AuthValidationResult =
  | { ok: true; nama: string; email: string; password: string }
  | { ok: false; error: string };

export function validateAuthInput(rawNama: string, password: string): AuthValidationResult {
  const parsedNama = usernameSchema.safeParse(rawNama);
  if (!parsedNama.success) {
    return {
      ok: false,
      error: parsedNama.error.issues[0]?.message ?? 'Nama tidak valid.',
    };
  }

  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) {
    return {
      ok: false,
      error: parsedPassword.error.issues[0]?.message ?? 'Password tidak valid.',
    };
  }

  return {
    ok: true,
    nama: parsedNama.data,
    email: toInternalEmail(parsedNama.data),
    password: parsedPassword.data,
  };
}
