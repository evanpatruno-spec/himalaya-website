import { readFileSync } from 'node:fs';
import { ensurePortalSchema } from './_portalDb.js';
import { mapCustomListingRowToDeal } from './custom-listings.js';
import { INITIAL_HIMALAYA_BROKERS } from '../src/data/brokersData.js';

const CANONICAL_SITE_URL = 'https://www.himalayacorp.com';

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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toAbsoluteUrl(rawUrl, origin) {
  if (!rawUrl) return `${origin}/gx/partage.jpg`;
  const val = String(rawUrl).trim();
  if (/^https?:\/\//i.test(val)) return val;
  return `${origin}${val.startsWith('/') ? '' : '/'}${val}`;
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

function findMatchingDeal(deals, rawSlug) {
  const seg = decodeURIComponent(String(rawSlug || '')).trim();
  if (!seg) return null;
  const lower = seg.toLowerCase();
  const firstToken = lower.split('-')[0];

  return (
    deals.find((d) => String(d?.mls_number || '').toLowerCase() === lower) ||
    deals.find((d) => {
      const mls = String(d?.mls_number || '').toLowerCase();
      return mls && lower.startsWith(`${mls}-`);
    }) ||
    deals.find((d) => String(d?.mls_number || '').toLowerCase() === firstToken) ||
    deals.find((d) => `${String(d?.mls_number || '').toLowerCase()}-${slugifySegment(`${d?.title || ''} ${d?.city || ''}`)}` === lower) ||
    null
  );
}

function findMatchingBroker(rawSlug) {
  const seg = decodeURIComponent(String(rawSlug || '')).toLowerCase().trim();
  if (!seg) return null;
  return (
    INITIAL_HIMALAYA_BROKERS.find(
      (b) =>
        b.id.toLowerCase() === seg ||
        slugifySegment(b.id) === seg ||
        slugifySegment(b.name) === seg
    ) || null
  );
}

export default async function handler(req, res) {
  const host = req.headers?.host || 'www.himalayacorp.com';
  const proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  const origin = `${proto}://${host}`;
  const publicBase = host.includes('himalayacorp.com') ? CANONICAL_SITE_URL : origin;

  const type = String(req.query?.type || '').toLowerCase();
  const slug = String(req.query?.slug || '').trim();

  let title = 'Immobilier Himalaya Real Estate Corp.';
  let description =
    'Agence immobilière (OACIQ) : immobilier commercial, pourvoiries, campings, franchises, résidentiel & international.';
  let image = `${origin}/gx/partage.jpg`;
  let canonicalPath = '/';

  if (type === 'broker' && slug) {
    const broker = findMatchingBroker(slug);
    if (broker) {
      canonicalPath = `/courtiers/${slugifySegment(broker.id || broker.name)}`;
      const roleLabel = broker.shortTitle || broker.title || 'Courtier immobilier';
      title = `${broker.name} — ${roleLabel} | Immobilier Himalaya`;
      description = `${broker.name} (${broker.city || 'Montréal'}) — ${roleLabel} chez Immobilier Himalaya Real Estate Corp.`;
      image = toAbsoluteUrl(broker.photo || '/gx/partage.jpg', origin);
    }
  } else if (type === 'property' && slug) {
    canonicalPath = `/proprietes/${encodeURIComponent(slug)}`;
    const [customResult, centrisResult] = await Promise.allSettled([
      ensurePortalSchema().then((sql) =>
        sql`
          SELECT * FROM portal_custom_listings
          WHERE status IN ('Actif sur le marché', 'Vendu')
          ORDER BY updated_at DESC
        `
      ),
      fetch(`${origin}/api/centris-sync`, { signal: AbortSignal.timeout(5500) }).then((r) =>
        r.ok ? r.json() : null
      )
    ]);

    const customDeals =
      customResult.status === 'fulfilled' && Array.isArray(customResult.value)
        ? customResult.value.map((r) => mapCustomListingRowToDeal(r, { maskAddress: true }))
        : [];
    const centrisDeals =
      centrisResult.status === 'fulfilled' && Array.isArray(centrisResult.value?.deals)
        ? centrisResult.value.deals
        : [];

    const pool = [...customDeals, ...(centrisDeals.length > 0 ? centrisDeals : loadBundledDealsFallback())];
    const deal = findMatchingDeal(pool, slug);

    if (deal) {
      const mlsSlug = slugifySegment(`${deal.title || ''} ${deal.city || ''}`);
      canonicalPath = mlsSlug
        ? `/proprietes/${encodeURIComponent(deal.mls_number)}-${mlsSlug}`
        : `/proprietes/${encodeURIComponent(deal.mls_number)}`;
      const pricePart = deal.price_raw ? ` — ${deal.price_raw}` : '';
      title = `${deal.title}${pricePart} | Immobilier Himalaya`;
      const rawDesc = String(deal.description || '').replace(/\s+/g, ' ').trim().slice(0, 170);
      description = `${deal.category || 'Propriété'} à ${deal.city || 'Québec'}${rawDesc ? ` — ${rawDesc}` : ''}`;
      image = toAbsoluteUrl(deal.main_photo || deal.photos?.[0] || '/gx/partage.jpg', origin);
    }
  }

  const canonicalUrl = `${publicBase}${canonicalPath}`;
  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Immobilier Himalaya Real Estate Corp." />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:locale" content="fr_CA" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
</head>
<body style="background:#09090b;color:#ffffff;font-family:sans-serif;padding:32px;">
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <p><a href="${escapeHtml(canonicalUrl)}" style="color:#d4af5f;">Voir la fiche complète sur Immobilier Himalaya</a></p>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  return res.status(200).send(html);
}
