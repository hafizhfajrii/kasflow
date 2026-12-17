const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const failureStore = new Map<string, number[]>();

function pruneOldFailures(timestamps: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return timestamps.filter((ts) => ts > cutoff);
}

export function checkLoginRateLimit(
  key: string,
  now: number = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const recent = pruneOldFailures(failureStore.get(key) ?? [], now);
  if (recent.length === 0) {
    failureStore.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  failureStore.set(key, recent);
  if (recent.length >= MAX_FAILURES) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string, now: number = Date.now()): void {
  const recent = pruneOldFailures(failureStore.get(key) ?? [], now);
  recent.push(now);
  failureStore.set(key, recent);
}

export function clearLoginFailures(key: string): void {
  failureStore.delete(key);
}
