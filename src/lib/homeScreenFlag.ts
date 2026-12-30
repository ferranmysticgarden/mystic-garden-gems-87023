/**
 * Nueva pantalla de inicio (HOME) — interruptor de PRUEBA.
 * APAGADA por defecto. Se ve solo si:
 *  - FEATURE_FLAGS.homeScreen es true (para todos; requiere OK expreso y AAB), o
 *  - este dispositivo la activó en el panel de Admin (guardado solo aquí).
 */
import { FEATURE_FLAGS } from '@/config/featureFlags';

const KEY = 'mg_home_screen_test';

export const isHomeScreenTestOn = (): boolean => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};

export const isHomeScreenEnabled = (): boolean => FEATURE_FLAGS.homeScreen || isHomeScreenTestOn();

export const setHomeScreenTest = (on: boolean) => {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch { /* almacenamiento bloqueado: se queda apagada */ }
};
