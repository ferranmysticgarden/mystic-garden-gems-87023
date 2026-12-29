/**
 * Rewarded Ads (AdMob) — servicio central.
 *
 * - Solo funciona en el AAB que incluya el plugin nativo AdMob (2102+).
 *   En AABs antiguos (OTA) `isRewardedAdAvailable()` devuelve false y el
 *   juego sigue igual que antes.
 * - El premio SOLO se entrega si Google emite el evento "Rewarded"
 *   (vídeo visto entero). Si se cierra antes → 'dismissed', sin premio.
 * - Modo prueba por dispositivo: si localStorage `mg_ads_test_mode` = '1'
 *   (se activa desde el panel admin en ESE móvil) se usa el bloque de prueba
 *   oficial de Google. El resto del mundo usa el bloque real.
 */
import { Capacitor } from '@capacitor/core';
import { trackEvent as sendTrackEvent } from '@/lib/trackEvent';
import { diagAdEvent } from '@/lib/perfDiagnostics';
import { activateAutoLightMode } from './lightMode';

// Mismo registro de siempre; además deja copia local en el diagnóstico de Admin
// (no hace nada si ese diagnóstico está apagado).
const trackEvent = (name: string, data?: Record<string, unknown>) => {
  diagAdEvent(name, data);
  return sendTrackEvent(name, data);
};

export const ADMOB_APP_ID = 'ca-app-pub-7198650429290924~9625844937';
// Interruptor general. true = anuncios apagados (como en el AAB 2105), sin retirar el plugin ni su código.
export const ADMOB_DISABLED_FOR_TEST = false;
const REAL_REWARDED_UNIT = 'ca-app-pub-7198650429290924/4935553828';
// Bloque de prueba oficial de Google para Rewarded (Android).
const GOOGLE_TEST_REWARDED_UNIT = 'ca-app-pub-3940256099942544/5224354917';

const TEST_MODE_KEY = 'mg_ads_test_mode';
const LOAD_TIMEOUT_MS = 12000;
const SHOW_GUARD_MS = 180000;

export type AdPlacement = 'level_failed' | 'no_lives' | 'menu_gems' | 'level_win_double' | 'spin_extra' | 'powerup_free';
export type AdResult = 'rewarded' | 'dismissed' | 'unavailable';

export const isAdsTestMode = (): boolean => {
  try { return localStorage.getItem(TEST_MODE_KEY) === '1'; } catch { return false; }
};
export const setAdsTestMode = (on: boolean) => {
  try {
    if (on) localStorage.setItem(TEST_MODE_KEY, '1');
    else localStorage.removeItem(TEST_MODE_KEY);
  } catch {}
};

export const isRewardedAdAvailable = (): boolean => {
  if (ADMOB_DISABLED_FOR_TEST) return false;
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('AdMob');
  } catch {
    return false;
  }
};

let initPromise: Promise<boolean> | null = null;
let inFlight = false;

const INIT_STEP_TIMEOUT_MS = 8000;
// El aviso de privacidad espera a que la persona responda: margen amplio, pero nunca infinito.
const CONSENT_FORM_GUARD_MS = 120000;
const DISMISS_GRACE_MS = 400;

/** Espera con límite. El temporizador se cancela siempre al terminar. */
const withTimeout = <T,>(p: Promise<T>, ms: number, label: string): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(label)), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });

const errMsg = (e: unknown) => String((e as Error)?.message ?? e);

/**
 * Consentimiento (UMP) + inicialización de AdMob. PEREZOSO: solo se llama
 * desde `showRewardedAd`, es decir, cuando el jugador pulsa un botón de vídeo.
 * Nunca al abrir el menú ni durante la partida. Idempotente, nunca lanza,
 * nunca se queda colgado. Si falla, el siguiente toque lo reintenta.
 */
export const initRewardedAds = (): Promise<boolean> => {
  if (!isRewardedAdAvailable()) return Promise.resolve(false);
  // Modo ligero automático: desde el primer inicio de anuncios (antes del
  // consentimiento) y hasta cerrar la app. Solo quita efectos decorativos.
  try { if (activateAutoLightMode()) diagAdEvent('modo_ligero_auto'); } catch {}
  if (initPromise) return initPromise;
  const run: Promise<boolean> = (async () => {
    try {
      const { AdMob, AdmobConsentStatus } = await import('@capacitor-community/admob');
      const testMode = isAdsTestMode();

      // 1) Consentimiento primero. Sin permiso confirmado no se inicializa nada.
      let canRequestAds = false;
      try {
        let info = await withTimeout(AdMob.requestConsentInfo(), INIT_STEP_TIMEOUT_MS, 'consent_timeout');
        trackEvent('ad_consent_status', { status: info.status, form: info.isConsentFormAvailable, can_request: info.canRequestAds });
        if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
          info = await withTimeout(AdMob.showConsentForm(), CONSENT_FORM_GUARD_MS, 'consent_form_timeout');
          trackEvent('ad_consent_result', { status: info.status, can_request: info.canRequestAds });
        }
        canRequestAds = info.canRequestAds === true;
      } catch (e) {
        trackEvent('ad_consent_error', { message: errMsg(e) });
        return false;
      }
      if (!canRequestAds) {
        trackEvent('ad_consent_blocked', { test_mode: testMode });
        return false;
      }

      // 2) Solo con permiso: inicializar el SDK.
      await withTimeout(AdMob.initialize({ initializeForTesting: testMode }), INIT_STEP_TIMEOUT_MS, 'init_timeout');
      trackEvent('ad_init_ok', { test_mode: testMode });
      return true;
    } catch (e) {
      trackEvent('ad_init_fail', { message: errMsg(e) });
      return false;
    }
  })();
  initPromise = run;
  run.then((ok) => { if (!ok && initPromise === run) initPromise = null; });
  return run;
};

