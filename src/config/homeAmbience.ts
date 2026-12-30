/**
 * "Ambientes" de la pantalla de inicio: SOLO el exterior (fondo y colores).
 * No afectan a iconos, sonidos, Luna ni tablero.
 * Hoy solo existe "mystic" (usa el fondo común del bosque que ya carga la app).
 * Para añadir otro ambiente (Zen, Psicodélico, Cosmos…): nueva entrada aquí
 * y cambiar ACTIVE_HOME_AMBIENCE; HomeScreen no necesita cambios.
 */
export interface HomeAmbience {
  id: string;
  /** Imagen propia de fondo. null = se deja ver el fondo común de la app. */
  backgroundImage: string | null;
  /** Velo de color encima del fondo propio (solo se usa si hay backgroundImage). */
  backgroundOverlay: string;
  /** Degradado del título. */
  titleGradient: string;
  /** Degradado del botón JUGAR. */
  playGradient: string;
  /** Color del texto del botón JUGAR. */
  playText: string;
  /** Fondo y borde de las tarjetas de acceso y de la burbuja del personaje. */
  cardBackground: string;
  cardBorder: string;
}

export const HOME_AMBIENCES: Record<string, HomeAmbience> = {
  mystic: {
    id: 'mystic',
    backgroundImage: null,
    backgroundOverlay: 'transparent',
    titleGradient: 'linear-gradient(180deg, hsl(48 100% 82%) 0%, hsl(40 95% 60%) 55%, hsl(320 85% 70%) 100%)',
    playGradient: 'linear-gradient(180deg, hsl(140 70% 48%) 0%, hsl(150 75% 34%) 100%)',
    playText: 'hsl(0 0% 100%)',
    cardBackground: 'hsl(270 50% 16% / 0.88)',
    cardBorder: 'hsl(275 70% 62% / 0.55)',
  },
};

export const ACTIVE_HOME_AMBIENCE = 'mystic';

export const getHomeAmbience = (): HomeAmbience =>
  HOME_AMBIENCES[ACTIVE_HOME_AMBIENCE] ?? HOME_AMBIENCES.mystic;
