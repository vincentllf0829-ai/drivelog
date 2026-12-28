import { useState, useEffect, useCallback } from 'react';

const DISMISS_STORAGE_KEY = 'myjalan_pwa_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch {
    // ignore matchMedia error
  }
  return Boolean(window.navigator?.standalone);
}

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isIosSafari: false, isInAppBrowser: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isInAppBrowser = /MicroMessenger|Line\/|FBAN|FBAV|Instagram|BytedanceWebview|TikTok/i.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  const isIosSafari = isIos && !isInAppBrowser && !isOtherIosBrowser && /Safari/i.test(ua);
  return { isIos, isIosSafari, isInAppBrowser };
}

function readIsDismissed() {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= 0) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(detectStandalone);
  const [isDismissed, setIsDismissed] = useState(readIsDismissed);
  const [platform] = useState(detectPlatform);

  useEffect(() => {
    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      try {
        window.localStorage.removeItem(DISMISS_STORAGE_KEY);
      } catch {
        // ignore storage error
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    let mql;
    const onDisplayModeChange = (ev) => {
      if (ev.matches) {
        setIsStandalone(true);
        setDeferredPrompt(null);
      }
    };
    try {
      mql = window.matchMedia('(display-mode: standalone)');
      mql.addEventListener?.('change', onDisplayModeChange);
    } catch {
      mql = null;
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      mql?.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice?.outcome === 'accepted') {
        setIsStandalone(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      setDeferredPrompt(null);
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const dismissBanner = useCallback(() => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage error
    }
  }, []);

  return {
    isStandalone,
    canNativePrompt: Boolean(deferredPrompt),
    isIos: platform.isIos,
    isIosSafari: platform.isIosSafari,
    isInAppBrowser: platform.isInAppBrowser,
    showBanner: !isStandalone && !isDismissed,
    promptInstall,
    dismissBanner,
  };
}
