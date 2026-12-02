# Uzuki observability

First version: public browser → Grafana Faro hosted collector → Grafana Cloud
Frontend Observability, Loki logs and OTel traces. No always-on server is needed.
Faro uses OpenTelemetry for fetch/XHR tracing; its browser events and measurements
use Faro's protocol, not native OTLP Metrics. Future backend OTel SDKs can export
through an authenticated server-side Collector to the same Grafana stack.

## Activate the free plan

1. Create a [Grafana Cloud Free account](https://grafana.com/auth/sign-up/create-user/).
   Keep the stack on Free; do not upgrade to a paid plan. Verify the stack plan
   after any introductory trial. As checked on 2026-12-01, the
   [pricing page](https://grafana.com/pricing/) lists 50,000 frontend sessions/month,
   10,000 active metric series and 50 GB/month each for logs and traces; general
   metrics/logs/traces retention is 14 days. Check your portal for actual quotas
   and Frontend Observability retention. These are shared stack allowances.
2. Open **Frontend → Frontend Apps → Create new**. App name: `uzuki-web`.
   Configure the allowed origins `https://uzuki.studio` and
   `https://qingyu9243.github.io` (origins have no `/uzuki/` path).
   GitHub Pages currently redirects to the custom domain `uzuki.studio`.
3. Copy the public collector URL from **Web SDK Configuration**. In `config.js`,
   fill `collectorUrl`, verify `allowedHosts`, then set `enabled: true`.
   This URL is intentionally public. Never insert Grafana API tokens, OTLP
   authorization headers or service-account secrets into browser code.
4. Run `npm ci && npm run build && npm test`. Commit the changes and push to
   `main` when ready to deploy via the existing GitHub Pages workflow.
5. Visit the live website, save a bracelet and a bouquet, and add a bouquet to
   the bag. In Frontend Apps, check sessions, errors and Web Vitals. In Explore,
   select the frontend Loki datasource and start with `{service_name="uzuki-web"}`.
6. Import `dashboard.json` through **Dashboards → New → Import** and choose that
   Loki datasource (`grafanacloud-pluckyfern795-logs` in the current stack).
   A live measurement confirms indexed labels `service_name`,
   `deployment_environment_name` and `kind`; the body uses logfmt, with
   `type=web-vitals`, `lcp`, `time_to_first_byte`, `page_id` and `session_id`.
   `app_name` exists in the body but is not an indexed label. The dashboard
   now uses the verified index labels. Business-event and custom measurement
   fields still need checking against their respective live records. The
   dashboard JSON is prepared locally; importing it into Cloud is a separate step.


Official [frontend setup instructions](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-applications/frontend-observability/get-started/instrument-javascript/).

## Signals and meaning

| Signal | When | Dimensions |
|---|---|---|
| `page_view` | Once per page load | Fixed page name, source category |
| `design_saved` | Browser storage write succeeds | Studio |
| `design_exported` | PNG blob created and download triggered | Bracelet studio |
| `design_bag_added` | Bag write succeeds | Bouquet studio |
| `operation_failed` | Save, export or bag write fails | Studio, operation, fixed reason |
| `outbound_click` | External HTTP link clicked | Etsy or external |
| `workshop_click` | Workshop anchor clicked | Workshops |
| `design_export_duration_ms` | Successful PNG generation | Bracelet studio; milliseconds |
| Web Vitals/navigation timings | Automatically when browser supports them | Page, browser |
| Browser exceptions | Uncaught errors/rejections | Error type, stack location |
| OTel spans | Fetch/XHR calls | Sanitized request URL, timing |

`design_exported` means a download was triggered, not that the user kept the file.
Sessions use Faro's anonymous persistent session identifier across page loads;
they are not unique people or reliable long-term UV counts. Browser storage may
be unavailable, sessions may rotate, and blocked scripts/DNT/GPC reduce coverage.
The source is only direct/internal/search/social/external; no UTM attribution.
The actions panel shows independent counts, not an ordered conversion funnel.
Web Vitals can arrive on page hide, and unsupported metrics will be absent.
A static site has no backend service spans; fetch/XHR spans appear only when the
page actually makes those calls. Use Frontend Observability for Core Web Vitals
and trace drilldowns; the custom dashboard also covers traffic/actions/export
timing and p75 LCP, INP, CLS and TTFB by page. Initial traffic includes our
Chrome Headless validation sessions. A single test LCP is not a representative
measurement of real-user performance. INP requires qualifying interactions;
other Web Vitals may only arrive when the page becomes hidden.

## Extend without changing the provider integration

Register the new metric name in `METRICS` in `core.mjs`, add allowed dimensions
in `attributes`, then emit at the actual outcome:

```js
window.uzukiTelemetry?.event('design_saved', {studio:'bracelet'});
window.uzukiTelemetry?.metric('design_export_duration_ms', 123, {studio:'bracelet'});
```

Unknown event/metric names, unknown attributes and invalid numbers are discarded.
Use stable names and bounded categories; never use design names, card text,
search terms, URLs, user IDs or product IDs as metric dimensions. Add the query
and dashboard panel with the metric. Faro measurements are queried from Loki;
add server-side OTel Metrics when you need PromQL counters and histograms.

## Privacy and usage

Collection is enabled for `uzuki.studio` and `qingyu9243.github.io` using the configured public
collector URL and limited to configured hostnames. DNT and GPC
prevent initialization. Console capture, replay, DOM click-text capture, user
identity and geolocation are not enabled. Only known business attributes pass
our public API. Before export, URL queries/fragments/credentials and user metadata
are removed; exception messages are replaced with a fixed string while preserving
type and stack location. URLs still retain origin/path. Grafana receives network
metadata such as IP at ingestion; this is not a guarantee of anonymous data or a
substitute for the site's privacy notice.

Start at `samplingRate: 1` for useful low-volume traffic counts. Lowering it drops
whole sessions across all signals, including page views, so charts become sampled
counts. Use the Cloud usage page to watch monthly session/log/trace quotas. There
is no client-side global monthly budget enforcement; a public collector can also
receive unwanted traffic. Configure allowed origins, stay on Free, and set
`enabled: false` to stop the SDK on subsequent page loads if needed.

## Verify and maintain

- `npm test`: application regressions, configuration gates, attribute contract,
  URL/error redaction and page coverage.
- `npx playwright install chromium`, then `npm run test:browser`: real SDK against
  a mocked collector, including page views, saves, storage failures, measurement,
  exception, OTel span and disabled-mode behavior. No Grafana account required.
- macOS with installed Chrome: `CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:browser`.
- `npm run build`: produces the checked-in browser bundle and `dist/` containing
  only public site assets. Rebuild after editing `browser.js` or `core.mjs`.
  The bundle includes dependency license notices in `assets/observability-NOTICES.txt`.
- CI rebuilds/tests before deploying `dist/`; tooling and `node_modules` are not
  published. Local HTML remains buildless with the committed browser bundle.
- Increase `version` in `config.js` for releases to correlate performance changes.

After live activation, an initial alert can use the exceptions panel query over
5 minutes: more than 5 exceptions for 5 minutes. Create it in Grafana Alerting
with your chosen contact point and explicitly choose how to handle No Data.
No notification channel or alert has been enabled by this repository.
