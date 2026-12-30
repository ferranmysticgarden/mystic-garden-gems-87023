import { getHomeAmbience } from '@/config/homeAmbience';
import { useLanguage } from '@/hooks/useLanguage';

interface Props {
  onLevels: () => void;
}

/**
 * Pantalla de inicio (HOME). Se dibuja dentro del menú, debajo de la cabecera
 * (usuario, sonido, ajustes, vidas y gemas), en lugar del mapa.
 */
export const HomeScreen = ({ onLevels }: Props) => {
  const { t } = useLanguage();
  const ambience = getHomeAmbience();
  const tt = (key: string, fallback: string) => {
    const v = t(key);
    return v === key ? fallback : v;
  };

  return (
    <div data-testid="home-screen" data-ambience={ambience.id} className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
      <h1 className="text-4xl font-extrabold text-center">Mystic Garden</h1>
      <button
        type="button"
        onClick={onLevels}
        className="w-full rounded-xl px-4 py-3 font-bold"
        style={{ background: ambience.cardBackground, border: `2px solid ${ambience.cardBorder}` }}
      >
        🗺️ {tt('menu.levels', 'Niveles')}
      </button>
    </div>
  );
};
