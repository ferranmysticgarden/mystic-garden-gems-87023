/**
 * Modo ligero (diagnóstico). APAGADO por defecto.
 * Interruptor local del panel de Admin que quita lo meramente decorativo
 * (partículas del fondo, confeti, animaciones infinitas, sombras y desenfoques)
 * para reducir la carga de dibujo. No cambia jugabilidad, textos ni botones.
 * Mecanismo único: clase `mg-lite` en <html> (reglas al final de index.css)
 * más `isLightMode()` para lo que se dibuja desde JavaScript.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'mg_light_mode';
const CLASS = 'mg-lite';

let cached: boolean | null = null;
const listeners = new Set<() => void>();

export const isLightMode = (): boolean => {
  if (cached === null) {
    try { cached = localStorage.getItem(KEY) === '1'; } catch { cached = false; }
  }
  return cached;
};

/** Lee el ajuste guardado y lo aplica al documento. Se llama en cada arranque. */
export const applyLightMode = () => {
  cached = null;
  try { document.documentElement.classList.toggle(CLASS, isLightMode()); } catch {}
};

/** Cambia el ajuste y lo aplica al momento, sin reiniciar. */
export const setLightMode = (on: boolean) => {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {}
  applyLightMode();
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useLightMode = (): boolean => useSyncExternalStore(subscribe, isLightMode, () => false);
