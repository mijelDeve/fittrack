'use client';

import { useEffect } from 'react';

/** Registra el service worker (solo en producción, para no interferir con la recarga en caliente). */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Sin service worker la app sigue funcionando con normalidad
    });
  }, []);
  return null;
}
