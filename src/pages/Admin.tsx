import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { AdminDashboard } from '@/components/AdminDashboard';
import { AuthPage } from '@/components/AuthPage';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { setLightMode, useLightMode } from '@/lib/lightMode';
import { ADMOB_DISABLED_FOR_TEST, isAdsTestMode, isRewardedAdAvailable, setAdsTestMode } from '@/lib/rewardedAds';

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

/** Modo ligero (diagnóstico): quita efectos decorativos solo en este dispositivo. Apagado por defecto. */
const LightModeToggle = () => {
  const on = useLightMode();
  return (
    <div className="px-4 pt-3">
      <Card className={`p-3 border-2 ${on ? 'border-emerald-500' : 'border-border'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">Modo ligero (diagnóstico): quita efectos decorativos</p>
            <p
              data-testid="light-mode-status"
              className={`text-sm font-bold ${on ? 'text-emerald-500' : 'text-muted-foreground'}`}
            >
              {on ? '🟢 ACTIVO' : '⚪ DESACTIVADO'}
            </p>
            <p className="text-muted-foreground text-xs">
              Sin partículas, confeti, animaciones continuas, sombras ni desenfoques. Solo en este móvil; se aplica al momento.
            </p>
          </div>
          <Button size="sm" variant={on ? 'default' : 'outline'} onClick={() => setLightMode(!on)}>
            {on ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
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
      <AdminDashboard onBack={() => navigate('/')} />
    </>
  );
};

export default Admin;
