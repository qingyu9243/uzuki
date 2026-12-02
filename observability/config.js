// Public browser configuration only. Never put an API token here.
window.UZUKI_OBSERVABILITY = Object.freeze({
  enabled: true,
  collectorUrl: 'https://faro-collector-prod-us-west-0.grafana.net/collect/b2452b6a6fb2e80d1b38e4d94fa8abd8',
  allowedHosts: ['uzuki.studio', 'qingyu9243.github.io'],
  environment: 'production',
  samplingRate: 1, // 100% initially; lowering this also samples page-view counts.
  version: '2026-12-01'
});
