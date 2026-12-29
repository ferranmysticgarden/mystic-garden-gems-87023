/**
 * Diagnóstico de rendimiento (panel de Admin). APAGADO por defecto.
 * Con el interruptor apagado no registra ningún listener, observador ni bucle:
 * las funciones públicas salen en la primera línea.
 * Todo es local: buffer circular (máx. 100 eventos) en memoria y localStorage.
 * No hace ninguna llamada de red ni envía datos a ningún sitio.
 */
import { useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';

const ON_KEY = 'mg_perf_diag';
const LOG_KEY = 'mg_perf_diag_log';
const MAX_EVENTS = 100;
const RAF_GAP_MS = 250;
const COALESCE_MS = 3000;
const SAVE_THROTTLE_MS = 1000;

export interface DiagEntry {
  /** Marca de tiempo (ms epoch) del primer suceso de la entrada. */
  t: number;
  type: string;
  msg: string;
  /** Sucesos agrupados en esta entrada (pausas y tareas largas seguidas). */
  n?: number;
  /** Mayor duración (ms) del grupo. */
  max?: number;
  /** Último suceso del grupo (ms epoch). */
  tLast?: number;
  /** Segundos desde el último evento de anuncio; null si no hubo ninguno. */
  sinceAd: number | null;
  /** Memoria JS usada (MB), si el navegador la ofrece. */
  mem?: number;
  /** Animaciones en curso en el documento, si el navegador lo ofrece. */
  anim?: number;
}

interface DiagState {
  entries: DiagEntry[];
  counts: Record<string, number>;
  lastAdAt: number | null;
  lastAdName: string | null;
}

const emptyState = (): DiagState => ({ entries: [], counts: {}, lastAdAt: null, lastAdName: null });

let state: DiagState = emptyState();
let loaded = false;
let active = false;
let version = 0;
const listeners = new Set<() => void>();
const cleanups: Array<() => void> = [];
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const notify = () => { version++; listeners.forEach((l) => l()); };

const load = () => {
  if (loaded) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(LOG_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (p && Array.isArray(p.entries)) {
      state = {
        entries: p.entries.slice(-MAX_EVENTS),
        counts: p.counts && typeof p.counts === 'object' ? p.counts : {},
        lastAdAt: typeof p.lastAdAt === 'number' ? p.lastAdAt : null,
        lastAdName: typeof p.lastAdName === 'string' ? p.lastAdName : null,
      };
    }
  } catch { state = emptyState(); }
};

const saveNow = () => {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try { localStorage.setItem(LOG_KEY, JSON.stringify(state)); } catch {}
};
const saveSoon = () => {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; saveNow(); }, SAVE_THROTTLE_MS);
};

const usedHeapMb = (): number | undefined => {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? Math.round(m.usedJSHeapSize / 1048576) : undefined;
};
const runningAnimations = (): number | undefined => {
  try {
    const fn = (document as unknown as { getAnimations?: () => unknown[] }).getAnimations;
    return typeof fn === 'function' ? fn.call(document).length : undefined;
  } catch { return undefined; }
};

const push = (type: string, msg: string, opts?: { coalesce?: boolean; value?: number; detail?: boolean }) => {
  if (!active) return;
  const now = Date.now();
  state.counts[type] = (state.counts[type] || 0) + 1;
  const last = state.entries[state.entries.length - 1];
  if (opts?.coalesce && last && last.type === type && now - (last.tLast ?? last.t) < COALESCE_MS) {
    last.n = (last.n || 1) + 1;
    last.tLast = now;
    if (opts.value != null) last.max = Math.max(last.max || 0, Math.round(opts.value));
    saveSoon();
    notify();
    return;
  }
  const entry: DiagEntry = {
    t: now,
    type,
    msg: msg.slice(0, 180),
    sinceAd: state.lastAdAt ? Math.round((now - state.lastAdAt) / 100) / 10 : null,
  };
  if (opts?.coalesce) {
    entry.n = 1;
    entry.tLast = now;
    if (opts.value != null) entry.max = Math.round(opts.value);
  }
  if (opts?.detail || opts?.coalesce) {
    entry.mem = usedHeapMb();
    entry.anim = runningAnimations();
  }
  state.entries.push(entry);
  if (state.entries.length > MAX_EVENTS) state.entries.splice(0, state.entries.length - MAX_EVENTS);
  if (opts?.coalesce) saveSoon(); else saveNow();
  notify();
};

const on = (target: EventTarget, name: string, handler: EventListener, capture = false) => {
  target.addEventListener(name, handler, capture);
  cleanups.push(() => target.removeEventListener(name, handler, capture));
};