/** Carga y muestra un vídeo bonificado. Nunca lanza, nunca se queda colgado. */
export const showRewardedAd = async (placement: AdPlacement): Promise<AdResult> => {
  // El modo prueba se lee en CADA solicitud, antes de pedir nada a Google.
  const testMode = isAdsTestMode();
  const base = { placement, test_mode: testMode };
  if (!isRewardedAdAvailable()) {
    trackEvent('ad_unavailable', { ...base, reason: 'plugin_missing' });
    return 'unavailable';
  }
  if (inFlight) return 'unavailable';
  inFlight = true;
  trackEvent('ad_requested', base);

  const handles: { remove: () => Promise<void> }[] = [];
  let guardTimer: ReturnType<typeof setTimeout> | null = null;
  let graceTimer: ReturnType<typeof setTimeout> | null = null;
  try {
    const ok = await initRewardedAds();
    if (!ok) {
      trackEvent('ad_failed', { ...base, stage: 'init' });
      return 'unavailable';
    }
    const { AdMob, RewardAdPluginEvents } = await import('@capacitor-community/admob');

    let rewarded = false;
    let settled = false;
    let settle: (r: AdResult) => void = () => {};
    // Ejecutor síncrono: si falla cualquier paso previo, nada queda pendiente.
    const outcome = new Promise<AdResult>((resolve) => {
      settle = (r) => { if (!settled) { settled = true; resolve(r); } };
    });

    handles.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
      rewarded = true;
      trackEvent('ad_rewarded', base);
    }));
    handles.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
      if (rewarded) { settle('rewarded'); return; }
      // Pequeño margen por si el aviso de premio llega justo después del cierre.
      graceTimer = setTimeout(() => settle(rewarded ? 'rewarded' : 'dismissed'), DISMISS_GRACE_MS);
    }));
    handles.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (err: any) => {
      trackEvent('ad_failed', { ...base, stage: 'show', code: err?.code ?? null, message: err?.message ?? null });
      settle('unavailable');
    }));
    handles.push(await AdMob.addListener(RewardAdPluginEvents.Showed, () => {
      trackEvent('ad_shown', base);
    }));

    try {
      await withTimeout(
        AdMob.prepareRewardVideoAd({
          adId: testMode ? GOOGLE_TEST_REWARDED_UNIT : REAL_REWARDED_UNIT,
          isTesting: testMode,
        }),
        LOAD_TIMEOUT_MS,
        'load_timeout',
      );
      trackEvent('ad_loaded', base);
    } catch (e: any) {
      trackEvent('ad_failed', { ...base, stage: 'load', code: e?.code ?? null, message: errMsg(e) });
      return 'unavailable';
    }

    // Guardia: si el SDK nunca avisa del cierre, no dejamos al jugador bloqueado.
    guardTimer = setTimeout(() => settle(rewarded ? 'rewarded' : 'unavailable'), SHOW_GUARD_MS);

    AdMob.showRewardVideoAd().then(
      (item) => {
        if (item && typeof (item as any).amount === 'number' && (item as any).amount > 0) rewarded = true;
      },
      (e: any) => {
        trackEvent('ad_failed', { ...base, stage: 'show_call', message: errMsg(e) });
        settle(rewarded ? 'rewarded' : 'unavailable');
      },
    );

    const result = await outcome;
    if (result === 'dismissed') trackEvent('ad_dismissed_early', base);
    return result;
  } catch (e) {
    trackEvent('ad_failed', { ...base, stage: 'unexpected', message: errMsg(e) });
    return 'unavailable';
  } finally {
    if (guardTimer) clearTimeout(guardTimer);
    if (graceTimer) clearTimeout(graceTimer);
    for (const h of handles) { try { await h.remove(); } catch {} }
    inFlight = false;
  }
};

// ── Límite diario de vidas por vídeo ──
export const MAX_AD_LIVES_PER_DAY = 5;
const lifeKey = () => `ad_lives_${new Date().toISOString().slice(0, 10)}`;
export const getAdLivesUsedToday = (): number => {
  try { return parseInt(localStorage.getItem(lifeKey()) || '0', 10) || 0; } catch { return 0; }
};
export const recordAdLife = () => {
  try { localStorage.setItem(lifeKey(), String(getAdLivesUsedToday() + 1)); } catch {}
};
export const canWatchAdForLife = () => getAdLivesUsedToday() < MAX_AD_LIVES_PER_DAY;

// ── Límites diarios de los demás vídeos (mismo método que el de vidas: contador local por fecha) ──
export const AD_DAILY_LIMITS = {
  level_win_double: 5,
  spin_extra: 2,
  powerup_free: 3,
} as const;
export type DailyAdPlacement = keyof typeof AD_DAILY_LIMITS;
const dailyKey = (p: DailyAdPlacement) => `ad_${p}_${new Date().toISOString().slice(0, 10)}`;
export const getAdDailyUsed = (p: DailyAdPlacement): number => {
  try { return parseInt(localStorage.getItem(dailyKey(p)) || '0', 10) || 0; } catch { return 0; }
};
export const recordAdDaily = (p: DailyAdPlacement) => {
  try { localStorage.setItem(dailyKey(p), String(getAdDailyUsed(p) + 1)); } catch {}
};
export const getAdDailyLeft = (p: DailyAdPlacement): number =>
  Math.max(0, AD_DAILY_LIMITS[p] - getAdDailyUsed(p));
