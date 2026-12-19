export function formatDeviceLabel(rawUa?: string | null, city?: string | null): string {
  const trimmed = (rawUa ?? '').trim();
  const cleanCity = city
    ? (() => {
        try {
          return decodeURIComponent(city).trim();
        } catch {
          return city.trim();
        }
      })()
    : '';

  if (!trimmed) {
    return cleanCity ? `Perangkat Web · ${cleanCity}` : 'Perangkat Web';
  }

  // Already a formatted label (e.g. "Chrome · Windows · Malang")
  if (!trimmed.includes('Mozilla/') && !trimmed.includes('AppleWebKit')) {
    const normalized = trimmed.replace(/\bAndroid\s+\d+\s*\(([^)]+)\)/i, '$1');
    return cleanCity && !normalized.includes(cleanCity)
      ? `${normalized} · ${cleanCity}`
      : normalized;
  }

  let browser = 'Browser';
  if (/Edg\//i.test(trimmed)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(trimmed)) browser = 'Opera';
  else if (/Chrome\/|CriOS\//i.test(trimmed)) browser = 'Chrome';
  else if (/Firefox\/|FxiOS\//i.test(trimmed)) browser = 'Firefox';
  else if (/Safari\//i.test(trimmed)) browser = 'Safari';

  let os = 'Web';
  const iosMatch = trimmed.match(/OS (\d+)(?:_\d+)? like Mac OS X/i);
  if (/Windows/i.test(trimmed)) os = 'Windows';
  else if (/iPhone/i.test(trimmed)) os = iosMatch ? `iPhone (iOS ${iosMatch[1]})` : 'iPhone';
  else if (/iPad/i.test(trimmed)) os = iosMatch ? `iPad (iPadOS ${iosMatch[1]})` : 'iPad';
  else if (/Android/i.test(trimmed)) os = 'Android';
  else if (/Macintosh|Mac OS X/i.test(trimmed)) os = 'macOS';
  else if (/Linux/i.test(trimmed)) os = 'Linux';

  const base = `${browser} · ${os}`;
  return cleanCity ? `${base} · ${cleanCity}` : base;
}

type NavigatorUAData = {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{
    platform?: string;
    platformVersion?: string;
    model?: string;
  }>;
};

export async function detectClientDeviceLabel(): Promise<string> {
  if (typeof navigator === 'undefined') return 'Perangkat Web';
  const baseLabel = formatDeviceLabel(navigator.userAgent);
  const [rawBrowser, baseOs] = baseLabel.split(' · ');
  let browser = rawBrowser || 'Browser';
  let os = baseOs || 'Web';

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);

  if (isStandalone) {
    browser = `${browser} (App)`;
  }

  try {
    const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
    if (uaData?.getHighEntropyValues) {
      const info = await uaData.getHighEntropyValues(['platform', 'platformVersion', 'model']);
      const platform = info.platform ?? uaData.platform ?? '';
      const major = parseInt((info.platformVersion ?? '').split('.')[0] ?? '0', 10);
      const model = info.model?.trim();

      if (platform === 'Windows' && major > 0) {
        os = major >= 13 ? 'Windows 11' : 'Windows 10';
      } else if (platform === 'macOS' && major >= 11) {
        os = `macOS ${major}`;
      } else if (platform === 'Android') {
        os = model || (major >= 1 ? `Android ${major}` : 'Android');
      }
    }
  } catch {
    // Fallback to base OS label if browser restricts high-entropy hints
  }

  return `${browser} · ${os}`;
}
