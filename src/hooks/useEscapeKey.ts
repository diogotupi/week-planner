import { useEffect, useRef } from 'react';

/** Fecha modais com Esc. */
export function useEscapeKey(onEscape: () => void) {
  const ref = useRef(onEscape);
  ref.current = onEscape;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') ref.current();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}
