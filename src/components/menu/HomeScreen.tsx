import { getHomeAmbience } from '@/config/homeAmbience';
import { useLanguage } from '@/hooks/useLanguage';

interface Props {
  /** Nivel al que entra JUGAR (el siguiente sin completar). */
  nextLevel: number;
  worldName: string;
  onPlay: () => void;
  onLevels: () => void;
  onCustomize: () => void;
  onHowToPlay: () => void;
  onShop: () => void;
}

/**
 * Pantalla de inicio (HOME). Se dibuja dentro del menú, debajo de la cabecera
 * (usuario, sonido, ajustes, vidas y gemas), en lugar del mapa.
 */
export const HomeScreen = ({ nextLevel, worldName, onPlay, onLevels, onCustomize, onHowToPlay, onShop }: Props) => {
  const { t } = useLanguage();
  const ambience = getHomeAmbience();
  const tt = (key: string, fallback: string) => {
    const v = t(key);
    return v === key ? fallback : v;
  };
  const card = { background: ambience.cardBackground, border: `2px solid ${ambience.cardBorder}` };
  const shortcuts = [
    { id: 'levels', icon: '🗺️', label: tt('menu.levels', 'Niveles'), onClick: onLevels },
    { id: 'customize', icon: '📸', label: tt('home.photos', 'Tus fotos'), onClick: onCustomize },
    { id: 'howto', icon: '❓', label: tt('menu.how_to_play', 'Cómo jugar'), onClick: onHowToPlay },
    { id: 'shop', icon: '🛍️', label: tt('menu.shop', 'Tienda'), onClick: onShop },
  ];

  return (
    <div data-testid="home-screen" data-ambience={ambience.id} className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
      <h1 className="text-4xl font-extrabold text-center">Mystic Garden</h1>
      <button
        type="button"
        data-testid="home-play"
        onClick={onPlay}
        className="w-full rounded-2xl px-4 py-4 text-2xl font-extrabold"
        style={{ background: ambience.playGradient, color: ambience.playText }}
      >
        ▶ {tt('home.play', 'JUGAR')}
      </button>
      <p data-testid="home-play-level" className="text-sm font-semibold">
        {tt('home.level', 'Nivel')} {nextLevel} · {worldName}
      </p>
      <div className="grid w-full grid-cols-2 gap-3">
        {shortcuts.map((s) => (
          <button
            key={s.id}
            type="button"
            data-testid={`home-${s.id}`}
            onClick={s.onClick}
            className="rounded-xl px-3 py-3 font-bold"
            style={card}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>
    </div>
  );
};
