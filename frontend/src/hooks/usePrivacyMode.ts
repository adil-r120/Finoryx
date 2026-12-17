import { useCallback, useEffect, useState } from 'react';

const PRIVACY_KEY = 'midascore-privacy';
const PRIVACY_EVENT = 'midascore-privacy-change';

export function usePrivacyMode() {
  const [hidden, setHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRIVACY_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onSync = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail;
      if (typeof next === 'boolean') {
        setHidden(next);
      }
    };
    window.addEventListener(PRIVACY_EVENT, onSync);
    return () => window.removeEventListener(PRIVACY_EVENT, onSync);
  }, []);

  const togglePrivacy = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PRIVACY_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new CustomEvent(PRIVACY_EVENT, { detail: next }));
      return next;
    });
  }, []);

  return { hidden, togglePrivacy };
}
