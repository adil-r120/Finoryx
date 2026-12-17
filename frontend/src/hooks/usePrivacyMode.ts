import { useCallback, useState } from 'react';

const PRIVACY_KEY = 'midascore-privacy';

export function usePrivacyMode() {
  const [hidden, setHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRIVACY_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const togglePrivacy = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PRIVACY_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return { hidden, togglePrivacy };
}
