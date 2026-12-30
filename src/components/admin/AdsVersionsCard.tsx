import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type PeriodHours = 24 | 168;
type AdMode = 'prueba' | 'reales' | 'sin dato';

interface VersionStats {
  version: string;
  devices: number;
  percent: number;
}

interface AdStats {
  version: string;
  mode: AdMode;
  requested: number;
  loaded: number;
  shown: number;
  rewarded: number;
  failed: number;
  dismissed_early: number;
  devices: number;
  shown_over_requested: number | null;
  rewards_over_shown: number | null;
}

interface FailureStats {
  version: string;
  stage: string;
  message: string;
  failures: number;
}

interface AdminAdsStats {
  period_hours: PeriodHours;
  since: string;
  versions: VersionStats[];
  ads: AdStats[];
  top_failures: FailureStats[];
  generated_at: string;
}

const numberFormatter = new Intl.NumberFormat('es-ES');
const formatNumber = (value: number) => numberFormatter.format(value);
const formatPercent = (value: number | null) => value === null ? '—' : `${value.toFixed(1)}%`;
const formatVersion = (version: string) => version === 'sin versión / antigua'
  ? 'Sin versión / antigua'
  : `Versión ${version}`;
const MODE_LABELS: Record<AdMode, string> = {
  prueba: 'De prueba',
  reales: 'Reales',
  'sin dato': 'Sin dato',
};

const Metric = ({ label, value }: { label: string; value: number }) => (
  <div className="rounded-md bg-background p-2">
    <dt className="text-[11px] text-muted-foreground">{label}</dt>
    <dd className="text-lg font-bold">{formatNumber(value)}</dd>
  </div>
);

const EmptyText = ({ children }: { children: string }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
);

export const AdsVersionsCard = () => {
  const [hours, setHours] = useState<PeriodHours>(24);
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['admin-ads-version-stats', hours],
    queryFn: async () => {
      const { data: result, error: rpcError } = await supabase.rpc('admin_ads_version_stats', {
        p_hours: hours,
      });
      if (rpcError) throw rpcError;
      return result as unknown as AdminAdsStats;
    },
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30_000,
  });

  const totalDevices = data?.versions.reduce((sum, row) => sum + row.devices, 0) ?? 0;

  return (
    <div className="px-4 pt-3" data-testid="ads-versions-card">
      <Card className="p-4 border-2 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Anuncios y versiones</h2>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Totales del periodo, sin identificadores de dispositivos ni usuarios.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={String(hours)}
              onValueChange={(value) => setHours(Number(value) as PeriodHours)}
            >
              <SelectTrigger className="w-[130px]" aria-label="Periodo de anuncios y versiones">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24">24 horas</SelectItem>
                <SelectItem value="168">7 días</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`w-4 h-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} />
              {isFetching ? 'Actualizando…' : 'Actualizar'}
            </Button>
          </div>
        </div>

        {isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">Cargando datos…</p>
        ) : error ? (
          <div role="alert" className="space-y-2">
            <p className="text-sm text-destructive">
              No se pudieron cargar los datos. Comprueba tu sesión de administrador.
            </p>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>Reintentar</Button>
          </div>
        ) : data ? (
          <div className="space-y-5" data-testid="ads-versions-content">
            <section aria-label="Versiones activas" className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Versiones activas</h3>
                <p className="text-xs text-muted-foreground">{formatNumber(totalDevices)} móviles</p>
              </div>
              {data.versions.length === 0 ? (
                <EmptyText>No hay eventos de menú en este periodo.</EmptyText>
              ) : (
                <div className="space-y-2">
                  {data.versions.map((row) => (
                    <div
                      key={row.version}
                      data-testid="ads-version-row"
                      className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium break-words">{formatVersion(row.version)}</p>
                        <p className="text-xs text-muted-foreground">{formatNumber(row.devices)} móviles</p>
                      </div>
                      <p className="text-lg font-bold shrink-0">{formatPercent(row.percent)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section aria-label="Anuncios por versión y modo" className="space-y-2">
              <h3 className="font-semibold">Anuncios por versión y modo</h3>
              {data.ads.length === 0 ? (
                <EmptyText>No hay eventos de anuncios en este periodo.</EmptyText>
              ) : (
                <div className="space-y-3">
                  {data.ads.map((row) => (
                    <article
                      key={`${row.version}-${row.mode}`}
                      data-testid="ads-stats-row"
                      className="rounded-lg border p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium break-words">{formatVersion(row.version)}</p>
                        <span className="text-xs font-semibold rounded-full bg-muted px-2 py-1">
                          {MODE_LABELS[row.mode]}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatNumber(row.devices)} móviles · Vistos / pedidos: {formatPercent(row.shown_over_requested)} · Premios / vistos: {formatPercent(row.rewards_over_shown)}
                      </p>
                      <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3 text-center">
                        <Metric label="Pedidos" value={row.requested} />
                        <Metric label="Cargados" value={row.loaded} />
                        <Metric label="Vistos" value={row.shown} />
                        <Metric label="Premios" value={row.rewarded} />
                        <Metric label="Fallos" value={row.failed} />
                        <Metric label="Salida antes" value={row.dismissed_early} />
                      </dl>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section aria-label="Top de fallos" className="space-y-2">
              <h3 className="font-semibold">Top de fallos</h3>
              {data.top_failures.length === 0 ? (
                <EmptyText>No hay fallos de anuncios en este periodo.</EmptyText>
              ) : (
                <div className="space-y-2">
                  {data.top_failures.map((row, index) => (
                    <div
                      key={`${row.version}-${row.stage}-${row.message}`}
                      data-testid="ads-failure-row"
                      className="rounded-lg bg-muted/50 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium break-words">{index + 1}. {row.stage}</p>
                        <span className="font-bold shrink-0">{formatNumber(row.failures)}</span>
                      </div>
                      <p className="text-sm break-words mt-1">{row.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatVersion(row.version)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <p data-testid="ads-versions-updated" className="text-xs text-muted-foreground">
              Datos actualizados: {new Date(data.generated_at).toLocaleString('es-ES')}
            </p>
          </div>
        ) : null}
      </Card>
    </div>
  );
};
