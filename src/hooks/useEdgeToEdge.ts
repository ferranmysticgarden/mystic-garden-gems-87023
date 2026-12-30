import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { trackEvent } from '@/lib/trackEvent';

const SAFE_AREA_FALLBACK_PX = 56;
let safeAreaEventTracked = false;

/**
 * Android 15+ edge-to-edge support hook.
 * Capacitor 7 does not inject safe-area CSS variables, and Android WebView can
 * report env(safe-area-inset-bottom) as 0, so provide a measured/fallback value.
 */
export const useEdgeToEdge = () => {
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;

    const applySafeArea = () => {
      const probe = document.createElement('div');
      probe.style.position = 'fixed';
      probe.style.left = '0';
      probe.style.bottom = '0';
      probe.style.width = '0';
      probe.style.height = '0';
      probe.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
      probe.style.visibility = 'hidden';
      probe.style.pointerEvents = 'none';
      document.body.appendChild(probe);

      const envPx = Number.parseFloat(window.getComputedStyle(probe).paddingBottom);
      probe.remove();

      // Future Capacitor versions may inject this variable themselves.
      const injectedPx = Number.parseFloat(
        window.getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom'),
      );
      const measuredPx = Number.isFinite(envPx) && envPx > 0
        ? envPx
        : Number.isFinite(injectedPx) && injectedPx > 0
          ? injectedPx
          : 0;
      const appliedPx = measuredPx > 0 ? measuredPx : SAFE_AREA_FALLBACK_PX;

      document.documentElement.style.setProperty('--safe-area-bottom', `${appliedPx}px`);

      if (!safeAreaEventTracked) {
        safeAreaEventTracked = true;
        void trackEvent('safe_area_measured', {
          env_px: Number.isFinite(envPx) ? envPx : 0,
          applied_px: appliedPx,
          inner_h: window.innerHeight,
          screen_h: window.screen.height,
        });
      }
    };

    let debounceTimer: number | null = null;
    const scheduleApply = () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        applySafeArea();
      }, 120);
    };

    applySafeArea();
    window.addEventListener('resize', scheduleApply);
    window.addEventListener('orientationchange', scheduleApply);

    return () => {
      window.removeEventListener('resize', scheduleApply);
      window.removeEventListener('orientationchange', scheduleApply);
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    };
  }, []);
};
