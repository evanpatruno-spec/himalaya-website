import { randomBytes } from 'node:crypto';
import { del } from '@vercel/blob';
import { getAuthenticatedBroker } from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

const CATEGORY_EN_MAP = {
  Commercial: 'Commercial',
  'Commercial & Industriel': 'Commercial & Industrial',
  'Terrain Commercial & Foncier': 'Commercial Land & Development',
  'Hôtellerie & Auberge': 'Hospitality & Inn',
  'Camping & Plein Air': 'Camping & Outdoors',
  Multilogement: 'Multi-Residential',
  Résidentiel: 'Residential',
  Franchise: 'Franchise'
};

function normalizeCountry(rawCountry) {
  const val = String(rawCountry || '').trim();
  if (!val || /^(ca|can|canada)$/i.test(val)) return 'Canada';
  return val;
}

const CITY_GEO_FALLBACKS = {
  montreal: [45.5017, -73.5673],
  quebec: [46.8139, -71.208],
  laval: [45.6066, -73.7124],
  longueuil: [45.5312, -73.5181],
  gatineau: [45.4765, -75.7013],
  sherbrooke: [45.4042, -71.8929],
  'trois-rivieres': [46.3432, -72.5432],
  saguenay: [48.4279, -71.0685],
  'saint-sauveur': [45.8965, -74.1604],
  'mont-tremblant': [46.1185, -74.5962],
  magog: [45.2667, -72.15],
  bromont: [45.3168, -72.6499],
  rimouski: [48.4489, -68.5236],
  'rouyn-noranda': [48.2366, -79.0231],
  "val-d'or": [48.0975, -77.7974],
  'las terrenas': [19.311, -69.5428],
  'punta cana': [18.5601, -68.3725],
  'santo domingo': [18.4861, -69.9312],
  cabarete: [19.7498, -70.4083],
  sosua: [19.7522, -70.5199],
  tulum: [20.2114, -87.4654],
  'playa del carmen': [20.6296, -87.0739],
  cancun: [21.1619, -86.8515],
  paris: [48.8566, 2.3522],
  miami: [25.7617, -80.1918]
};

async function geocodeCityLocation(city, region, country) {
  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const queryParts = [city, region && norm(region) !== norm(city) ? region : '', country].filter(Boolean);
  const query = queryParts.join(', ');

  if (query) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
      const resp = await fetch(url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'ImmobilierHimalayaPortal/1.0' }
      });
      if (resp.ok) {
        const arr = await resp.json().catch(() => []);
        if (Array.isArray(arr) && arr[0]) {
          const parsedLat = Number(arr[0].lat);
          const parsedLng = Number(arr[0].lon);
          if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
            return { lat: parsedLat, lng: parsedLng };
          }
        }
      }
    } catch {
      // fallback dictionnaire local
    } finally {
      clearTimeout(timer);
    }
  }

  const cityKey = norm(city);
  if (CITY_GEO_FALLBACKS[cityKey]) {
    const [lat, lng] = CITY_GEO_FALLBACKS[cityKey];
    return { lat, lng };
  }
  const regionKey = norm(region);
  if (CITY_GEO_FALLBACKS[regionKey]) {
    const [lat, lng] = CITY_GEO_FALLBACKS[regionKey];
    return { lat, lng };
  }
  return { lat: 45.5017, lng: -73.5673 };
}

function buildPriceLabels(priceNum, currency, transactionType, addTaxes) {
  const curr = ['CAD', 'USD', 'EUR'].includes(currency) ? currency : 'CAD';
  const symbol = curr === 'EUR' ? '€' : '$';
  const currTag = curr === 'CAD' ? '' : ` ${curr}`;

  if (!(priceNum > 0)) {
    return {
      price_raw: 'Prix sur demande',
      price_raw_en: 'Price upon request'
    };
  }

  const formatted = `${priceNum.toLocaleString('fr-CA')} ${symbol}${currTag}`;
  const rentFr = transactionType === 'Location' ? ' / mois' : '';
  const rentEn = transactionType === 'Location' ? ' / mo' : '';
  const taxFr = addTaxes ? ' + TPS/TVQ' : '';
  const taxEn = addTaxes ? ' + GST/QST' : '';

  return {
    price_raw: `${formatted}${rentFr}${taxFr}`,
    price_raw_en: `${formatted}${rentEn}${taxEn}`
  };
}

