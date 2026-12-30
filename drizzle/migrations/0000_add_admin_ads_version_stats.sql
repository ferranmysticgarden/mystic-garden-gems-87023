CREATE OR REPLACE FUNCTION public.admin_ads_version_stats(p_hours integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_id uuid;
  v_since timestamptz;
  v_result jsonb;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL OR NOT public.has_role(v_user_id, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Admin role required' USING ERRCODE = '42501';
  END IF;

  IF p_hours IS NULL OR p_hours NOT IN (24, 168) THEN
    RAISE EXCEPTION 'Period must be 24 or 168 hours' USING ERRCODE = '22023';
  END IF;

  v_since := now() - make_interval(hours => p_hours);

  WITH filtered_events AS MATERIALIZED (
    SELECT event_name, device_id, event_data
    FROM public.app_events
    WHERE created_at >= v_since
      AND (
        event_name = 'menu_visible'
        OR event_name IN (
          'ad_requested',
          'ad_loaded',
          'ad_shown',
          'ad_rewarded',
          'ad_failed',
          'ad_dismissed_early'
        )
      )
  ),
  version_rows AS (
    SELECT
      COALESCE(NULLIF(event_data->>'app_build', ''), 'sin versión / antigua') AS version,
      COUNT(DISTINCT device_id)::integer AS devices
    FROM filtered_events
    WHERE event_name = 'menu_visible'
    GROUP BY 1
  ),
  version_with_percent AS (
    SELECT
      version,
      devices,
      CASE
        WHEN SUM(devices) OVER () > 0
          THEN ROUND((devices * 100.0 / SUM(devices) OVER ())::numeric, 1)
        ELSE 0::numeric
      END AS percent
    FROM version_rows
  ),
  ad_rows AS (
    SELECT
      COALESCE(NULLIF(event_data->>'app_build', ''), 'sin versión / antigua') AS version,
      CASE
        WHEN lower(event_data->>'test_mode') = 'true' THEN 'prueba'
        WHEN lower(event_data->>'test_mode') = 'false' THEN 'reales'
        ELSE 'sin dato'
      END AS mode,
      COUNT(*) FILTER (WHERE event_name = 'ad_requested')::integer AS requested,
      COUNT(*) FILTER (WHERE event_name = 'ad_loaded')::integer AS loaded,
      COUNT(*) FILTER (WHERE event_name = 'ad_shown')::integer AS shown,
      COUNT(*) FILTER (WHERE event_name = 'ad_rewarded')::integer AS rewarded,
      COUNT(*) FILTER (WHERE event_name = 'ad_failed')::integer AS failed,
      COUNT(*) FILTER (WHERE event_name = 'ad_dismissed_early')::integer AS dismissed_early,
      COUNT(DISTINCT device_id)::integer AS devices
    FROM filtered_events
    WHERE event_name IN (
      'ad_requested',
      'ad_loaded',
      'ad_shown',
      'ad_rewarded',
      'ad_failed',
      'ad_dismissed_early'
    )
    GROUP BY 1, 2
  ),
  failure_rows AS (
    SELECT
      COALESCE(NULLIF(event_data->>'app_build', ''), 'sin versión / antigua') AS version,
      COALESCE(NULLIF(event_data->>'stage', ''), 'sin etapa') AS stage,
      left(COALESCE(NULLIF(event_data->>'message', ''), 'sin mensaje'), 60) AS message,
      COUNT(*)::integer AS failures
    FROM filtered_events
    WHERE event_name = 'ad_failed'
    GROUP BY 1, 2, 3
    ORDER BY failures DESC, version, stage, message
    LIMIT 5
  )
  SELECT jsonb_build_object(
    'period_hours', p_hours,
    'since', v_since,
    'versions', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'version', version,
          'devices', devices,
          'percent', percent
        )
        ORDER BY devices DESC, version
      )
      FROM version_with_percent
    ), '[]'::jsonb),
    'ads', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'version', version,
          'mode', mode,
          'requested', requested,
          'loaded', loaded,
          'shown', shown,
          'rewarded', rewarded,
          'failed', failed,
          'dismissed_early', dismissed_early,
          'devices', devices,
          'shown_over_requested', CASE
            WHEN requested > 0 THEN ROUND((shown * 100.0 / requested)::numeric, 1)
            ELSE NULL
          END,
          'rewards_over_shown', CASE
            WHEN shown > 0 THEN ROUND((rewarded * 100.0 / shown)::numeric, 1)
            ELSE NULL
          END
        )
        ORDER BY version, mode
      )
      FROM ad_rows
    ), '[]'::jsonb),
    'top_failures', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'version', version,
          'stage', stage,
          'message', message,
          'failures', failures
        )
        ORDER BY failures DESC, version, stage, message
      )
      FROM failure_rows
    ), '[]'::jsonb),
    'generated_at', now()
  ) INTO v_result;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_ads_version_stats(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_ads_version_stats(integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_ads_version_stats(integer) TO authenticated;