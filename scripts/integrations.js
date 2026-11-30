/**
 * Third-party integrations (GTM, Application Insights, LinkedIn Insight).
 * Snippets live here; IDs/keys come from authorable/config meta tags or
 * window.scotiaConfig (Cloud Manager / env injection) — never hardcode prod IDs.
 *
 * Config resolution order (first non-empty wins):
 * 1. window.scotiaConfig.{gtmId, appInsightsIKey, linkedInPartnerId}
 * 2. meta[name] from Franklin bulk metadata / page properties:
 *    - gtm-id / scotia-gtm-id
 *    - appinsights-ikey / scotia-appinsights-ikey
 *    - linkedin-partner-id / scotia-linkedin-partner-id
 *
 * Cloud Manager env vars (document for deploy pipelines):
 *   SCOTIA_GTM_ID, SCOTIA_APPINSIGHTS_IKEY, SCOTIA_LINKEDIN_PARTNER_ID
 * No-op when a value is absent (safe for local without CM vars).
 */
import { getMetadata, loadScript } from './aem.js';

function cfg(key, metaNames) {
  const fromWindow = window.scotiaConfig?.[key];
  if (fromWindow) return String(fromWindow).trim();
  const match = metaNames.map((name) => getMetadata(name)).find((v) => v);
  return match ? match.split(',')[0].trim() : '';
}

function loadGtm(id) {
  if (!id || window.google_tag_manager) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.append(s);
  // noscript iframe parity for non-JS is out of scope in EDS modules
}

function loadAppInsights(ikey) {
  if (!ikey || window.appInsights?.config?.instrumentationKey) return;
  // Classic MX pattern: config object first, then ai.0.js hydrates the queue
  window.appInsights = window.appInsights || {
    config: { instrumentationKey: ikey },
    queue: [],
    trackPageView(...args) { this.queue.push({ type: 'pageView', args }); },
  };
  window.appInsights.config = { ...window.appInsights.config, instrumentationKey: ikey };
  loadScript('https://az416426.vo.msecnd.net/scripts/a/ai.0.js').catch(() => {
    /* blocked by CSP / offline — safe no-op */
  });
}

function loadLinkedIn(partnerId) {
  /* eslint-disable no-underscore-dangle -- required by LinkedIn Insight Tag */
  if (!partnerId || window._linkedin_data_partner_ids) return;
  window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
  window._linkedin_data_partner_ids.push(partnerId);
  /* eslint-enable no-underscore-dangle */
  if (document.getElementById('linkedin-insight')) return;
  const s = document.createElement('script');
  s.id = 'linkedin-insight';
  s.async = true;
  s.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
  document.body.append(s);
}

export default function loadIntegrations() {
  const gtmId = cfg('gtmId', ['gtm-id', 'scotia-gtm-id']);
  const appInsightsIKey = cfg('appInsightsIKey', ['appinsights-ikey', 'scotia-appinsights-ikey']);
  const linkedInPartnerId = cfg('linkedInPartnerId', ['linkedin-partner-id', 'scotia-linkedin-partner-id']);

  if (gtmId) loadGtm(gtmId);
  if (appInsightsIKey) loadAppInsights(appInsightsIKey);
  if (linkedInPartnerId) loadLinkedIn(linkedInPartnerId);
}
