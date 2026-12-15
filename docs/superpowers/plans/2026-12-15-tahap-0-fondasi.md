# KasFlow Tahap 0 — Fondasi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun fondasi proyek KasFlow (Next.js App Router + TypeScript + Tailwind + Supabase + PWA) yang mendukung daftar/masuk tanpa email (`nama` + `password`), sesi multi-perangkat, pengalih ruang `Harian` / `Bisnis`, tema terang/gelap, dan test runner Vitest.

**Architecture:** Menggunakan Next.js App Router dengan Server Components untuk muat awal cepat dan Server Actions untuk mutasi autentikasi/sesi. Input `nama` dipetakan secara internal di server ke `nama@kasflow.internal` untuk Supabase Auth agar seluruh data tetap terikat ke `auth.users.id` dan siap untuk RLS pada tahap berikutnya.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Supabase (`@supabase/ssr`, `@supabase/supabase-js`), Zod, Vitest, Testing Library, Lucide React.

**Spec:** [2026-12-15-kasflow-design.md](file:///d:/Antigravity/kasflow/docs/superpowers/specs/2026-12-15-kasflow-design.md)

*(Catatan cakupan: Sesuai aturan PRD "kerjakan satu tahap per sesi, selesaikan syaratnya, baru lanjut", rencana ini mencakup **Tahap 0 — Fondasi**. Rencana untuk Tahap 1–6 akan dibuat per tahap setelah syarat selesai Tahap 0 terpenuhi.)*

## Global Constraints

- Bahasa UI dan pesan error seluruhnya menggunakan Bahasa Indonesia.
- Tidak ada input email di UI; daftar & masuk hanya memakai `nama` (unik) dan `password` (minimal 8 karakter).
- Kunci `SUPABASE_SERVICE_ROLE_KEY` tidak boleh pernah masuk bundle browser (`NEXT_PUBLIC_*`) atau repositori.
- Setiap migrasi database disimpan sebagai file SQL berversi di `supabase/migrations/`.
- Target sentuh minimal `44px`, font `Plus Jakarta Sans` dengan `tabular-nums`, dan warna mengikuti design token CSS terpusat (`#0F766E` / `#2DD4BF` sebagai warna utama).
- Tanpa mode offline untuk data; saat offline tampilkan halaman "Tidak ada koneksi".

## Review Focus

- **Username tidak valid atau mengandung spasi/`@` (contoh `" Budi@mail.com "`):** Harus ditolak dengan pesan Bahasa Indonesia yang jelas di validasi input, tidak boleh menghasilkan email internal cacat. *(Diuji di Task 3)*
- **Brute-force login:** Percobaan login gagal berulang (>5 kali dalam 15 menit) harus diblokir oleh rate-limiter tanpa membocorkan apakah username terdaftar atau tidak. *(Diuji di Task 3 & 4)*
- **Kebocoran `service_role`:** Memanggil atau mengimpor helper admin di environment browser (`typeof window !== 'undefined'`) harus melempar error eksplisit. *(Diuji di Task 2)*
- **Ganti password & cabut sesi lain:** Verifikasi password lama wajib gagal jika salah, dan aksi "keluarkan dari semua perangkat lain" tidak boleh memutus sesi perangkat yang sedang dipakai. *(Diuji di Task 4)*
- **Kondisi offline PWA:** Service worker tidak boleh meng-cache mutasi data dan harus menampilkan fallback `/offline` saat jaringan terputus. *(Diuji di Task 7)*

---

### Task 1: Project Scaffolding, Design Tokens & Vitest Setup

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
- Test: `tests/smoke/tokens.test.ts`

**Interfaces:**
- Produces: Next.js + Tailwind + Vitest project skeleton; CSS variables `--color-primary`, `--color-bg`, `--color-card`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-income`, `--color-expense`, `--color-warning` in `src/app/globals.css`.

- [ ] **Step 1: Initialize Next.js project & install dependencies**

Run in `d:\Antigravity\kasflow`:
```powershell
npx -y create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack
npm install @supabase/supabase-js @supabase/ssr zod lucide-react
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```
Expected: `package.json` created with Next.js, Supabase, Zod, Lucide, and Vitest dependencies.

- [ ] **Step 2: Configure Vitest (`vitest.config.ts`) and `.env.example`**

Create `vitest.config.ts` with `jsdom` environment and `@/*` path alias resolving to `./src/*`, and add `"test": "vitest run"` to `package.json` scripts.
Create `.env.example`:
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

- [ ] **Step 3: Write the failing smoke test for design tokens**

Create `tests/smoke/tokens.test.ts`:
```ts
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
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- tests/smoke/tokens.test.ts`
Expected: FAIL because `globals.css` does not yet contain the custom tokens.

- [ ] **Step 5: Implement design tokens in `src/app/globals.css` and font setup in `src/app/layout.tsx`**

Update `src/app/globals.css` with `:root` (light) and `.dark` (dark) CSS variables matching Spec 4.8 (`#0F766E`/`#2DD4BF`, `#F8FAFC`/`#0B1220`, `#FFFFFF`/`#111827`, `#0F172A`/`#E5E7EB`, `#64748B`/`#94A3B8`, `#E2E8F0`/`#1F2937`, `#16A34A`/`#4ADE80`, `#E11D48`/`#FB7185`, `#D97706`/`#FBBF24`) plus utility `.tabular-nums`.
Update `src/app/layout.tsx` to load `Plus_Jakarta_Sans` from `next/font/google`, set `lang="id"`, and link `manifest.json`.

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- tests/smoke/tokens.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```powershell
git add .
git commit -m "chore: scaffold Next.js, Tailwind design tokens, and Vitest"
```

---

### Task 2: Database Migration (`profiles` & `user_sessions`) & Supabase Clients

**Files:**
- Create: `supabase/migrations/0001_tahap0_profiles_sessions.sql`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/admin.ts`
- Test: `tests/unit/supabase-guards.test.ts`

**Interfaces:**
- Produces:
  - `createBrowserSupabaseClient()` in `src/lib/supabase/client.ts`
  - `createServerSupabaseClient()` in `src/lib/supabase/server.ts`
  - `createAdminSupabaseClient()` in `src/lib/supabase/admin.ts`

- [ ] **Step 1: Write the failing test for admin client browser guard**

Create `tests/unit/supabase-guards.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/supabase-guards.test.ts`
Expected: FAIL with module not found `@/lib/supabase/admin`.

- [ ] **Step 3: Create `supabase/migrations/0001_tahap0_profiles_sessions.sql`**

Include:
- `profiles` table: `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `nama text NOT NULL UNIQUE`, `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`.
- `user_sessions` table: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `device_label text NOT NULL`, `last_active_at timestamptz NOT NULL DEFAULT now()`, `revoked_at timestamptz`, `created_at timestamptz NOT NULL DEFAULT now()`.
- Enable RLS on both tables:
  - `profiles`: `SELECT` and `UPDATE` only where `id = auth.uid()`.
  - `user_sessions`: `SELECT`, `INSERT`, `UPDATE` only where `user_id = auth.uid()`.

- [ ] **Step 4: Implement Supabase clients (`client.ts`, `server.ts`, `admin.ts`)**

- `client.ts`: `createBrowserClient` using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `server.ts`: `createServerClient` using `cookies()` from `next/headers`.
- `admin.ts`: checks `typeof window !== 'undefined'` (throws `"createAdminSupabaseClient hanya boleh dipanggil di server"`) and validates `SUPABASE_SERVICE_ROLE_KEY` before returning `createClient(..., { auth: { persistSession: false } })`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- tests/unit/supabase-guards.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```powershell
git add supabase/migrations/0001_tahap0_profiles_sessions.sql src/lib/supabase/ tests/unit/supabase-guards.test.ts
git commit -m "feat: add profiles/sessions migration and guarded Supabase clients"
```

---

### Task 3: Auth Validation, Internal Email Mapping & Rate Limiter

**Files:**
- Create: `src/lib/auth/credentials.ts`
- Create: `src/lib/auth/rate-limit.ts`
- Test: `tests/unit/auth-credentials.test.ts`

**Interfaces:**
- Produces:
  - `normalizeUsername(raw: string): string`
  - `usernameSchema` & `passwordSchema` (Zod)
  - `toInternalEmail(nama: string): string`
  - `checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number }`
  - `recordLoginFailure(key: string): void`
  - `clearLoginFailures(key: string): void`

- [ ] **Step 1: Write the failing tests for username/password validation, email mapping, and rate limiter**

Create `tests/unit/auth-credentials.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/auth-credentials.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/lib/auth/credentials.ts` and `src/lib/auth/rate-limit.ts`**

- `credentials.ts`: `normalizeUsername` trims & lowercases; `usernameSchema` allows `^[a-z0-9_]{3,30}$` with Indonesian error messages; `passwordSchema` requires min 8 chars; `validateAuthInput(nama, password)` returns `{ ok: true, nama, email }` or `{ ok: false, error }`.
- `rate-limit.ts`: sliding window (15 minutes, max 5 attempts) stored in module `Map<string, number[]>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/auth-credentials.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add src/lib/auth/ tests/unit/auth-credentials.test.ts
git commit -m "feat: add username-based auth validation and login rate limiter"
```

---

### Task 4: Auth & Session Server Actions

**Files:**
- Create: `src/app/(auth)/actions.ts`
- Test: `tests/unit/auth-actions.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `createAdminSupabaseClient`, `validateAuthInput`, `checkLoginRateLimit`, `recordLoginFailure`, `clearLoginFailures`
- Produces:
  - `signUpWithUsername(input: { nama: string; password: string; deviceLabel?: string }): Promise<ActionResult>`
  - `signInWithUsername(input: { nama: string; password: string; deviceLabel?: string }): Promise<ActionResult>`
  - `signOutCurrent(): Promise<ActionResult>`
  - `changePassword(input: { currentPassword: string; newPassword: string; signOutOthers: boolean }): Promise<ActionResult>`
  - `listActiveSessions(): Promise<SessionInfo[]>`
  - `revokeSession(sessionId: string): Promise<ActionResult>`
  - `deleteOwnAccount(currentPassword: string): Promise<ActionResult>`

- [ ] **Step 1: Write the failing tests for auth server actions**

Create `tests/unit/auth-actions.test.ts` mocking `@/lib/supabase/server` and `@/lib/supabase/admin` to test:
1. `signUpWithUsername` returns Indonesian error `"Nama sudah dipakai, coba nama lain"` when `profiles.nama` already exists.
2. `signInWithUsername` rejects with generic `"Nama atau password salah"` on wrong password and triggers rate limit after 5 failures.
3. `changePassword` verifies `currentPassword` first, rejects if wrong, updates password when valid, and calls `auth.signOut({ scope: 'others' })` only when `signOutOthers === true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/auth-actions.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/app/(auth)/actions.ts`**

Implement all exported server actions with `'use server'`:
- `signUpWithUsername`: checks uniqueness in `profiles`, creates user via `admin.auth.admin.createUser({ email, password, email_confirm: true })`, inserts `profiles`, signs in via `serverClient.auth.signInWithPassword`, records `user_sessions`.
- `signInWithUsername`: checks `checkLoginRateLimit`, calls `signInWithPassword`, records failure or clears & inserts `user_sessions`.
- `changePassword`: re-authenticates with `currentPassword`, calls `updateUser({ password: newPassword })`, optionally calls `signOut({ scope: 'others' })` and marks other `user_sessions` revoked.
- `deleteOwnAccount`: verifies `currentPassword`, deletes auth user via `admin.auth.admin.deleteUser(user.id)` (cascading `profiles` & `user_sessions`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/auth-actions.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add src/app/(auth)/actions.ts tests/unit/auth-actions.test.ts
git commit -m "feat: implement username auth and session management server actions"
```

---

### Task 5: Auth UI Pages (`/daftar` & `/masuk`)

**Files:**
- Create: `src/app/(auth)/daftar/page.tsx`
- Create: `src/app/(auth)/masuk/page.tsx`
- Create: `src/components/auth/AuthForm.tsx`
- Test: `tests/ui/auth-pages.test.tsx`

**Interfaces:**
- Consumes: `signUpWithUsername`, `signInWithUsername`
- Produces: Mobile-first `/daftar` and `/masuk` routes with `AuthForm` component.

- [ ] **Step 1: Write the failing UI test for `/daftar` and `/masuk`**

Create `tests/ui/auth-pages.test.tsx`:
```tsx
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
    expect(screen.getByText(/tanpa email/i)).toBeInTheDocument();
  });

  it('renders /masuk without email input', () => {
    render(<MasukPage />);
    expect(screen.queryByRole('textbox', { name: /email/i })).toBeNull();
    expect(screen.getByLabelText(/nama/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/ui/auth-pages.test.tsx`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `AuthForm.tsx`, `/daftar/page.tsx`, and `/masuk/page.tsx`**

- Use `min-h-[44px]` on inputs and primary `#0F766E` submit buttons.
- On `mode="register"`, display warning box (`#D97706` / `#FBBF24` accent): *"Tanpa email, password yang lupa tidak bisa dipulihkan sendiri. Password staf dapat di-reset oleh Owner."*
- On `mode="login"`, link to `/daftar` and vice versa.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/ui/auth-pages.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add src/components/auth/ src/app/(auth)/ tests/ui/auth-pages.test.tsx
git commit -m "feat: add /daftar and /masuk pages without email input"
```

---

### Task 6: Responsive App Shell, Pengalih Ruang (`Harian`/`Bisnis`), & Pengaturan

**Files:**
- Create: `src/components/layout/AppShell.tsx`
- Create: `src/components/layout/ThemeToggle.tsx`
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/harian/page.tsx`
- Create: `src/app/(app)/bisnis/page.tsx`
- Create: `src/app/(app)/pengaturan/page.tsx`
- Test: `tests/ui/app-shell.test.tsx`

**Interfaces:**
- Consumes: `changePassword`, `listActiveSessions`, `revokeSession`, `signOutCurrent`, `deleteOwnAccount`
- Produces: `AppShell({ activeSpace, children })` with top space switcher (`Harian` | `Bisnis`), bottom nav (mobile) / sidebar (desktop), persistent `+ Catat` CTA, and `/pengaturan` page.

- [ ] **Step 1: Write the failing UI test for `AppShell`**

Create `tests/ui/app-shell.test.tsx`:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppShell } from '@/components/layout/AppShell';

vi.mock('next/navigation', () => ({ usePathname: () => '/harian', useRouter: () => ({ push: vi.fn() }) }));

describe('AppShell', () => {
  it('renders space switcher for Harian and Bisnis and + Catat button', () => {
    render(<AppShell activeSpace="harian" userName="budi"><div>Konten</div></AppShell>);
    expect(screen.getByRole('link', { name: /harian/i })).toHaveAttribute('href', '/harian');
    expect(screen.getByRole('link', { name: /bisnis/i })).toHaveAttribute('href', '/bisnis');
    expect(screen.getByRole('button', { name: /\+ catat/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/ui/app-shell.test.tsx`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `AppShell.tsx`, `ThemeToggle.tsx`, `(app)/layout.tsx`, and placeholder space & settings pages**

- `AppShell`: sticky top bar showing active space pill (`Harian` / `Bisnis`) + username + theme toggle; desktop left sidebar (`hidden md:flex`) + mobile bottom bar (`md:hidden`) with `min-h-[44px]` touch targets; prominent `+ Catat` button (`#0F766E` / `#2DD4BF`).
- `(app)/layout.tsx`: server-side auth check (`serverClient.auth.getUser()`), redirects unauthenticated users to `/masuk`.
- `/pengaturan/page.tsx`: Theme selector (Sistem/Terang/Gelap), Ganti Password form (with "keluarkan dari semua perangkat lain" checkbox), Active Devices list with "Akhiri Sesi" button, and Hapus Akun section.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/ui/app-shell.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add src/components/layout/ src/app/(app)/ tests/ui/app-shell.test.tsx
git commit -m "feat: add responsive AppShell, space switcher, and Pengaturan page"
```

---

### Task 7: PWA Manifest, Minimal Service Worker & Offline Page

**Files:**
- Create: `public/manifest.json`
- Create: `public/sw.js`
- Create: `public/icons/icon-192.png`, `public/icons/icon-512.png`
- Create: `src/components/pwa/RegisterSW.tsx`
- Create: `src/app/offline/page.tsx`
- Modify: `src/app/layout.tsx`
- Test: `tests/unit/pwa-manifest.test.ts`

**Interfaces:**
- Produces: Valid PWA manifest, `/offline` page, and minimal service worker that falls back to `/offline` on navigation network error without caching API/mutation data.

- [ ] **Step 1: Write the failing test for PWA manifest & offline page**

Create `tests/unit/pwa-manifest.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/pwa-manifest.test.ts`
Expected: FAIL with missing `manifest.json` and `@/app/offline/page`.

- [ ] **Step 3: Create `manifest.json`, icons, `sw.js`, `RegisterSW.tsx`, and `/offline/page.tsx`**

- `public/manifest.json`: `name: "KasFlow"`, `short_name: "KasFlow"`, `start_url: "/harian"`, `display: "standalone"`, `theme_color: "#0F766E"`, `background_color: "#F8FAFC"`, 192x192 & 512x512 icons.
- `public/sw.js`: caches only `/offline` on `install`; on `fetch` for `request.mode === 'navigate'`, tries `fetch(event.request)` and falls back to `caches.match('/offline')` on error.
- `src/app/offline/page.tsx`: clean message *"Tidak ada koneksi internet. Periksa jaringan Anda lalu coba lagi."* + reload button.
- Wire `<RegisterSW />` in `src/app/layout.tsx`.

- [ ] **Step 4: Run full test suite & build verification**

Run:
```powershell
npm test
npm run build
```
Expected: All tests PASS and `next build` exits with code 0.

- [ ] **Step 5: Commit**

```powershell
git add public/ src/components/pwa/ src/app/offline/ src/app/layout.tsx tests/unit/pwa-manifest.test.ts
git commit -m "feat: add PWA manifest, minimal service worker, and offline fallback"
```
