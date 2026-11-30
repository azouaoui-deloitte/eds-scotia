/**
 * Authorable head polish:
 * - google-site-verification-2 → second verification meta
 * - content-language / lang
 * - link[rel=canonical] from meta canonical
 * - JSON-LD: ensure one application/ld+json per authored jsonLdBlocks entry
 *   (client fallback when AEM HTL already emitted them — deduped)
 */
import { getMetadata } from './aem.js';

function ensureMeta(name, content, attr = 'name') {
  if (!content) return;
  const existing = [...document.head.querySelectorAll(`meta[${attr}="${name}"]`)]
    .map((m) => m.content);
  if (existing.includes(content)) return;
  const meta = document.createElement('meta');
  meta.setAttribute(attr, name);
  meta.content = content;
  document.head.append(meta);
}

function ensureCanonical(url) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = url;
  const hreflang = getMetadata('content-language') || getMetadata('og:locale');
  if (hreflang && !link.getAttribute('hreflang')) {
    link.setAttribute('hreflang', hreflang.toLowerCase());
  }
}

function normalizeJsonLd(raw) {
  if (!raw || !String(raw).trim()) return null;
  const text = String(raw).trim();
  try {
    return JSON.stringify(JSON.parse(text));
  } catch {
    return text;
  }
}

function existingJsonLdFingerprints() {
  return new Set(
    [...document.head.querySelectorAll('script[type="application/ld+json"]')]
      .map((s) => normalizeJsonLd(s.textContent))
      .filter(Boolean),
  );
}

function appendJsonLd(raw, seen) {
  const normalized = normalizeJsonLd(raw);
  if (!normalized || seen.has(normalized)) return;
  seen.add(normalized);
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = String(raw).trim();
  document.head.append(script);
}

/**
 * Load jsonLdBlocks from page jcr:content (author / proxy with auth).
 * No-op on publish EDS when the endpoint is unavailable.
 */
async function loadJsonLdBlocksFromPage() {
  try {
    const path = `${window.location.pathname.replace(/\.html$/, '')}/jcr:content.json`;
    const res = await fetch(path, { credentials: 'same-origin' });
    if (!res.ok) return [];
    const data = await res.json();
    const blocks = data.jsonLdBlocks;
    if (!blocks) return [];
    return Array.isArray(blocks) ? blocks : [blocks];
  } catch {
    return [];
  }
}

async function ensureJsonLdScripts() {
  const seen = existingJsonLdFingerprints();
  const legacy = getMetadata('json-ld');
  if (legacy) appendJsonLd(legacy, seen);

  const blocks = await loadJsonLdBlocksFromPage();
  blocks.forEach((b) => appendJsonLd(b, seen));
}

export default function applyPageMeta() {
  const verification2 = getMetadata('google-site-verification-2');
  if (verification2) {
    ensureMeta('google-site-verification', verification2.split(',')[0].trim());
  }

  const lang = (getMetadata('content-language') || getMetadata('og:locale') || '').trim();
  if (lang) {
    document.documentElement.lang = lang.replace('_', '-');
    if (!document.head.querySelector('meta[http-equiv="content-language"]')) {
      const meta = document.createElement('meta');
      meta.httpEquiv = 'content-language';
      meta.content = lang.toLowerCase();
      document.head.append(meta);
    }
  }

  ensureCanonical(getMetadata('canonical'));
  ensureJsonLdScripts();
}
