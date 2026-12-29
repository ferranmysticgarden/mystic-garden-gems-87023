import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useMysticSounds } from '@/hooks/useMysticSounds';
import { backgroundMusic } from '@/hooks/useBackgroundMusic';
import { usePayment } from '@/hooks/usePayment';
import { trackEvent } from '@/lib/trackEvent';
import { toast } from 'sonner';
import { isRewardedAdAvailable, showRewardedAd, getAdDailyLeft, recordAdDaily } from '@/lib/rewardedAds';

const REWARDS = [
  { gems: 10, color: '#FF6B6B', label: '10 💎' },
  { gems: 5, color: '#4ECDC4', label: '5 💎' },
  { gems: 20, color: '#FFE66D', label: '20 💎' },
  { gems: 5, color: '#95E1D3', label: '5 💎' },
  { gems: 50, color: '#F38181', label: '50 💎' },
  { gems: 5, color: '#AA96DA', label: '5 💎' },
  { gems: 15, color: '#FCBAD3', label: '15 💎' },
  { gems: 5, color: '#A8E6CF', label: '5 💎' }
];

const SEGMENT_ANGLE = 360 / REWARDS.length;

export const LuckySpin = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [canSpin, setCanSpin] = useState(false);
  const [reward, setReward] = useState<number | null>(null);
  const [extraSpinAvailable, setExtraSpinAvailable] = useState(false);
  const { user } = useAuth();

  const odId = user?.id || 'guest';

  // Initialize free spin availability when modal opens
  useEffect(() => {
    if (isOpen && !extraSpinAvailable) {
      const lastSpin = localStorage.getItem(`last-spin-${odId}`);
      const isAvailable = !lastSpin || (Date.now() - new Date(lastSpin).getTime()) / 3600000 >= 24;
      if (isAvailable) {
        setCanSpin(true);
        setReward(null);
      }
    }
  }, [isOpen, odId, extraSpinAvailable]);

  // Listen for verified extra_spin purchases (works for both Android and Web)
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ productId?: string }>).detail;
      if (detail?.productId !== 'extra_spin') return;

      console.log('[LUCKY_SPIN] Extra spin purchase completed');
      setExtraSpinAvailable(true);
      setCanSpin(true);
      setReward(null);
    };
    
    window.addEventListener('first_purchase_completed', handler);
    return () => window.removeEventListener('first_purchase_completed', handler);
  }, []);

  // Handler para giro extra
  const handleExtraSpin = () => {
    setCanSpin(true);
    setExtraSpinAvailable(false);
    setReward(null);
  };

  // Set music to lower volume when Lucky Spin is open
  useEffect(() => {
    if (isOpen) {
      backgroundMusic.setScreen('luckyspin');
      return () => {
        backgroundMusic.setScreen('menu');
      };
    }
  }, [isOpen]);

  // Lower music even more while spinning
  useEffect(() => {
    if (spinning) {
      backgroundMusic.setScreen('luckyspin_spinning');
    } else if (isOpen) {
      backgroundMusic.setScreen('luckyspin');
    }
  }, [spinning, isOpen]);
  
  const lastTickRef = useRef(0);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const startRotationRef = useRef(0);
  const targetRotationRef = useRef(0);
  const spinDurationRef = useRef(5000); // 5 seconds spin

  // Use mystical fairy sounds
  const { playTickSound, playVictorySound } = useMysticSounds();

  // Easing function - starts fast, slows down smoothly
  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3);
  };

  // Animation loop
  const animate = useCallback((timestamp: number) => {
    if (!startTimeRef.current) {
      startTimeRef.current = timestamp;
    }

    const elapsed = timestamp - startTimeRef.current;
    const progress = Math.min(elapsed / spinDurationRef.current, 1);
    const easedProgress = easeOutCubic(progress);
    
    const totalRotation = targetRotationRef.current - startRotationRef.current;
    const currentRotation = startRotationRef.current + totalRotation * easedProgress;
    
    setRotation(currentRotation);

    const speed = 1 - progress;
    
    const currentSegment = Math.floor(currentRotation / SEGMENT_ANGLE);
    if (currentSegment !== lastTickRef.current && speed > 0.05) {
      lastTickRef.current = currentSegment;
      playTickSound(speed);
    }

    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      setSpinning(false);
      playVictorySound();
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.5 }
      });
    }
  }, [playTickSound, playVictorySound]);

  // fromAd = giro ganado con un vídeo: mismo sorteo y misma entrega, sin mover el reloj del giro gratis diario.
  const handleSpin = async (fromAd: boolean = false) => {
    if ((!canSpin && !fromAd) || spinning) return;

    if (!fromAd) localStorage.setItem(`last-spin-${odId}`, new Date().toISOString());
    setCanSpin(false);
    setSpinning(true);
    setReward(null);

    const randomIndex = Math.floor(Math.random() * REWARDS.length);

    // FIX ruleta — alinear segmento premiado con flecha (top / 12 en punto).
    // conic-gradient empieza en 0° = arriba y va en sentido horario.
    // Para que el CENTRO del segmento i quede bajo la flecha tras rotar la rueda R grados,
    // R mod 360 debe ser (360 - (i*SEG + SEG/2)) mod 360.
    const SEG = SEGMENT_ANGLE;
    const centerOfSegment = randomIndex * SEG + SEG / 2;
    const targetMod = ((360 - centerOfSegment) % 360 + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    let deltaBase = targetMod - currentMod;
    if (deltaBase <= 0) deltaBase += 360;
    const fullTurns = 4 + Math.floor(Math.random() * 3); // 4-6 vueltas ENTERAS
    const totalDelta = fullTurns * 360 + deltaBase;

    startRotationRef.current = rotation;
    targetRotationRef.current = rotation + totalDelta;
    startTimeRef.current = 0;
    lastTickRef.current = Math.floor(rotation / SEGMENT_ANGLE);

    animationRef.current = requestAnimationFrame(animate);

    setTimeout(async () => {
      const wonReward = REWARDS[randomIndex];

      if (!fromAd) localStorage.setItem(`last-spin-${odId}`, new Date().toISOString());
      trackEvent('lucky_spin_result', { rewardIndex: randomIndex, rewardGems: wonReward.gems, ...(fromAd ? { source: 'ad' } : {}) });
      window.dispatchEvent(new CustomEvent('lucky_spin_reward', {
        detail: { gems: wonReward.gems },
      }));

      setReward(wonReward.gems);
      setCanSpin(false);
    }, spinDurationRef.current + 100);
  };

  // 🎬 Vídeo opcional: un giro extra gratis (máx. 2 al día). No toca la compra de pago.
  const adAvailable = isRewardedAdAvailable();
  const [adLoading, setAdLoading] = useState(false);
  const adBusyRef = useRef(false);
  const adGrantedRef = useRef<Set<string>>(new Set());
  const adSpinsLeft = getAdDailyLeft('spin_extra');
  const handleWatchAdForSpin = async () => {
    if (adBusyRef.current || spinning || canSpin) return;
    if (getAdDailyLeft('spin_extra') <= 0) return;
    adBusyRef.current = true;
    setAdLoading(true);
    const attemptId = `spin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let result: Awaited<ReturnType<typeof showRewardedAd>> = 'unavailable';
    try {
      result = await showRewardedAd('spin_extra');
    } finally {
      adBusyRef.current = false;
      setAdLoading(false);
    }
    if (result !== 'rewarded') {
      if (result === 'unavailable') toast.info('Vídeo no disponible ahora. Inténtalo más tarde.');
      return;
    }
    if (adGrantedRef.current.has(attemptId)) return;
    adGrantedRef.current.add(attemptId);
    recordAdDaily('spin_extra');
    trackEvent('ad_reward_granted', { placement: 'spin_extra', attempt_id: attemptId });
    handleSpin(true);
  };

  const handleLocalClose = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    onClose();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
      <div className="relative bg-gradient-to-b from-purple-900 to-indigo-900 rounded-3xl p-6 max-w-sm mx-4 border-4 border-yellow-400 shadow-2xl">
        <button 
          onClick={handleLocalClose}
          className="absolute top-3 right-3 text-white/70 hover:text-white z-10"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="text-2xl font-bold text-center text-yellow-400 mb-4">
          🎰 RULETA DE LA SUERTE
        </h2>

        {/* Wheel container */}
        <div className="relative w-64 h-64 mx-auto mb-6">
          <div 
            className="w-full h-full rounded-full border-8 border-yellow-400 overflow-hidden shadow-xl"
            style={{ 
              transform: `rotate(${rotation}deg)`,
              background: `conic-gradient(${REWARDS.map((r, i) => 
                `${r.color} ${i * SEGMENT_ANGLE}deg ${(i + 1) * SEGMENT_ANGLE}deg`
              ).join(', ')})`
            }}
          >
            {REWARDS.map((rewardItem, index) => {
              const angle = SEGMENT_ANGLE * index + SEGMENT_ANGLE / 2;
              return (
                <div
                  key={index}
                  className="absolute w-full h-full flex items-start justify-center"
                  style={{ 
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: 'center center'
                  }}
                >
                  <span 
                    className="text-sm font-bold text-white drop-shadow-lg mt-3"
                    style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}
                  >
                    {rewardItem.label}
                  </span>
                </div>
              );
            })}
          </div>
          
          {/* Center circle */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-b from-yellow-400 to-yellow-600 border-4 border-yellow-300 shadow-lg z-10 flex items-center justify-center">
            <span className="text-xl">🎰</span>
          </div>
          
          {/* Pointer arrow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-20">
            <div className="w-0 h-0 border-l-[15px] border-r-[15px] border-t-[25px] border-l-transparent border-r-transparent border-t-yellow-400 drop-shadow-lg" />
          </div>

          {/* Decorative lights */}
          {[...Array(12)].map((_, i) => {
            const lightAngle = (360 / 12) * i;
            return (
              <div
                key={i}
                className="absolute w-3 h-3 rounded-full"
                style={{
                  top: '50%',
                  left: '50%',
                  transform: `rotate(${lightAngle}deg) translateY(-125px) translateX(-6px)`,
                  background: spinning && i % 2 === Math.floor(Date.now() / 200) % 2 
                    ? '#FFD700' 
                    : '#FFA500',
                  boxShadow: '0 0 8px rgba(255, 215, 0, 0.8)'
                }}
              />
            );
          })}
        </div>

        {reward !== null && (
          <div className="text-center mb-4">
            <p className="text-2xl font-bold text-yellow-400 animate-pulse">
              ¡Ganaste {reward} gemas! 🎉
            </p>
          </div>
        )}

        <Button
          onClick={() => handleSpin()}
          disabled={!canSpin || spinning || adLoading}
          className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-black font-bold py-4 rounded-xl text-lg disabled:opacity-50 transform transition-transform active:scale-95"
        >
          {spinning ? '🎰 GIRANDO...' : reward !== null ? '✓ ¡COMPLETADO!' : '🎰 ¡GIRAR! (GRATIS)'}
        </Button>

        {/* Giro Extra de Pago - Solo después de usar el giro gratis */}
        {!canSpin && reward !== null && !adLoading && (
          <ExtraSpinOffer onBuy={handleExtraSpin} />
        )}

        {/* 🎬 Giro extra por vídeo — opcional, solo cuando ya no queda el giro gratis */}
        {adAvailable && !canSpin && !spinning && adSpinsLeft > 0 && (
          <Button
            onClick={handleWatchAdForSpin}
            disabled={adLoading}
            variant="outline"
            className="w-full mt-3 py-4 font-bold border-2 border-yellow-400/60 bg-white/10 text-yellow-100 hover:bg-white/20 hover:text-yellow-50"
          >
            {adLoading ? 'Cargando vídeo...' : `▶️ Ver vídeo: giro extra gratis (quedan ${adSpinsLeft} hoy)`}
          </Button>
        )}

        <p className="text-center text-purple-200 text-sm mt-3">
          {canSpin ? 'Gira gratis 1 vez al día' : 'Vuelve mañana para girar de nuevo'}
        </p>
      </div>
    </div>
  );
};

// Componente de giro extra de pago
interface ExtraSpinOfferProps {
  onBuy: () => void;
}

const ExtraSpinOffer = ({ onBuy }: ExtraSpinOfferProps) => {
  const { createPayment, loading, getPrice } = usePayment();
  const price = getPrice('extra_spin', '€0.50');

  const handleBuy = async () => {
    const success = await createPayment('extra_spin');
    if (success) {
      // Android path: success = true means Google Play verified
      console.log('[PURCHASE] success confirmed via ExtraSpin');
      onBuy();
    }
    // Web path: createPayment returns false (redirect), 
    // purchase is handled by usePendingPurchase + verify-stripe-purchase
  };

  return (
    <div className="mt-5 bg-gradient-to-r from-yellow-500/30 to-orange-500/30 rounded-2xl p-4 border-2 border-yellow-400/60 shadow-lg">
      <p className="text-center text-yellow-200 text-sm mb-3 font-medium">
        🎰 ¿Quieres otro giro con <span className="font-bold text-yellow-400">premio garantizado alto</span>?
      </p>
      <button
        onClick={handleBuy}
        disabled={loading}
        className="w-full relative font-bold text-slate-900 bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-500 hover:from-yellow-300 hover:via-amber-300 hover:to-orange-400 py-4 px-6 rounded-xl text-lg shadow-xl shadow-yellow-500/40 border-2 border-yellow-300/70 transition-all duration-150 transform hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50"
      >
        {/* Shimmer effect */}
        <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-shimmer" />
        </div>
        
        <span className="relative flex items-center justify-center gap-2">
          {loading ? '⏳ Procesando...' : `🎰 Giro Extra - ${price}`}
        </span>
        
        {/* Price badge */}
        <span className="absolute -top-2 -right-2 bg-white text-slate-900 text-xs font-bold px-2 py-1 rounded-full shadow-lg border-2 border-yellow-400">
          {price}
        </span>
      </button>
    </div>
  );
};
