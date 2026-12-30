/**
 * Feature flags para AAB 2092.
 * Cambiar a false para rollback OTA sin AAB.
 */
export const FEATURE_FLAGS = {
  sugarCrush: true,
  haptics: true,
  tileParticles: true,
  screenShake: true,
  fairyLuna: true,
  worldBanners: true,
  /** Nueva pantalla de inicio (HOME) antes del mapa. APAGADA: solo se enciende para todos con OK expreso. */
  homeScreen: false,
} as const;