export function mapCustomListingRowToDeal(row, { maskAddress = true } = {}) {
  const country = normalizeCountry(row.country);
  const priceNum = Number(row.price || 0) || 0;
  const photos = Array.isArray(row.photos_json) ? row.photos_json.filter(Boolean) : [];
  const rawSpecs = row.specs_json && typeof row.specs_json === 'object' ? row.specs_json : {};

  const hideExact = Boolean(row.hide_exact_address);
  const publicAddress =
    maskAddress && hideExact
      ? `${row.city}${row.region ? ` (${row.region})` : ''} — Adresse confidentielle (Hors-Centris)`
      : row.address || row.city;

  const specs = {
    'No MLS': row.mls_number,
    Région: row.region || row.city,
    Pays: country,
    ...rawSpecs
  };

  return {
    id: row.id,
    mls_number: row.mls_number,
    listing_kind: row.listing_kind || 'off_market',
    title: row.title,
    title_en: row.title_en || row.title,
    transaction_type: row.transaction_type || 'Vente',
    category: row.category || 'Commercial',
    category_en: row.category_en || CATEGORY_EN_MAP[row.category] || row.category || 'Commercial',
    price: priceNum,
    price_currency: row.price_currency || 'CAD',
    price_add_taxes: Boolean(row.price_add_taxes),
    price_raw: row.price_raw || 'Prix sur demande',
    price_raw_en: row.price_raw_en || 'Price upon request',
    address: publicAddress,
    raw_address: maskAddress ? undefined : row.address || '',
    city: row.city,
    region: row.region || row.city,
    country,
    postal_code: maskAddress && hideExact ? '' : row.postal_code || '',
    assigned_broker: row.assigned_broker,
    co_brokers: [],
    brokers_details: [
      {
        name: row.assigned_broker,
        phone: row.broker_phone || '',
        email: row.broker_email || '',
        photo: row.broker_photo || '/gx/00/defaut_courtier.jpg'
      }
    ],
    description: row.description || '',
    description_en: row.description_en || row.description || '',
    inclusions: row.inclusions || '',
    exclusions: row.exclusions || '',
    specs,
    main_photo: photos[0] || '',
    photos,
    status: row.status || 'Actif sur le marché',
    lat: Number.isFinite(Number(row.lat)) ? Number(row.lat) : 45.5017,
    lng: Number.isFinite(Number(row.lng)) ? Number(row.lng) : -73.5673,
    hide_exact_address: hideExact,
    require_nda: Boolean(row.require_nda),
    is_off_market: (row.listing_kind || 'off_market') === 'off_market',
    is_international: row.listing_kind === 'international' || country.toLowerCase() !== 'canada',
    custom_portal_listing: true,
    broker_id: row.broker_id,
    updated_at: row.updated_at || row.created_at
  };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const sql = await ensurePortalSchema();

    if (req.method === 'GET') {
      const wantMine = req.query?.mine === '1' || req.query?.mine === 'true';

      if (wantMine) {
        res.setHeader('Cache-Control', 'no-store');
        const broker = await getAuthenticatedBroker(req, sql);
        if (!broker) {
          return res.status(401).json({ ok: false, error: 'Connexion courtier requise.' });
        }

        const rows =
          broker.role === 'admin'
            ? await sql`SELECT * FROM portal_custom_listings ORDER BY updated_at DESC`
            : await sql`SELECT * FROM portal_custom_listings WHERE broker_id = ${broker.id} ORDER BY updated_at DESC`;

        return res.status(200).json({
          ok: true,
          deals: rows.map((r) => mapCustomListingRowToDeal(r, { maskAddress: false }))
        });
      }

      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      const rows = await sql`
        SELECT * FROM portal_custom_listings
        WHERE status IN ('Actif sur le marché', 'Vendu')
        ORDER BY updated_at DESC
      `;
      return res.status(200).json({
        ok: true,
        deals: rows.map((r) => mapCustomListingRowToDeal(r, { maskAddress: true }))
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    const broker = await getAuthenticatedBroker(req, sql);
    if (!broker) {
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise.' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    if (req.method === 'POST') {
      const title = String(body.title || '').trim();
      const city = String(body.city || '').trim();
      if (!title || !city) {
        return res.status(400).json({ ok: false, error: 'Le titre et la ville sont obligatoires.' });
      }

      const listingKind = body.listing_kind === 'international' ? 'international' : 'off_market';
      const status = body.status === 'Brouillon' ? 'Brouillon' : 'Actif sur le marché';
      const transactionType = body.transaction_type === 'Location' ? 'Location' : 'Vente';
      const category = String(body.category || 'Commercial').trim();
      const categoryEn = CATEGORY_EN_MAP[category] || category;
      const priceNum = Math.max(0, Number(body.price || 0) || 0);
      const priceCurrency = ['CAD', 'USD', 'EUR'].includes(body.price_currency) ? body.price_currency : 'CAD';
      const priceAddTaxes = Boolean(body.price_add_taxes);
      const { price_raw, price_raw_en } = buildPriceLabels(priceNum, priceCurrency, transactionType, priceAddTaxes);

      const country = normalizeCountry(body.country || (listingKind === 'international' ? 'République Dominicaine' : 'Canada'));
      const region = String(body.region || city).trim();
      const address = String(body.address || '').trim();
      const postalCode = String(body.postal_code || '').trim();
      const hideExact = Boolean(body.hide_exact_address);
      const requireNda = Boolean(body.require_nda);
      const photos = Array.isArray(body.photos) ? body.photos.filter((u) => typeof u === 'string' && u.trim()) : [];
      const specs = body.specs && typeof body.specs === 'object' ? body.specs : {};
      const hasExplicitCoords =
        body.lat !== undefined && body.lng !== undefined && Number.isFinite(Number(body.lat)) && Number.isFinite(Number(body.lng));
      const { lat, lng } = hasExplicitCoords
        ? { lat: Number(body.lat), lng: Number(body.lng) }
        : await geocodeCityLocation(city, region, country);

      const id = `custom_${randomBytes(6).toString('hex')}`;
      const prefix = listingKind === 'international' ? 'HM-INT-' : 'HM-OFF-';
      const mlsNumber = `${prefix}${randomBytes(3).toString('hex').toUpperCase()}`;

      const inserted = await sql`
        INSERT INTO portal_custom_listings (
          id, mls_number, listing_kind, status, title, title_en, transaction_type,
          category, category_en, price, price_currency, price_add_taxes, price_raw, price_raw_en,
          hide_exact_address, require_nda, address, city, region, country, postal_code,
          description, description_en, inclusions, exclusions, specs_json, photos_json,
          broker_id, assigned_broker, broker_phone, broker_email, broker_photo, lat, lng
        )
        VALUES (
          ${id}, ${mlsNumber}, ${listingKind}, ${status}, ${title}, ${String(body.title_en || '').trim() || title}, ${transactionType},
          ${category}, ${categoryEn}, ${priceNum}, ${priceCurrency}, ${priceAddTaxes}, ${price_raw}, ${price_raw_en},
          ${hideExact}, ${requireNda}, ${address}, ${city}, ${region}, ${country}, ${postalCode},
          ${String(body.description || '').trim()}, ${String(body.description_en || '').trim()},
          ${String(body.inclusions || '').trim()}, ${String(body.exclusions || '').trim()},
          ${JSON.stringify(specs)}::jsonb, ${JSON.stringify(photos)}::jsonb,
          ${broker.id}, ${broker.name}, ${broker.phone || ''}, ${broker.email || ''}, ${broker.photo || ''},
          ${lat}, ${lng}
        )
        RETURNING *
      `;

      return res.status(201).json({
        ok: true,
        deal: mapCustomListingRowToDeal(inserted[0], { maskAddress: false })
      });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = String(body.id || req.query?.id || '').trim();
      if (!id) {
        return res.status(400).json({ ok: false, error: 'Identifiant du mandat requis.' });
      }

      const existingRows = await sql`SELECT * FROM portal_custom_listings WHERE id = ${id} LIMIT 1`;
      if (existingRows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Mandat introuvable.' });
      }

      const existing = existingRows[0];
      if (existing.broker_id !== broker.id && broker.role !== 'admin') {
        return res.status(403).json({ ok: false, error: 'Vous ne pouvez modifier que vos propres mandats.' });
      }

      const nextStatus = ['Actif sur le marché', 'Brouillon', 'Vendu', 'Archivé'].includes(body.status)
        ? body.status
        : existing.status;

      // Mise à jour rapide de statut uniquement
      if (body.statusOnly) {
        const updated = await sql`
          UPDATE portal_custom_listings
          SET status = ${nextStatus}, updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        return res.status(200).json({
          ok: true,
          deal: mapCustomListingRowToDeal(updated[0], { maskAddress: false })
        });
      }

      const title = String(body.title ?? existing.title).trim();
      const city = String(body.city ?? existing.city).trim();
      if (!title || !city) {
        return res.status(400).json({ ok: false, error: 'Le titre et la ville sont obligatoires.' });
      }

      const listingKind = body.listing_kind === 'international' ? 'international' : (body.listing_kind === 'off_market' ? 'off_market' : existing.listing_kind);
      const transactionType = body.transaction_type === 'Location' ? 'Location' : (body.transaction_type === 'Vente' ? 'Vente' : existing.transaction_type);
      const category = String(body.category ?? existing.category).trim();
      const categoryEn = CATEGORY_EN_MAP[category] || category;
      const priceNum = body.price !== undefined ? Math.max(0, Number(body.price) || 0) : Number(existing.price || 0);
      const priceCurrency = ['CAD', 'USD', 'EUR'].includes(body.price_currency) ? body.price_currency : existing.price_currency;
      const priceAddTaxes = body.price_add_taxes !== undefined ? Boolean(body.price_add_taxes) : Boolean(existing.price_add_taxes);
      const { price_raw, price_raw_en } = buildPriceLabels(priceNum, priceCurrency, transactionType, priceAddTaxes);

      const country = normalizeCountry(body.country ?? existing.country);
      const region = String(body.region ?? existing.region).trim();
      const address = String(body.address ?? existing.address).trim();
      const postalCode = String(body.postal_code ?? existing.postal_code).trim();
      const hideExact = body.hide_exact_address !== undefined ? Boolean(body.hide_exact_address) : Boolean(existing.hide_exact_address);
      const requireNda = body.require_nda !== undefined ? Boolean(body.require_nda) : Boolean(existing.require_nda);
      const photos = Array.isArray(body.photos) ? body.photos.filter((u) => typeof u === 'string' && u.trim()) : existing.photos_json;
      const specs = body.specs && typeof body.specs === 'object' ? body.specs : existing.specs_json;
      const hasExplicitCoords =
        body.lat !== undefined && body.lng !== undefined && Number.isFinite(Number(body.lat)) && Number.isFinite(Number(body.lng));
      const locationChanged =
        city.toLowerCase() !== String(existing.city || '').trim().toLowerCase() ||
        country.toLowerCase() !== String(existing.country || '').trim().toLowerCase();
      let lat = existing.lat;
      let lng = existing.lng;
      if (hasExplicitCoords) {
        lat = Number(body.lat);
        lng = Number(body.lng);
      } else if (locationChanged) {
        const geo = await geocodeCityLocation(city, region, country);
        lat = geo.lat;
        lng = geo.lng;
      }

      const updated = await sql`
        UPDATE portal_custom_listings
        SET
          listing_kind = ${listingKind},
          status = ${nextStatus},
          title = ${title},
          title_en = ${String(body.title_en ?? existing.title_en ?? title).trim()},
          transaction_type = ${transactionType},
          category = ${category},
          category_en = ${categoryEn},
          price = ${priceNum},
          price_currency = ${priceCurrency},
          price_add_taxes = ${priceAddTaxes},
          price_raw = ${price_raw},
          price_raw_en = ${price_raw_en},
          hide_exact_address = ${hideExact},
          require_nda = ${requireNda},
          address = ${address},
          city = ${city},
          region = ${region},
          country = ${country},
          postal_code = ${postalCode},
          description = ${String(body.description ?? existing.description).trim()},
          description_en = ${String(body.description_en ?? existing.description_en).trim()},
          inclusions = ${String(body.inclusions ?? existing.inclusions).trim()},
          exclusions = ${String(body.exclusions ?? existing.exclusions).trim()},
          specs_json = ${JSON.stringify(specs)}::jsonb,
          photos_json = ${JSON.stringify(photos)}::jsonb,
          lat = ${lat},
          lng = ${lng},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      return res.status(200).json({
        ok: true,
        deal: mapCustomListingRowToDeal(updated[0], { maskAddress: false })
      });
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) {
        return res.status(400).json({ ok: false, error: 'Identifiant du mandat requis.' });
      }

      const existingRows = await sql`SELECT id, broker_id, photos_json FROM portal_custom_listings WHERE id = ${id} LIMIT 1`;
      if (existingRows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Mandat introuvable.' });
      }

      const existing = existingRows[0];
      if (existing.broker_id !== broker.id && broker.role !== 'admin') {
        return res.status(403).json({ ok: false, error: 'Vous ne pouvez supprimer que vos propres mandats.' });
      }

      const photos = Array.isArray(existing.photos_json) ? existing.photos_json : [];
      for (const url of photos) {
        if (typeof url === 'string' && url.includes('.blob.vercel-storage.com')) {
          try {
            await del(url);
          } catch {
            // ignore
          }
        }
      }

      await sql`DELETE FROM portal_custom_listings WHERE id = ${id}`;
      return res.status(200).json({ ok: true, deletedId: id });
    }

    return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur serveur mandats hors-Centris' });
  }
}
