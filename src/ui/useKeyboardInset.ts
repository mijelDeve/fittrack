'use client';

import { useEffect, useState } from 'react';

/**
 * Alto visible y espacio que ocupa el teclado virtual, a partir de `visualViewport`.
 * En iOS el teclado no reduce el viewport de layout (ignora `interactive-widget`): sin esto, un
 * panel fijo abajo queda tapado. En Android el inset es 0 porque el viewport ya se reduce.
 */
export function useKeyboardInset(active: boolean) {
  const [state, setState] = useState<{ inset: number; height: number | null }>({
    inset: 0,
    height: null,
  });

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const update = () =>
      setState({
        inset: Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)),
        height: Math.round(viewport.height),
      });
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [active]);

  return state;
}
