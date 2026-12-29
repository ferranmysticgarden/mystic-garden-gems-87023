import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Play, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useAdLimit } from '@/hooks/useAdLimit';
import { showRewardedAd } from '@/lib/rewardedAds';
import { toast } from 'sonner';

interface RewardedAdsProps {
  /** Se llama UNA vez por vídeo visto entero. `attemptId` identifica el intento para evitar duplicados. */
  onRewardEarned?: (gems: number, attemptId: string) => void;
  currentLevel?: number;
}

export const MENU_AD_REWARD = 10;
const AD_REWARD = MENU_AD_REWARD;

const newAttemptId = () => {
  try { return crypto.randomUUID(); } catch { return `ad_${Date.now()}_${Math.random().toString(36).slice(2)}`; }
};

/**
 * Vídeo bonificado del menú. Este componente NO suma gemas: solo avisa a su
 * padre cuando Google confirma el vídeo entero. La suma se hace en un único
 * sitio (addGems del estado del juego), igual para invitados y cuentas.
 */
export const RewardedAds = ({ onRewardEarned }: RewardedAdsProps) => {
  const [loading, setLoading] = useState(false);
  const busyRef = useRef(false); // bloqueo de doble toque (síncrono)
  const { user } = useAuth();
  const { canWatchAd, adsWatchedThisHour, maxAdsPerHour, nextAdAvailableIn, recordAdWatch } = useAdLimit();

  const handleWatchAd = async () => {
    if (busyRef.current || loading || !canWatchAd) return;
    busyRef.current = true;
    setLoading(true);
    const attemptId = newAttemptId();
    try {
      const result = await showRewardedAd('menu_gems');
      if (result === 'rewarded') {
        recordAdWatch();
        try {
          const { incrementMission } = await import('@/utils/missionTracker');
          incrementMission('ads', user?.id);
        } catch {}
        onRewardEarned?.(AD_REWARD, attemptId);
      } else if (result === 'unavailable') {
        toast.info('Vídeo no disponible ahora');
      }
      // 'dismissed' (cerrado antes de tiempo): sin premio y sin mensaje.
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  const openShop = () => {
    window.dispatchEvent(new CustomEvent('open-shop'));
  };

  // ─── Inline Banner ───
  return (
    <div className="bg-gradient-to-r from-amber-900/50 to-orange-900/50 rounded-xl p-4 border border-amber-500/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-600 rounded-full p-2">
            <Play className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm">
              Ver anuncio = {AD_REWARD} 💎
            </p>
            <p className="text-amber-200/70 text-xs">
              {canWatchAd
                ? `${adsWatchedThisHour}/${maxAdsPerHour} usados esta hora`
                : `Próximo en ${nextAdAvailableIn} min`}
            </p>
          </div>
        </div>

        <Button
          onClick={handleWatchAd}
          disabled={loading || !canWatchAd}
          size="sm"
          className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold disabled:opacity-50"
        >
          {!canWatchAd ? (
            <span className="flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              Límite
            </span>
          ) : (
            <>
              <Play className="w-4 h-4 mr-1" />
              {loading ? 'Cargando...' : 'Ver ad'}
            </>
          )}
        </Button>
      </div>

      {/* Limit message */}
      {!canWatchAd && (
        <div className="mt-3 bg-orange-500/20 rounded-lg p-2 border border-orange-400/30">
          <p className="text-orange-300 text-xs text-center">
            ⏰ Máximo {maxAdsPerHour} anuncios por hora.
            <span className="font-bold"> ¿Necesitas gemas ahora?</span>
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-1 text-yellow-400 hover:text-yellow-300 text-xs"
            onClick={openShop}
          >
            💎 Ver ofertas especiales
          </Button>
        </div>
      )}
    </div>
  );
};
