/**
 * Modo ligero (diagnóstico). APAGADO por defecto.
 * Se activa de dos formas:
 *  - MANUAL ("forzar"): interruptor del panel de Admin, guardado en este móvil.
 *  - AUTOMÁTICO: al iniciarse el sistema de anuncios (primer botón de vídeo),
 *    y dura hasta que la app se cierra del todo (se guarda solo en la sesión).
 * Quita lo meramente decorativo
 * (partículas del fondo, confeti, animaciones infinitas, sombras y desenfoques)
 * para reducir la carga de dibujo. No cambia jugabilidad, textos ni botones.
 * Mecanismo único: clase `mg-lite` en <html> (reglas al final de index.css)
 * más `isLightMode()` para lo que se dibuja desde JavaScript.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'mg_light_mode';
const CLASS = 'mg-lite';

const AUTO_KEY = 'mg_light_mode_auto';

let cached: boolean | null = null;
let autoOn: boolean | null = null;
const listeners = new Set<() => void>();

/** Forzado a mano desde el panel de Admin (persistente en este móvil). */
export const isLightModeForced = (): boolean => {
  if (cached === null) {
    try { cached = localStorage.getItem(KEY) === '1'; } catch { cached = false; }
  }
  return cached;
};

/** Activado solo por haberse iniciado los anuncios en esta sesión de la app. */
export const isLightModeAuto = (): boolean => {
  if (autoOn === null) {
    try { autoOn = sessionStorage.getItem(AUTO_KEY) === '1'; } catch { autoOn = false; }
  }
  return autoOn;
};

export const isLightMode = (): boolean => isLightModeForced() || isLightModeAuto();

export type LightModeReason = 'off' | 'manual' | 'auto' | 'manual+auto';
export const getLightModeReason = (): LightModeReason => {
  const m = isLightModeForced();
  const a = isLightModeAuto();
  return m && a ? 'manual+auto' : m ? 'manual' : a ? 'auto' : 'off';
};

/** Lee el ajuste guardado y lo aplica al documento. Se llama en cada arranque. */
export const applyLightMode = () => {
  cached = null;
  try { document.documentElement.classList.toggle(CLASS, isLightMode()); } catch {}
};

/** Cambia el ajuste MANUAL (forzar) y lo aplica al momento, sin reiniciar. No apaga el automático. */
export const setLightMode = (on: boolean) => {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {}
  applyLightMode();
  listeners.forEach((l) => l());
};

/**
 * Activa el modo ligero automático para lo que queda de sesión.
 * Lo llama el servicio de anuncios al iniciarse. Devuelve true si acaba de activarse.
 */
export const activateAutoLightMode = (): boolean => {
  if (isLightModeAuto()) return false;
  autoOn = true;
  try { sessionStorage.setItem(AUTO_KEY, '1'); } catch {}
  try { document.documentElement.classList.add(CLASS); } catch {}
  listeners.forEach((l) => l());
  return true;
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useLightMode = (): boolean => useSyncExternalStore(subscribe, isLightMode, () => false);

/** Motivo actual (para el panel de Admin): se actualiza también al forzar con el automático ya activo. */
export const useLightModeReason = (): LightModeReason =>
  useSyncExternalStore(subscribe, getLightModeReason, () => 'off' as LightModeReason);
