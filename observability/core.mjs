// Shared contract: add bounded event/metric names here as the product grows.
export const EVENTS = new Set(['page_view', 'design_saved', 'design_exported', 'design_bag_added', 'operation_failed', 'outbound_click', 'workshop_click']);
export const METRICS = new Set(['design_export_duration_ms']);
const PAGES = new Set(['index.html', 'bracelet.html', 'bouquet.html', 'crystals.html', 'crystals-en.html']);
export function pageName(path) {
  return PAGES.has(path.split('/').pop()) ? path.split('/').pop() : path.endsWith('/') ? 'index.html' : 'other';
}
export function canStart(config, location, navigator) {
  return config.enabled === true && /^https:\/\//.test(config.collectorUrl || '') &&
    config.allowedHosts?.includes(location.hostname) && navigator.doNotTrack !== '1' && navigator.globalPrivacyControl !== true;
}
export function attributes(input = {}) {
  const output = {};
  for (const [key, allowed] of Object.entries({studio:['bracelet','bouquet','homepage'], operation:['save','export','bag'], reason:['storage','export'], destination:['etsy','external','workshops'], source:['direct','internal','search','social','external']})) {
    if (allowed.includes(input[key])) output[key] = input[key];
  }
  return output;
}
export function createTelemetry(api, page, clock = () => Date.now()) {
  const send = fn => { try { fn(); } catch { /* Monitoring must never break the studio. */ } };
  return Object.freeze({
    event(name, input) {
      if (EVENTS.has(name)) send(() => api.pushEvent(name, {page, ...attributes(input)}, 'uzuki', {skipDedupe:true}));
    },
    metric(name, value, input) {
      if (METRICS.has(name) && Number.isFinite(value) && value >= 0 && value <= 3600000)
        send(() => api.pushMeasurement({type:name, values:{value}}, {context:{page,...attributes(input)},skipDedupe:true}));
    },
    startTimer() { const start = clock(); return () => Math.max(0, clock() - start); }
  });
}
// Retain URL origins/paths for debugging, never credentials, queries or fragments.
export function redactString(value) {
  return value.replace(/https?:\/\/[^\s<>"')]+/gi, raw => {
    try { const url = new URL(raw); return url.origin + url.pathname; } catch { return '[url]'; }
  }).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]').slice(0, 1000);
}
export function referrerSource(referrer, origin) {
  if (!referrer) return 'direct';
  try {
    const url = new URL(referrer);
    if (url.origin === origin) return 'internal';
    if (/(^|\.)(google\.[a-z.]+|bing.com|baidu.com|duckduckgo.com|yahoo.com)$/.test(url.hostname)) return 'search';
    if (/(^|\.)(instagram.com|facebook.com|pinterest.com|t.co|xiaohongshu.com)$/.test(url.hostname)) return 'social';
  } catch { return 'direct'; }
  return 'external';
}
function scrub(value) {
  if (typeof value === 'string') return redactString(value);
  if (Array.isArray(value)) return value.filter(item => !item?.key || !/user.?agent|^user[._]|request\.body|response\.body/i.test(item.key)).map(scrub);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !/^(user|userAgent|user_agent|user\.agent|user_agent\.original|browser\.userAgent|http\.request\.body|http\.response\.body)$/i.test(key))
    .map(([key, item]) => [key, scrub(item)]));
  return value;
}
export function privacyFilter(item) {
  const clean = scrub(item);
  if (clean.meta?.page) clean.meta.page = {id:pageName(new URL(clean.meta.page.url || 'https://unknown/').pathname), url:redactString(clean.meta.page.url || '')};
  // Error text may contain arbitrary user input; retain type, stack and fixed category.
  if (clean.type === 'exception') {
    clean.payload.value = 'Browser exception (message redacted)';
    delete clean.payload.context;
    delete clean.payload.originalError;
  }
  return clean;
}
