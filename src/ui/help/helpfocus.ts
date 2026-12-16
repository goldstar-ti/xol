// Rich help opened from the keyboard takes focus into its window, so Tab reaches Pin, Show me and the reading bar.
import { useEffect } from 'react';

export const intent = { focus: false };

// Runs again when the entry arrives, because the window is drawn afresh then; the want is spent once the entry has settled.
export function useTakeFocus(found: unknown) {
  useEffect(() => {
    if (!intent.focus) return;
    const raf = requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.xo-help-pop .xo-help-win')?.focus();
      if (found) intent.focus = false;
    });
    return () => cancelAnimationFrame(raf);
  }, [found]);
}