const start = () => {
  if (active || typeof window === 'undefined') return;
  load();
  active = true;

  on(window, 'error', (ev) => {
    const e = ev as ErrorEvent;
    const file = (e.filename || '').split('/').pop() || '';
    push('error', `${e.message || 'error'}${file ? ` @ ${file}:${e.lineno}` : ''}`, { detail: true });
  });
  on(window, 'unhandledrejection', (ev) => {
    const r = (ev as PromiseRejectionEvent).reason;
    push('promesa', String(r?.message ?? r ?? 'rechazo sin motivo'), { detail: true });
  });

  let visibilityChanged = true;
  on(document, 'visibilitychange', () => {
    visibilityChanged = true;
    push('visibilidad', document.hidden ? 'oculta (segundo plano)' : 'visible (primer plano)', { detail: true });
    if (document.hidden) saveNow();
  });
  on(window, 'pageshow', (ev) => push('pageshow', (ev as PageTransitionEvent).persisted ? 'desde caché' : 'carga normal'));
  on(window, 'pagehide', () => { push('pagehide', 'la página se descarga'); saveNow(); });
  on(window, 'blur', () => { visibilityChanged = true; push('foco', 'la ventana pierde el foco'); });
  on(window, 'focus', () => { visibilityChanged = true; push('foco', 'la ventana recupera el foco'); });
  on(document, 'freeze', () => push('ciclo', 'página congelada por el sistema'));
  on(document, 'resume', () => { visibilityChanged = true; push('ciclo', 'página reanudada por el sistema'); });
  on(window, 'webglcontextlost', () => push('canvas', 'webglcontextlost', { detail: true }), true);
  on(window, 'contextlost', () => push('canvas', 'contextlost (canvas 2D)', { detail: true }), true);

  // Tareas largas del navegador (si el navegador las ofrece).
  try {
    const PO = (window as unknown as { PerformanceObserver?: typeof PerformanceObserver }).PerformanceObserver;
    if (PO && (PO.supportedEntryTypes || []).includes('longtask')) {
      const obs = new PO((list) => {
        for (const e of list.getEntries()) push('tarea_larga', '', { coalesce: true, value: e.duration });
      });
      obs.observe({ entryTypes: ['longtask'] });
      cleanups.push(() => obs.disconnect());
    } else {
      push('info', 'tareas largas: no disponible en este navegador');
    }
  } catch {}

  // Pausas del bucle de animación (>250 ms entre dos fotogramas con la app visible).
  let rafId = 0;
  let lastFrame = 0;
  const frame = (now: number) => {
    if (!active) return;
    if (lastFrame && !visibilityChanged && !document.hidden) {
      const gap = now - lastFrame;
      if (gap > RAF_GAP_MS) push('pausa_dibujo', '', { coalesce: true, value: gap });
    }
    visibilityChanged = false;
    lastFrame = now;
    rafId = requestAnimationFrame(frame);
  };
  rafId = requestAnimationFrame(frame);
  cleanups.push(() => cancelAnimationFrame(rafId));

  // Paso a segundo plano / vuelta a primer plano según Android (solo en la app).
  if (Capacitor.isNativePlatform()) {
    let removed = false;
    let handle: { remove: () => unknown } | null = null;
    import('@capacitor/app')
      .then(({ App }) => App.addListener('appStateChange', ({ isActive }) => {
        visibilityChanged = true;
        push('app', isActive ? 'vuelve a primer plano (resume)' : 'pasa a segundo plano (pause)', { detail: true });
      }))
      .then((h) => { handle = h; if (removed) h.remove(); })
      .catch(() => {});
    cleanups.push(() => { removed = true; handle?.remove(); });
  }
};

const stop = () => {
  if (!active) return;
  active = false;
  while (cleanups.length) { try { cleanups.pop()!(); } catch {} }
  saveNow();
};

/** Activado a mano en el panel de Admin. */
export const isPerfDiagManual = (): boolean => {
  try { return localStorage.getItem(ON_KEY) === '1'; } catch { return false; }
};

/**
 * Activado solo: el móvil tiene "Anuncios de prueba en este móvil" encendido.
 * Se lee la clave directamente (misma que rewardedAds.ts) para no crear una
 * importación circular. Los jugadores normales nunca la tienen.
 */
export const isPerfDiagAuto = (): boolean => {
  try { return localStorage.getItem('mg_ads_test_mode') === '1'; } catch { return false; }
};

export const isPerfDiagEnabled = (): boolean => isPerfDiagManual() || isPerfDiagAuto();

/** Arranca o para el registro según el estado actual (tras cambiar el modo prueba). */
export const syncPerfDiagnostics = () => {
  if (isPerfDiagEnabled()) {
    if (!active) { start(); push('info', 'diagnóstico activado'); }
  } else {
    stop();
  }
  notify();
};

