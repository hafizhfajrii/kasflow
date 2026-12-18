'use client';

import { useAppUser } from '@/components/layout/AppShell';
import { SettingsClient } from '@/components/settings/SettingsClient';

export default function PengaturanPage() {
  const { userName, isPreview } = useAppUser();
  return <SettingsClient userName={userName} initialSessions={[]} isPreview={isPreview} />;
}
