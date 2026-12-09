import { useEffect, useRef, useState } from 'react';

export function useDebouncedAutoSave({
  enabled,
  watchKey,
  onSave,
  delayMs = 1600,
}) {
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const lastSavedKeyRef = useRef(watchKey);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      lastSavedKeyRef.current = watchKey;
      return;
    }
    if (!enabled) return;
    if (watchKey === lastSavedKeyRef.current) return;

    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        const ok = await onSave();
        if (ok !== false) {
          lastSavedKeyRef.current = watchKey;
          setSaveState('saved');
        } else {
          setSaveState('idle');
        }
      } catch {
        setSaveState('error');
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [enabled, watchKey, delayMs]);

  const markSynced = (key) => {
    lastSavedKeyRef.current = key ?? watchKey;
    setSaveState('saved');
  };

  return { saveState, setSaveState, markSynced };
}