/** Se llama una vez al arrancar la app. Sin modo prueba de anuncios ni interruptor manual, no hace nada. */
export const initPerfDiagnostics = () => {
  if (!isPerfDiagEnabled()) return;
  start();
  push('arranque', 'la app (WebView) se ha cargado', { detail: true });
};

/** Enciende o apaga el registro al momento, sin reiniciar. */
export const setPerfDiagEnabled = (enabled: boolean) => {
  try {
    if (enabled) localStorage.setItem(ON_KEY, '1');
    else localStorage.removeItem(ON_KEY);
  } catch {}
  syncPerfDiagnostics();
};

/** Copia local de los eventos de anuncios (ad_requested, ad_loaded, ad_shown...). */
export const diagAdEvent = (name: string, data?: Record<string, unknown>) => {
  if (!active) return;
  const extra = ['placement', 'stage', 'reason', 'code', 'message']
    .filter((k) => data && data[k] != null)
    .map((k) => `${k}=${String(data![k])}`)
    .join(' ');
  push('anuncio', extra ? `${name} ${extra}` : name, { detail: true });
  state.lastAdAt = Date.now();
  state.lastAdName = name;
  saveNow();
};

export const clearPerfDiag = () => {
  load();
  state = emptyState();
  try { localStorage.removeItem(LOG_KEY); } catch {}
  notify();
};

const pad = (n: number, l = 2) => String(n).padStart(l, '0');
const clock = (t: number) => {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const memoryLine = (): string => {
  const parts: string[] = [];
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
  const mb = (b: number) => Math.round(b / 1048576);
  if (m) parts.push(`JS ${mb(m.usedJSHeapSize)}/${mb(m.totalJSHeapSize)} MB (límite ${mb(m.jsHeapSizeLimit)})`);
  const dm = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (dm) parts.push(`RAM aprox. ${dm} GB`);
  return parts.length ? parts.join(' · ') : 'no disponible en este navegador';
};

const systemLine = (): string => {
  const ua = navigator.userAgent || '';
  const android = ua.match(/Android [\d.]+/)?.[0];
  const chrome = ua.match(/Chrome\/[\d.]+/)?.[0]?.replace('Chrome/', 'WebView/Chrome ');
  return [android, chrome, Capacitor.getPlatform()].filter(Boolean).join(' · ') || ua.slice(0, 80);
};

/** Resumen en texto, pensado para leerse en una captura de pantalla. */
export const getPerfDiagSummary = (extraLines: string[] = []): string => {
  load();
  const now = Date.now();
  const out: string[] = [];
  out.push(`DIAGNÓSTICO Mystic Garden · ${new Date(now).toLocaleDateString()} ${clock(now)}`);
  out.push(`Registro: ${active ? 'ACTIVO' : 'DESACTIVADO'}`);
  extraLines.forEach((l) => out.push(l));
  out.push(`Sistema: ${systemLine()}`);
  out.push(`Memoria: ${memoryLine()}`);
  const anim = runningAnimations();
  out.push(`Ahora: ${anim ?? '?'} animaciones en curso · ${document.getElementsByTagName('*').length} elementos`);
  out.push(
    state.lastAdAt
      ? `Último anuncio: ${state.lastAdName} hace ${Math.round((now - state.lastAdAt) / 1000)} s`
      : 'Último anuncio: ninguno registrado',
  );
  const counts = Object.entries(state.counts).map(([k, v]) => `${k} ${v}`).join(' · ');
  out.push(`Recuentos: ${counts || 'sin eventos'}`);
  out.push(`— Eventos (${state.entries.length}/${MAX_EVENTS}, el más reciente arriba) —`);
  for (let i = state.entries.length - 1; i >= 0; i--) {
    const e = state.entries[i];
    let line = `${clock(e.t)} ${e.type}`;
    if (e.n != null) {
      line += ` ×${e.n}`;
      if (e.max != null) line += ` máx ${e.max} ms`;
      if (e.n > 1 && e.tLast) line += ` (durante ${Math.round((e.tLast - e.t) / 100) / 10} s)`;
    }
    if (e.msg) line += ` ${e.msg}`;
    const tags: string[] = [];
    if (e.sinceAd != null) tags.push(`+${e.sinceAd} s tras anuncio`);
    if (e.mem != null) tags.push(`${e.mem} MB`);
    if (e.anim != null) tags.push(`${e.anim} anim`);
    if (tags.length) line += ` [${tags.join(' · ')}]`;
    out.push(line);
  }
  return out.join('\n');
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
/** Se actualiza cada vez que cambia el registro (solo lo usa el panel de Admin). */
export const usePerfDiagVersion = (): number => useSyncExternalStore(subscribe, () => version, () => 0);
