import { useCallback, useEffect, useRef, useState } from 'react';

const CHECK_THROTTLE_MS = 60 * 1000;

/* global __APP_CACHE_NAME__, __APP_VERSION__ */
const CURRENT_CACHE = typeof __APP_CACHE_NAME__ === 'string' ? __APP_CACHE_NAME__ : '';
const CURRENT_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';

function parseSwCacheName(source) {
  const m = String(source || '').match(/const\s+CACHE_NAME\s*=\s*['"]([^'"]+)['"]/);
  return m ? m[1] : '';
}

function parseVersionFromCache(cacheName) {
  const m = String(cacheName || '').match(/(v\d+)$/i);
  return m ? m[1].toLowerCase() : '';
}

export function useAppUpdate() {
  const [newVersion, setNewVersion] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const [updating, setUpdating] = useState(false);
  const lastCheckedRef = useRef(0);

  const checkForUpdate = useCallback(async (force = false) => {
    if (!import.meta.env.PROD) return;
    if (typeof window === 'undefined' || !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - lastCheckedRef.current < CHECK_THROTTLE_MS) return;
    lastCheckedRef.current = now;

    // 1. Trigger browser SW update check in background
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          reg.update().catch(() => {});
          if (reg.waiting) {
            setNewVersion((prev) => prev || 'new');
          }
        }
      } catch {
        // Ignore transient SW check errors
      }
    }

    // 2. Compare remote sw.js CACHE_NAME against baked-in __APP_CACHE_NAME__
    // Works reliably even when skipWaiting() silently activates the new SW before reload
    try {
      const res = await fetch(`./sw.js?_=${now}`, { cache: 'no-store' });
      if (!res.ok) return;
      const text = await res.text();
      const remoteCache = parseSwCacheName(text);
      if (remoteCache && CURRENT_CACHE && remoteCache !== CURRENT_CACHE) {
        const remoteVer = parseVersionFromCache(remoteCache) || remoteCache;
        setNewVersion(remoteVer);
      }
    } catch {
      // Ignore offline/network errors
    }
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD) return undefined;
    const initTimer = window.setTimeout(() => {
      checkForUpdate(true);
    }, 0);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let onControllerChange = null;
    if ('serviceWorker' in navigator) {
      onControllerChange = () => {
        checkForUpdate(true);
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }

    return () => {
      window.clearTimeout(initTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      if (onControllerChange && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, [checkForUpdate]);

  const applyUpdate = useCallback(async () => {
    setUpdating(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        } else if (reg) {
          await reg.update().catch(() => {});
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      }
    } catch {
      // Proceed straight to reload
    }
    window.setTimeout(() => {
      window.location.reload();
    }, 280);
  }, []);

  const dismissUpdate = useCallback(() => {
    setDismissed(true);
  }, []);

  return {
    hasUpdate: Boolean(newVersion) && !dismissed,
    currentVersion: CURRENT_VERSION,
    newVersion: newVersion === 'new' ? '' : newVersion,
    updating,
    applyUpdate,
    dismissUpdate,
  };
}
