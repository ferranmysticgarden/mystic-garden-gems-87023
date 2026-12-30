import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { AdminDashboard } from '@/components/AdminDashboard';
import { AuthPage } from '@/components/AuthPage';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getLightModeReason, setLightMode, useLightMode, useLightModeReason } from '@/lib/lightMode';
import { clearPerfDiag, getPerfDiagSummary, isPerfDiagAuto, isPerfDiagEnabled, isPerfDiagManual, setPerfDiagEnabled, syncPerfDiagnostics, usePerfDiagVersion } from '@/lib/perfDiagnostics';
import { ADMOB_DISABLED_FOR_TEST, isAdsTestMode, isRewardedAdAvailable, setAdsTestMode } from '@/lib/rewardedAds';
import { AdsVersionsCard } from '@/components/admin/AdsVersionsCard';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { isHomeScreenTestOn, setHomeScreenTest } from '@/lib/homeScreenFlag';

/** Activa anuncios de PRUEBA de Google solo en este dispositivo (para no generar tráfico inválido). */
const AdsTestModeToggle = () => {
  const [on, setOn] = useState(isAdsTestMode());
  const adsOff = ADMOB_DISABLED_FOR_TEST;
  const pluginReady = isRewardedAdAvailable();
  return (
    <div className="px-4 pt-3">
      <Card className={`p-3 border-2 ${on ? 'border-emerald-500' : 'border-destructive'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">Anuncios de prueba en este móvil</p>
            <p
              data-testid="ads-test-mode-status"
              className={`text-sm font-bold ${on ? 'text-emerald-500' : 'text-destructive'}`}
            >
              {on ? '🟢 MODO PRUEBA ACTIVO en este móvil' : '🔴 MODO PRUEBA DESACTIVADO: anuncios REALES'}
            </p>
            <p className="text-muted-foreground text-xs">
              {on
                ? 'Todos los vídeos de este móvil usan el bloque de prueba de Google ("Test Ad").'
                : 'No toques los botones de vídeo en este móvil hasta activarlo.'}
            </p>
          </div>
          <Button
            size="sm"
            variant={on ? 'default' : 'outline'}
            onClick={() => {
              const next = !on;
              setAdsTestMode(next);
              setOn(isAdsTestMode());
              syncPerfDiagnostics();
            }}
          >
            {on ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
        <p data-testid="ads-general-status" className="text-xs text-muted-foreground mt-2">
          {adsOff
            ? 'Anuncios APAGADOS en esta versión (interruptor general).'
            : pluginReady
              ? 'Anuncios encendidos y disponibles en este móvil.'
              : 'Anuncios encendidos, pero no disponibles aquí (web o versión sin AdMob).'}
          {' '}El ajuste vale desde el siguiente vídeo, sin reiniciar.
        </p>
      </Card>
    </div>
  );
};

/** Modo ligero: automático tras el primer vídeo; este interruptor lo FUERZA siempre en este móvil (para comparar). */
const LIGHT_REASON_TEXT: Record<string, string> = {
  off: '⚪ DESACTIVADO (se activará solo al pulsar el primer vídeo)',
  manual: '🟢 ACTIVO · motivo: MANUAL (forzado aquí)',
  auto: '🟢 ACTIVO · motivo: AUTOMÁTICO (ya se iniciaron los anuncios en esta sesión)',
  'manual+auto': '🟢 ACTIVO · motivo: MANUAL (forzado aquí) + AUTOMÁTICO (anuncios iniciados)',
};
const LightModeToggle = () => {
  const on = useLightMode();
  const reason = useLightModeReason();
  const forced = reason === 'manual' || reason === 'manual+auto';
  return (
    <div className="px-4 pt-3">
      <Card className={`p-3 border-2 ${on ? 'border-emerald-500' : 'border-border'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">Forzar modo ligero (diagnóstico): quita efectos decorativos</p>
            <p
              data-testid="light-mode-status"
              className={`text-sm font-bold ${on ? 'text-emerald-500' : 'text-muted-foreground'}`}
            >
              {LIGHT_REASON_TEXT[reason]}
            </p>
            <p className="text-muted-foreground text-xs">
              Sin partículas, confeti, animaciones continuas, sombras, desenfoques ni destello del tablero. El automático dura hasta cerrar la app del todo; forzarlo lo deja siempre en este móvil.
            </p>
          </div>
          <Button size="sm" variant={forced ? 'default' : 'outline'} onClick={() => setLightMode(!forced)}>
            {forced ? 'Dejar de forzar' : 'Forzar'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

/** Nueva pantalla de inicio: prueba SOLO en este dispositivo. Apagada por defecto. */
const HomeScreenTestToggle = () => {
  const [on, setOn] = useState(() => isHomeScreenTestOn());
  const forAll = FEATURE_FLAGS.homeScreen;
  return (
    <div className="px-4 pt-3">
      <Card className={`p-3 border-2 ${on || forAll ? 'border-emerald-500' : 'border-border'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">Nueva pantalla de inicio (prueba)</p>
            <p
              data-testid="home-screen-status"
              className={`text-sm font-bold ${on || forAll ? 'text-emerald-500' : 'text-muted-foreground'}`}
            >
              {forAll
                ? '🟢 ACTIVA para todos (en el código)'
                : on
                ? '🟢 ACTIVA solo en este dispositivo'
                : '⚪ DESACTIVADA (se ve el mapa al abrir, como siempre)'}
            </p>
            <p className="text-muted-foreground text-xs">
              Solo cambia este dispositivo. Al volver al juego verás la pantalla de inicio antes del mapa.
            </p>
          </div>
          <Button
            size="sm"
            variant={on ? 'default' : 'outline'}
            disabled={forAll}
            onClick={() => { setHomeScreenTest(!on); setOn(!on); }}
          >
            {on ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

/** Diagnóstico de rendimiento: registro local (sin red) de pausas, errores y eventos de anuncios. Apagado por defecto. */
const PerfDiagPanel = () => {
  usePerfDiagVersion();
  const light = useLightMode();
  const [, setTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const on = isPerfDiagEnabled();
  const manual = isPerfDiagManual();
  const auto = isPerfDiagAuto();
  const text = getPerfDiagSummary([
    `Modo ligero: ${light ? 'SÍ' : 'NO'} (${getLightModeReason()}) · Anuncios de prueba: ${isAdsTestMode() ? 'SÍ' : 'NO'}`,
  ]);
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {}
    }
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="px-4 pt-3">
      <Card className={`p-3 border-2 ${on ? 'border-emerald-500' : 'border-border'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">Diagnóstico de rendimiento</p>
            <p
              data-testid="perf-diag-status"
              className={`text-sm font-bold ${on ? 'text-emerald-500' : 'text-muted-foreground'}`}
            >
              {!on
                ? '⚪ DESACTIVADO'
                : auto
                  ? `🟢 ACTIVO · AUTOMÁTICO (anuncios de prueba activos)${manual ? ' + manual' : ''}`
                  : '🟢 ACTIVO · manual'}
            </p>
            <p className="text-muted-foreground text-xs">
              Se enciende solo en el móvil con "Anuncios de prueba" activado. Guarda en este móvil los últimos 100 eventos (pausas, errores, anuncios). No envía nada a ningún sitio.
            </p>
          </div>
          <Button size="sm" variant={manual ? 'default' : 'outline'} onClick={() => setPerfDiagEnabled(!manual)}>
            {manual ? 'Quitar manual' : auto ? 'Fijar manual' : 'Activar'}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <Button size="sm" variant="outline" onClick={() => setTick((t) => t + 1)}>Actualizar</Button>
          <Button size="sm" variant="outline" onClick={copy}>{copied ? 'Copiado ✓' : 'Copiar'}</Button>
          <Button size="sm" variant="outline" onClick={() => clearPerfDiag()}>Borrar</Button>
        </div>
        <pre
          data-testid="perf-diag-summary"
          className="mt-3 p-2 rounded bg-muted text-foreground text-[11px] leading-snug whitespace-pre-wrap break-words max-h-[70vh] overflow-auto"
        >
          {text}
        </pre>
      </Card>
    </div>
  );
};

const Admin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [validating, setValidating] = useState(false);
  const isSecretAccess = searchParams.get('secret') === '1';
  const isPasswordRecovery =
    location.hash.includes('type=recovery') ||
    searchParams.get('type') === 'recovery' ||
    (typeof window !== 'undefined' && window.location.hash.includes('type=recovery'));

  useEffect(() => {
    const validateAdmin = async () => {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      setValidating(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setIsAdmin(false);
          return;
        }

        // Server-side admin validation via Edge Function
        const response = await supabase.functions.invoke('admin-validate', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.error) {
          console.error('Admin validation error:', response.error);
          setIsAdmin(false);
          return;
        }

        setIsAdmin(response.data?.isAdmin === true);
      } catch (error) {
        console.error('Admin validation failed:', error);
        setIsAdmin(false);
      } finally {
        setValidating(false);
      }
    };

    if (!loading) {
      validateAdmin();
    }
  }, [user, loading]);

  if (isPasswordRecovery) {
    return <AuthPage onAuthSuccess={() => setIsAdmin(null)} onBack={() => navigate('/')} backLabel="Volver al menú principal" mode="admin" />;
  }

  if (loading || validating || isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={() => {}} onBack={() => navigate('/')} backLabel="Volver al menú principal" mode="admin" />;
  }

  if (!isAdmin && isSecretAccess) {
    return <AuthPage onAuthSuccess={() => setIsAdmin(null)} onBack={() => navigate('/')} backLabel="Volver al menú principal" mode="admin" />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <div>
            <h1 className="text-2xl font-bold mb-2">Sin acceso al panel admin</h1>
            <p className="text-muted-foreground">
              Tu cuenta actual no tiene permisos de administrador. Inicia sesión con tu cuenta admin o vuelve al juego.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate('/')}>Volver al menú principal</Button>
            <Button
              variant="outline"
              onClick={async () => {
                await supabase.auth.signOut();
                setIsAdmin(null);
              }}
            >
              Cambiar de cuenta
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <>
      <AdsTestModeToggle />
      <LightModeToggle />
      <PerfDiagPanel />
      <HomeScreenTestToggle />
      <AdsVersionsCard />
      <AdminDashboard onBack={() => navigate('/')} />
    </>
  );
};

export default Admin;
