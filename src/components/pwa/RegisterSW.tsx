'use client';

import { useEffect } from 'react';

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

declare global {
  interface Window {
    __kasflowInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function RegisterSW() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in unsupported environments
      });
    }

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      window.__kasflowInstallPrompt = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event('kasflow:install-ready'));
    }

    function handleAppInstalled() {
      window.__kasflowInstallPrompt = null;
      window.dispatchEvent(new Event('kasflow:app-installed'));
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  return null;
}
