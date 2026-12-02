import { initializeFaro, ErrorsInstrumentation, WebVitalsInstrumentation, SessionInstrumentation, ViewInstrumentation, PerformanceInstrumentation } from '@grafana/faro-web-sdk';
import { TracingInstrumentation } from '@grafana/faro-web-tracing';
import {canStart, createTelemetry, pageName, privacyFilter, referrerSource} from './core.mjs';

const noop = Object.freeze({event(){}, metric(){}, startTimer(){return () => 0;}});
window.uzukiTelemetry = noop;
const config = window.UZUKI_OBSERVABILITY || {};
if (canStart(config, window.location, window.navigator)) {
  try {
    const faro = initializeFaro({
      url:config.collectorUrl,
      app:{name:'uzuki-web', version:config.version || 'dev', environment:config.environment || 'production'},
      preventGlobalExposure:true,
      // Deliberately exclude console, DOM action text, frustration and replay capture.
      instrumentations:[new ErrorsInstrumentation(), new WebVitalsInstrumentation(), new SessionInstrumentation(), new ViewInstrumentation(), new PerformanceInstrumentation(), new TracingInstrumentation({instrumentationOptions:{propagateTraceHeaderCorsUrls:[]}})],
      sessionTracking:{enabled:true, persistent:true, samplingRate:Number.isFinite(config.samplingRate) ? Math.max(0, Math.min(1, config.samplingRate)) : 1},
      trackResources:false,
      trackGeolocation:false,
      beforeSend:privacyFilter,
      batching:{enabled:true, sendTimeout:1000, itemLimit:30}
    });
    const page = pageName(location.pathname);
    const telemetry = createTelemetry(faro.api, page);
    window.uzukiTelemetry = telemetry;
    // Only a category is sent; no referring URL or query parameters.
    telemetry.event('page_view', {source:referrerSource(document.referrer, location.origin)});
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      const url = new URL(link.href, location.href);
      if (!/^https?:$/.test(url.protocol)) return;
      if (url.origin === location.origin && url.hash === '#workshops') telemetry.event('workshop_click', {destination:'workshops'});
      else if (url.origin !== location.origin) telemetry.event('outbound_click', {destination:/(^|\.)etsy\.com$/.test(url.hostname) ? 'etsy' : 'external'});
    });
  } catch { /* Disabled or unavailable telemetry never blocks the page. */ }
}
