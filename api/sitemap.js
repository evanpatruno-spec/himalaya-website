import { readFileSync } from 'node:fs';
import { ensurePortalSchema } from './_portalDb.js';
import { INITIAL_HIMALAYA_BROKERS } from '../src/data/brokersData.js';

const CANONICAL_SITE_URL = 'https://www.himalayacorp.com';

const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/proprietes', changefreq: 'daily', priority: '0.95' },
  { path: '/courtiers', changefreq: 'weekly', priority: '0.9' },
  { path: '/franchises', changefreq: 'weekly', priority: '0.85' },
  { path: '/a-propos', changefreq: 'monthly', priority: '0.8' },
  { path: '/agences', changefreq: 'monthly', priority: '0.8' },
  { path: '/outils', changefreq: 'monthly', priority: '0.8' },
  { path: '/balados', changefreq: 'weekly', priority: '0.75' },
  { path: '/evenements', changefreq: 'weekly', priority: '0.75' },
  { path: '/presse', changefreq: 'weekly', priority: '0.75' },
  { path: '/videos', changefreq: 'monthly', priority: '0.75' },
  { path: '/nous-joindre', changefreq: 'monthly', priority: '0.8' }
];

function slugifySegment(text) {
  if (!text) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildPropertyUrl(deal) {
  if (!deal?.mls_number) return `${CANONICAL_SITE_URL}/proprietes`;
  const mls = encodeURIComponent(String(deal.mls_number).trim());
  const slug = slugifySegment(`${deal.title || ''} ${deal.city || ''}`);
  return slug ? `${CANONICAL_SITE_URL}/proprietes/${mls}-${slug}` : `${CANONICAL_SITE_URL}/proprietes/${mls}`;
}

function formatLastMod(rawDate) {
  if (!rawDate) return null;
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
}

function loadBundledDealsFallback() {
  try {
    const raw = readFileSync(new URL('../src/data/himalayaLiveDeals.json', import.meta.url), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).end();
  }

  const host = req.headers?.host || 'www.himalayacorp.com';
  const proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  const origin = `${proto}://${host}`;

  const [centrisResult, customResult] = await Promise.allSettled([
    fetch(`${origin}/api/centris-sync`, { signal: AbortSignal.timeout(6000) }).then((r) =>
      r.ok ? r.json() : null
    ),
    ensurePortalSchema().then((sql) =>
      sql`
        SELECT mls_number, title, city, updated_at, created_at
        FROM portal_custom_listings
        WHERE status = 'Actif sur le marché'
        ORDER BY updated_at DESC
      `
    )
  ]);

  const centrisDeals =
    centrisResult.status === 'fulfilled' && Array.isArray(centrisResult.value?.deals)
      ? centrisResult.value.deals
      : [];
  const customDeals = customResult.status === 'fulfilled' && Array.isArray(customResult.value) ? customResult.value : [];

  const propertySource = centrisDeals.length > 0 ? centrisDeals : loadBundledDealsFallback();
  const seenUrls = new Set();
  const urlEntries = [];

  for (const r of STATIC_ROUTES) {
    const loc = `${CANONICAL_SITE_URL}${r.path}`;
    seenUrls.add(loc);
    urlEntries.push({ loc, changefreq: r.changefreq, priority: r.priority, lastmod: null });
  }

  for (const deal of [...customDeals, ...propertySource]) {
    if (!deal?.mls_number) continue;
    const loc = buildPropertyUrl(deal);
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    urlEntries.push({
      loc,
      changefreq: 'daily',
      priority: '0.88',
      lastmod: formatLastMod(deal.updated_at || deal.created_at)
    });
  }

  for (const broker of INITIAL_HIMALAYA_BROKERS) {
    const slug = slugifySegment(broker.id || broker.name);
    if (!slug) continue;
    const loc = `${CANONICAL_SITE_URL}/courtiers/${slug}`;
    if (seenUrls.has(loc)) continue;
    seenUrls.add(loc);
    urlEntries.push({ loc, changefreq: 'monthly', priority: '0.8', lastmod: null });
  }

  const xmlItems = urlEntries
    .map((item) => {
      const lastmodTag = item.lastmod ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : '';
      return `  <url>
    <loc>${escapeXml(item.loc)}</loc>${lastmodTag}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(xml);
}
