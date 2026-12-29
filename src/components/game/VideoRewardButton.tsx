import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface VideoRewardButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Texto de la segunda línea: qué recibe la persona por ver el vídeo. */
  reward: string;
  title?: string;
  loading?: boolean;
  loadingLabel?: string;
  badge?: string;
}

/** Botón visual común para vídeos bonificados. No contiene lógica de premios. */
export const VideoRewardButton = ({
  reward,
  title = '▶️ VER VÍDEO GRATIS',
  loading = false,
  loadingLabel = 'Cargando vídeo…',
  badge = 'GRATIS',
  className,
  disabled,
  ...props
}: VideoRewardButtonProps) => (
  <button
    type="button"
    className={cn('video-reward-button', className)}
    disabled={disabled || loading}
    {...props}
  >
    <span className="flex min-w-0 flex-1 flex-col items-center justify-center text-center">
      <span className="text-[15px] font-extrabold uppercase leading-tight tracking-wide sm:text-base">
        {loading ? loadingLabel : title}
      </span>
      <span className="mt-1 text-sm font-bold leading-tight text-yellow-50">
        {loading ? 'Espera un momento…' : reward}
      </span>
    </span>
    {!loading && badge && (
      <span className="ml-2 shrink-0 rounded-full bg-yellow-300 px-2.5 py-1 text-[11px] font-black tracking-wide text-emerald-950">
        {badge}
      </span>
    )}
  </button>
);
