import { signCentrisMediaPath } from './_centrisMediaSign.js';

const DEFAULT_CENTRIS_PROPERTY_URL = 'https://datadistributionqc.centris.ca/v1/odata/Property';
const MAX_PAGES = 5;
const RATE_LIMIT_DELAY_MS = 220;

const edgeListingsCache = (globalThis.__himalayaCentrisCache = globalThis.__himalayaCentrisCache || {
  lastSync: null,
  deals: []
});

const QUERY_STRATEGIES = [
  {
    name: 'active_media_only',
    filter: "StandardStatus eq 'Active'",
    expand: 'Media'
  },
  {
    name: 'all_media_only',
    filter: null,
    expand: 'Media'
  },
  {
    name: 'plain_property',
    filter: null,
    expand: null
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function resolveCentrisEndpoints(rawEnvUrl) {
  const input = String(rawEnvUrl || DEFAULT_CENTRIS_PROPERTY_URL).trim();
  try {
    const parsed = new URL(input);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (/\/Property$/i.test(cleanPath)) {
      const propertyEndpoint = `${parsed.origin}${cleanPath}`;
      const odataRoot = `${parsed.origin}${cleanPath.replace(/\/Property$/i, '')}`;
      return { odataRoot, propertyEndpoint };
    }
    if (/\/odata$/i.test(cleanPath)) {
      const odataRoot = `${parsed.origin}${cleanPath}`;
      return { odataRoot, propertyEndpoint: `${odataRoot}/Property` };
    }
    if (!cleanPath || cleanPath === '/v1') {
      const odataRoot = `${parsed.origin}/v1/odata`;
      return { odataRoot, propertyEndpoint: `${odataRoot}/Property` };
    }
    const odataRoot = `${parsed.origin}${cleanPath.replace(/\/[^/]+$/, '')}`;
    return { odataRoot, propertyEndpoint: `${parsed.origin}${cleanPath}` };
  } catch {
    return {
      odataRoot: 'https://datadistributionqc.centris.ca/v1/odata',
      propertyEndpoint: DEFAULT_CENTRIS_PROPERTY_URL
    };
  }
}

function buildStrategyUrl(propertyEndpoint, strategy) {
  const url = new URL(propertyEndpoint);
  if (strategy.filter) url.searchParams.set('$filter', strategy.filter);
  if (strategy.expand) url.searchParams.set('$expand', strategy.expand);
  return url.toString();
}

function extractTranslationText(translations, fieldCandidates, langPrefix) {
  if (!Array.isArray(translations) || translations.length === 0) return '';
  const targetLang = langPrefix.toLowerCase();
  const candidates = fieldCandidates.map((f) => f.toLowerCase());

  for (const item of translations) {
    if (!item || typeof item !== 'object') continue;
    const langVal = String(item.Language || item.LanguageCode || item.Locale || '').toLowerCase();
    const fieldVal = String(item.FieldName || item.PropertyName || item.Field || '').toLowerCase();
    if (langVal.startsWith(targetLang) && (!fieldVal || candidates.includes(fieldVal))) {
      const txt = item.TranslatedText || item.Text || item.Value || item.PublicRemarks;
      if (typeof txt === 'string' && txt.trim()) return txt.trim();
    }
  }
  return '';
}

function classifyCategory(raw) {
  const haystack = [
    raw.PropertyMlsSubType,
    raw.PropertySubType,
    raw.PropertySubTypeOther,
    raw.PropertyMlsType,
    raw.PropertyType,
    Array.isArray(raw.BusinessType) ? raw.BusinessType.join(' ') : raw.BusinessType,
    raw.category,
    raw.PublicRemarksTitle,
    raw.PublicRemarks
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/\bcamping\b|campground|plein air/i.test(haystack)) {
    return { fr: 'Camping & Plein Air', en: 'Camping & Outdoors' };
  }
  if (/pourvoirie|outfitter|auberge|\binn\b|h[ôo]tel|motel|vill[ée]giature|resort/i.test(haystack)) {
    return { fr: 'Hôtellerie & Auberge', en: 'Hospitality & Inn' };
  }
  if (/\bterrain\b|\bland\b|\blot\b|vacant|foncier|agricole|agricultural|\bfarm\b/i.test(haystack)) {
    return { fr: 'Terrain Commercial & Foncier', en: 'Commercial Land & Development' };
  }
  if (/multilogement|multi-logement|multifamil|multi-famil|multir[ée]sidentiel|duplex|triplex|quadruplex|\bplex\b|apartment/i.test(haystack)) {
    return { fr: 'Multilogement', en: 'Multi-Residential' };
  }
  if (/commercial|industriel|industrial|warehouse|entrep[ôo]t|retail|commerce|bureau|office|restaurant|franchise|business/i.test(haystack)) {
    return { fr: 'Commercial', en: 'Commercial' };
  }
  if (/r[ée]sidentiel|residential|condo|single\s*family|maison|house|chalet|unifamil/i.test(haystack)) {
    return { fr: 'Résidentiel', en: 'Residential' };
  }

  const fallback = raw.PropertySubType || raw.PropertyType || raw.category || 'Commercial';
  return { fr: String(fallback), en: String(fallback) };
}

function extractAddressParts(raw, citiesByKey) {
  const addrObj = raw.Address && typeof raw.Address === 'object' ? raw.Address : {};
  const cityObj =
    raw.CityOrTownship && typeof raw.CityOrTownship === 'object'
      ? raw.CityOrTownship
      : (raw.CityOrTownshipKey && citiesByKey?.get(String(raw.CityOrTownshipKey))) || {};

  const streetNumberRange =
    raw.StreetNumberStart && raw.StreetNumberEnd && raw.StreetNumberStart !== raw.StreetNumberEnd
      ? `${raw.StreetNumberStart}-${raw.StreetNumberEnd}`
      : raw.StreetNumberStart || raw.StreetNumberEnd || '';

  const assembledStreet = [
    addrObj.StreetNumber || raw.StreetNumber || streetNumberRange,
    addrObj.StreetDirPrefix || raw.StreetDirPrefix,
    addrObj.StreetName || raw.StreetName,
    addrObj.StreetSuffix || raw.StreetSuffix,
    addrObj.StreetDirSuffix || raw.StreetDirSuffix,
    addrObj.UnitNumber || raw.UnitNumber ? `#${addrObj.UnitNumber || raw.UnitNumber}` : ''
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  const address = String(raw.UnparsedAddress || assembledStreet || raw.address || '').trim();
  const city = String(
    cityObj.CityOrTownshipName ||
      cityObj.CityOrTownshipShortName ||
      cityObj.FrenchName ||
      cityObj.Name ||
      cityObj.CityName ||
      raw.Township ||
      raw.NeighborhoodName ||
      raw.City ||
      raw.Municipalite ||
      raw.city ||
      raw.StateRegion ||
      'Québec'
  ).trim();
  const cityEn = String(
    cityObj.EnglishName ||
      cityObj.CityOrTownshipName ||
      cityObj.CityOrTownshipShortName ||
      cityObj.Name ||
      raw.City ||
      city
  ).trim();
  const region = String(
    raw.StateRegion ||
      raw.Region ||
      raw.region ||
      raw.StateOrProvince ||
      'Québec'
  ).trim();
  const postalCode = String(addrObj.PostalCode || raw.PostalCode || raw.postal_code || '').trim();

  return { address, city, cityEn, region, postalCode };
}

function extractBrokers(raw, membersByKey) {
  const candidates = [];
  const seenNames = new Set();

  const pushBroker = (obj, fallbackName) => {
    const name = String(
      obj?.MemberFullName ||
        [obj?.MemberFirstName, obj?.MemberLastName].filter(Boolean).join(' ') ||
        obj?.name ||
        fallbackName ||
        ''
    ).trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);

    candidates.push({
      name,
      phone: String(obj?.MemberPreferredPhone || obj?.MemberOfficePhone || obj?.MemberDirectPhone || obj?.phone || '').trim(),
      email: String(obj?.MemberEmail || obj?.email || '').trim(),
      photo: ''
    });
  };

  if (Array.isArray(raw.ListAgentOffices) && raw.ListAgentOffices.length > 0) {
    const sorted = [...raw.ListAgentOffices].sort(
      (a, b) => Number(a?.Order ?? 99) - Number(b?.Order ?? 99)
    );
    for (const entry of sorted) {
      const memberObj = entry?.Member || (entry?.MemberKey ? membersByKey?.get(String(entry.MemberKey)) : null);
      pushBroker(memberObj || entry, entry?.MemberFullName || entry?.ListAgentFullName);
    }
  }

  if (raw.ListAgent && typeof raw.ListAgent === 'object') {
    pushBroker(raw.ListAgent, raw.ListAgentFullName);
  } else if (raw.ListAgentKey && membersByKey?.has(String(raw.ListAgentKey))) {
    pushBroker(membersByKey.get(String(raw.ListAgentKey)), raw.ListAgentFullName);
  } else if (raw.ListAgentFullName) {
    pushBroker(null, raw.ListAgentFullName);
  }

  if (raw.CoListAgent && typeof raw.CoListAgent === 'object') {
    pushBroker(raw.CoListAgent, raw.CoListAgentFullName);
  } else if (raw.CoListAgentKey && membersByKey?.has(String(raw.CoListAgentKey))) {
    pushBroker(membersByKey.get(String(raw.CoListAgentKey)), raw.CoListAgentFullName);
  } else if (raw.CoListAgentFullName) {
    pushBroker(null, raw.CoListAgentFullName);
  }

  if (Array.isArray(raw.brokers_details)) {
    for (const b of raw.brokers_details) pushBroker(b, b?.name);
  }

  if (candidates.length === 0 && raw.assigned_broker) {
    pushBroker(null, raw.assigned_broker);
  }

  if (candidates.length === 0) {
    pushBroker(null, 'Roger Rhéaume');
  }

  return {
    assigned_broker: candidates[0].name,
    co_brokers: candidates.slice(1).map((b) => b.name),
    brokers_details: candidates
  };
}

function buildSignedPhotos(raw, mediaByKey, apiKey) {
  const mls = String(raw.ListingMlsId || raw.ListingId || raw.ListingKey || raw.MlsNumber || raw.NoCentris || raw.id || '').trim();
  const listingKey = String(raw.ListingKey || mls || '');

  const rawMediaList = Array.isArray(raw.Media) && raw.Media.length > 0
    ? raw.Media
    : (mediaByKey?.get(listingKey) || mediaByKey?.get(mls) || []);

  let mediaUrls = [];
  if (rawMediaList.length > 0) {
    const filtered = rawMediaList.filter((m) => {
      if (!m || typeof m !== 'object') return false;
      if (String(m.MediaStatus || '').toLowerCase() === 'deleted') return false;
      const cat = String(m.MediaCategory || '').toLowerCase();
      const mime = String(m.MediaType || '').toLowerCase();
      if (cat && !/photo|image|picture/.test(cat) && /document|video|tour|floor|plan/.test(cat)) {
        return false;
      }
      if (mime && !mime.startsWith('image/')) {
        return false;
      }
      return Boolean(m.MediaURL);
    });

    filtered.sort((a, b) => {
      const prefDiff = (b.PreferredPhotoYN === true ? 1 : 0) - (a.PreferredPhotoYN === true ? 1 : 0);
      if (prefDiff !== 0) return prefDiff;
      return Number(a.Order ?? 9999) - Number(b.Order ?? 9999);
    });

    mediaUrls = filtered.map((m) => m.MediaURL);
  } else if (Array.isArray(raw.photos) && raw.photos.length > 0) {
    mediaUrls = raw.photos;
  }

  const seen = new Set();
  const signedPhotos = [];
  for (const rawUrl of mediaUrls) {
    if (typeof rawUrl !== 'string') continue;
    const trimmed = rawUrl.trim();
    if (!trimmed) continue;

    let finalPath = '';
    if (trimmed.startsWith('/api/centris-media?')) {
      finalPath = trimmed;
    } else if (apiKey) {
      finalPath = signCentrisMediaPath(trimmed, apiKey);
    }

    if (finalPath && !seen.has(finalPath)) {
      seen.add(finalPath);
      signedPhotos.push(finalPath);
    }
  }

  return signedPhotos;
}

function normalizeCountry(rawCountry) {
  const val = String(rawCountry || '').trim();
  if (!val || /^(ca|can|canada)$/i.test(val)) return 'Canada';
  return val;
}

function buildSpecs(raw, mls, region) {
  const specs = {};
  if (mls) specs['No MLS'] = mls;
  if (region) specs['Région'] = region;
  specs['Pays'] = normalizeCountry(raw.Country);
  if (raw.YearBuilt) specs['Année de construction'] = String(raw.YearBuilt);
  if (raw.NumberOfUnitsTotal != null && raw.NumberOfUnitsTotal !== '') {
    specs["Nombre d'unités au total"] = String(raw.NumberOfUnitsTotal);
  }
  if (raw.StoriesTotal != null && raw.StoriesTotal !== '') {
    specs['Étages'] = String(raw.StoriesTotal);
  }

  const lotArea = raw.LotSizeArea || raw.LotSizeSquareFeet;
  if (lotArea) {
    const unit = raw.LotSizeUnits || (raw.LotSizeSquareFeet ? 'pi²' : 'm²');
    specs['Superficie du terrain'] = `${lotArea} ${unit}`;
  } else if (raw.LotSizeDimensions || raw.LotSizeDimensionsFeet || raw.LotSizeDimensionsMeters) {
    specs['Superficie du terrain'] = String(
      raw.LotSizeDimensions || raw.LotSizeDimensionsFeet || raw.LotSizeDimensionsMeters
    );
  }

  const buildingArea = raw.LivingArea || raw.BuildingAreaTotal || raw.AvailableAreaSquareFeet;
  if (buildingArea) {
    const unit = raw.LivingAreaUnits || raw.BuildingAreaUnits || 'pi²';
    specs['Superficie habitable'] = `${buildingArea} ${unit}`;
  }

  if (raw.BedroomsTotal != null && raw.BedroomsTotal !== '') {
    specs['Chambres'] = String(raw.BedroomsTotal);
  }
  if (raw.BathroomsTotalInteger != null && raw.BathroomsTotalInteger !== '') {
    specs['Salles de bain'] = String(raw.BathroomsTotalInteger);
  }
  if (raw.TaxYear) specs["Année d'évaluation"] = String(raw.TaxYear);
  if (raw.TaxAssessedLotValue) {
    specs['Évaluation municipale du terrain'] = `${Number(raw.TaxAssessedLotValue).toLocaleString('fr-CA')} $`;
  }
  if (raw.TaxAssessedBuildingValue) {
    specs['Évaluation municipale du bâtiment'] = `${Number(raw.TaxAssessedBuildingValue).toLocaleString('fr-CA')} $`;
  }
  if (raw.TaxAnnualAmount) {
    specs['Taxes municipales'] = `${Number(raw.TaxAnnualAmount).toLocaleString('fr-CA')} $`;
  }
  if (raw.WaterBodyName) {
    specs["Bord de l'eau"] = String(raw.WaterBodyName);
  } else if (raw.WaterfrontYN === true) {
    specs["Bord de l'eau"] = 'Oui';
  }
  const zoning = Array.isArray(raw.Zoning) ? raw.Zoning.join(', ') : (raw.ZoningDescription || raw.Zoning);
  if (zoning) specs['Zonage'] = String(zoning);

  const biz = Array.isArray(raw.BusinessType) ? raw.BusinessType.join(', ') : raw.BusinessType;
  if (biz) specs['Genre de commerce'] = String(biz);

  return specs;
}

export function mapCentrisPropertyToHimalayaDeal(raw, options = {}) {
  const { apiKey = '', mediaByKey = null, membersByKey = null, citiesByKey = null } = options;

  const mls = String(
    raw.ListingMlsId || raw.ListingId || raw.ListingKey || raw.MlsNumber || raw.NoCentris || raw.id || ''
  ).trim();
  const id = mls ? `himalaya_${mls}` : `himalaya_${Date.now()}`;

  const { address, city, cityEn, region, postalCode } = extractAddressParts(raw, citiesByKey);
  const titleFr =
    address ||
    String(raw.PublicRemarksTitle || raw.title || '').trim() ||
    (mls ? `Inscription Centris #${mls}` : 'Propriété Himalaya');
  const titleEn =
    extractTranslationText(raw.Translations, ['PublicRemarksTitle', 'UnparsedAddress'], 'en') ||
    titleFr;

  const listPrice = Number(
    raw.ListPrice || raw.ClosePrice || raw.Prix || raw.price_numeric || (typeof raw.price === 'number' ? raw.price : 0)
  ) || 0;
  const leaseAmount = Number(raw.RentPrice || raw.LeaseAmount || 0) || 0;

  const typeHint = [
    raw.PropertyType,
    raw.PropertySubType,
    raw.PropertyMlsType,
    raw.PropertyMlsSubType,
    raw.TransactionType,
    raw.transaction_type
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const isRental =
    (leaseAmount > 0 && listPrice <= 0) ||
    Boolean(raw.ListingAgreementRentalNumber && !raw.ListingAgreementSaleNumber) ||
    /lease|location|\brent\b/i.test(typeHint);

  const price = listPrice > 0 ? listPrice : leaseAmount;
  const hasTaxes = raw.ListPriceAddTaxesYN === true || (isRental && raw.RentPriceAddTaxesYN === true);
  const taxSuffixFr = hasTaxes ? ' + TPS/TVQ' : '';
  const taxSuffixEn = hasTaxes ? ' + GST/QST' : '';

  let rentalSuffixFr = '';
  let rentalSuffixEn = '';
  if (isRental && price > 0) {
    const areaUnit = [
      raw.RentPriceAreaUnits,
      raw.RentPriceFrequency,
      raw.ListPriceAreaUnits,
      raw.LeaseAmountFrequency
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (/sq|ft|pi|pied/.test(areaUnit)) {
      rentalSuffixFr = ' / pi²';
      rentalSuffixEn = ' / sq.ft.';
    } else if (/year|an|annual/.test(areaUnit)) {
      rentalSuffixFr = ' / an';
      rentalSuffixEn = ' / yr';
    } else {
      rentalSuffixFr = ' / mois';
      rentalSuffixEn = ' / mo';
    }
  }

  const priceRawFr =
    price > 0
      ? `${price.toLocaleString('fr-CA')} $${rentalSuffixFr}${taxSuffixFr}`
      : String(raw.ListPriceFull || raw.RentPriceFull || raw.price_raw || 'Prix sur demande');
  const priceRawEn =
    price > 0
      ? `${price.toLocaleString('fr-CA')} $${rentalSuffixEn}${taxSuffixEn}`
      : String(raw.ListPriceFull || raw.RentPriceFull || raw.price_raw_en || 'Price upon request');

  const rawStatus = String(raw.StandardStatus || raw.MlsStatus || raw.Statut || raw.status || '').toLowerCase();
  const isSold = rawStatus === 'closed' || rawStatus === 'sold' || rawStatus === 'vendu';

  const cat = classifyCategory(raw);
  const brokers = extractBrokers(raw, membersByKey);
  const photos = buildSignedPhotos(raw, mediaByKey, apiKey);

  const descFr =
    extractTranslationText(raw.Translations, ['PublicRemarks'], 'fr') ||
    String(raw.PublicRemarks || raw.description || '').trim();
  const descEn =
    extractTranslationText(raw.Translations, ['PublicRemarks'], 'en') ||
    String(raw.description_en || descFr).trim();

  const lat = Number(raw.Latitude || raw.lat || 45.5017);
  const lng = Number(raw.Longitude || raw.lng || -73.5673);
  const centrisUrl = String(raw.ListingURL || raw.centris_url || (mls ? `https://www.centris.ca/fr/propriete/${mls}` : ''));

  return {
    id,
    mls_number: mls,
    title: titleFr,
    title_en: titleEn,
    transaction_type: isRental ? 'Location' : 'Vente',
    category: cat.fr,
    category_en: cat.en,
    price,
    price_raw: priceRawFr,
    price_raw_en: priceRawEn,
    address: address || city,
    city,
    city_en: cityEn,
    region,
    postal_code: postalCode,
    assigned_broker: brokers.assigned_broker,
    co_brokers: brokers.co_brokers,
    brokers_details: brokers.brokers_details,
    description: descFr,
    description_en: descEn,
    inclusions: String(raw.Inclusions || raw.inclusions || '').trim(),
    exclusions: String(raw.Exclusions || raw.exclusions || '').trim(),
    specs: buildSpecs(raw, mls, region),
    main_photo: photos[0] || '',
    photos,
    status: isSold ? 'Vendu' : 'Actif sur le marché',
    lat: Number.isFinite(lat) ? lat : 45.5017,
    lng: Number.isFinite(lng) ? lng : -73.5673,
    url: centrisUrl,
    centris_url: centrisUrl,
    synced_from_centris_api: true,
    updated_at: raw.ModificationTimestamp || new Date().toISOString()
  };
}

async function fetchCentrisJson(url, apiKey) {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok) {
    return { ok: false, status: response.status, data: null };
  }

  const data = await response.json().catch(() => null);
  return { ok: true, status: response.status, data };
}

async function fetchSupplementaryByKeys(odataRoot, resourceName, keyField, keys, apiKey) {
  const resultMap = new Map();
  const uniqueKeys = [...new Set(keys.filter(Boolean).map(String))];
  if (uniqueKeys.length === 0) return resultMap;

  const CHUNK_SIZE = 25;
  for (let i = 0; i < uniqueKeys.length; i += CHUNK_SIZE) {
    if (i > 0) await sleep(RATE_LIMIT_DELAY_MS);
    const chunk = uniqueKeys.slice(i, i + CHUNK_SIZE);
    const quoted = chunk.map((k) => `'${k.replace(/'/g, "''")}'`).join(',');
    const url = new URL(`${odataRoot}/${resourceName}`);
    url.searchParams.set('$filter', `${keyField} in (${quoted})`);

    try {
      const res = await fetchCentrisJson(url.toString(), apiKey);
      if (!res.ok || !res.data) break;
      const items = Array.isArray(res.data.value) ? res.data.value : Array.isArray(res.data) ? res.data : [];
      for (const item of items) {
        const mapKey = String(item[keyField] || item.ResourceRecordID || item.MemberKey || item.CityOrTownshipKey || '');
        if (!mapKey) continue;
        if (resourceName === 'Media') {
          if (!resultMap.has(mapKey)) resultMap.set(mapKey, []);
          resultMap.get(mapKey).push(item);
        } else {
          resultMap.set(mapKey, item);
        }
      }
    } catch {
      break;
    }
  }

  return resultMap;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const isInspect = req.query?.inspect === '1' || req.query?.inspect === 'true';
  res.setHeader(
    'Cache-Control',
    isInspect ? 'no-store' : 's-maxage=900, stale-while-revalidate=3600'
  );

  const apiKey = process.env.CENTRIS_API_KEY || '';
  const { odataRoot, propertyEndpoint } = resolveCentrisEndpoints(process.env.CENTRIS_API_URL);

  // Permet aussi à un webhook Centris / CRM authentifié de pousser des inscriptions en POST
  if (req.method === 'POST') {
    const expectedSecret = process.env.CENTRIS_SYNC_WEBHOOK_SECRET || process.env.CENTRIS_API_KEY || '';
    const authHeader = String(req.headers?.authorization || '').trim();
    const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    if (!expectedSecret || bearer !== expectedSecret) {
      return res.status(401).json({ ok: false, error: 'Autorisation requise pour pousser des inscriptions.' });
    }

    try {
      const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const incoming = Array.isArray(payload.deals) ? payload.deals : Array.isArray(payload) ? payload : [];
      if (incoming.length > 0) {
        edgeListingsCache.deals = incoming.map((item) => mapCentrisPropertyToHimalayaDeal(item, { apiKey }));
        edgeListingsCache.lastSync = new Date().toISOString();
      }
      return res.status(200).json({
        ok: true,
        synced_count: edgeListingsCache.deals.length,
        last_sync: edgeListingsCache.lastSync
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  }

  if (!apiKey) {
    return res.status(200).json({
      ok: true,
      centris_live: false,
      ready_for_key: true,
      last_sync: edgeListingsCache.lastSync,
      deals: edgeListingsCache.deals,
      ...(isInspect
        ? {
            endpoint_used: propertyEndpoint,
            strategy_used: null,
            total_records: 0,
            mapped_count: edgeListingsCache.deals.length,
            attempts: []
          }
        : {})
    });
  }

  const attempts = [];
  let strategyUsed = null;
  let records = [];
  let nextLink = null;

  try {
    for (let i = 0; i < QUERY_STRATEGIES.length; i++) {
      if (i > 0) await sleep(RATE_LIMIT_DELAY_MS);
      const strategy = QUERY_STRATEGIES[i];
      const url = buildStrategyUrl(propertyEndpoint, strategy);
      const result = await fetchCentrisJson(url, apiKey);

      attempts.push({ strategy: strategy.name, status: result.status, ok: result.ok });

      if (result.ok && result.data) {
        strategyUsed = strategy.name;
        const pageItems = Array.isArray(result.data.value)
          ? result.data.value
          : Array.isArray(result.data)
          ? result.data
          : [];
        records.push(...pageItems);
        nextLink = result.data['@odata.nextLink'] || null;
        break;
      }

      // Stop trying fallbacks on auth errors (401/403)
      if (result.status === 401 || result.status === 403) {
        break;
      }
    }

    let pageCount = 1;
    while (nextLink && pageCount < MAX_PAGES) {
      await sleep(RATE_LIMIT_DELAY_MS);
      const pageRes = await fetchCentrisJson(nextLink, apiKey);
      if (!pageRes.ok || !pageRes.data) break;
      const pageItems = Array.isArray(pageRes.data.value)
        ? pageRes.data.value
        : Array.isArray(pageRes.data)
        ? pageRes.data
        : [];
      records.push(...pageItems);
      nextLink = pageRes.data['@odata.nextLink'] || null;
      pageCount += 1;
    }

    let mediaByKey = new Map();
    let membersByKey = new Map();
    let citiesByKey = new Map();

    if (records.length > 0) {
      const hasEmbeddedMedia = records.some((r) => Array.isArray(r.Media) && r.Media.length > 0);
      if (!hasEmbeddedMedia) {
        const listingKeys = records.map((r) => r.ListingKey || r.ListingId).filter(Boolean);
        mediaByKey = await fetchSupplementaryByKeys(odataRoot, 'Media', 'ResourceRecordKey', listingKeys, apiKey);
      }

      const hasEmbeddedAgents = records.some(
        (r) =>
          (r.ListAgent && typeof r.ListAgent === 'object') ||
          (Array.isArray(r.ListAgentOffices) && r.ListAgentOffices.length > 0) ||
          Boolean(r.ListAgentFullName)
      );
      if (!hasEmbeddedAgents) {
        const memberKeys = records
          .flatMap((r) => [r.ListAgentKey, r.CoListAgentKey])
          .filter(Boolean);
        if (memberKeys.length > 0) {
          membersByKey = await fetchSupplementaryByKeys(odataRoot, 'Member', 'MemberKey', memberKeys, apiKey);
        }
      }

      const hasEmbeddedCities = records.some(
        (r) => (r.CityOrTownship && typeof r.CityOrTownship === 'object') || Boolean(r.City)
      );
      if (!hasEmbeddedCities) {
        const cityKeys = records.map((r) => r.CityOrTownshipKey).filter(Boolean);
        if (cityKeys.length > 0) {
          citiesByKey = await fetchSupplementaryByKeys(odataRoot, 'CityOrTownship', 'CityOrTownshipKey', cityKeys, apiKey);
        }
      }

      const mapped = records.map((raw) =>
        mapCentrisPropertyToHimalayaDeal(raw, { apiKey, mediaByKey, membersByKey, citiesByKey })
      );
      edgeListingsCache.deals = mapped;
      edgeListingsCache.lastSync = new Date().toISOString();

      if (isInspect) {
        const firstRaw = records[0] || {};
        return res.status(200).json({
          ok: true,
          centris_live: true,
          endpoint_used: propertyEndpoint,
          strategy_used: strategyUsed,
          total_records: records.length,
          mapped_count: mapped.length,
          last_sync: edgeListingsCache.lastSync,
          sample_raw_keys: Object.keys(firstRaw),
          sample_mapped: mapped[0] || null,
          attempts
        });
      }

      return res.status(200).json({
        ok: true,
        centris_live: true,
        last_sync: edgeListingsCache.lastSync,
        deals: mapped
      });
    }
  } catch {
    // Fallback sur le cache Edge si Centris met trop de temps à répondre
  }

  if (isInspect) {
    return res.status(200).json({
      ok: true,
      centris_live: Boolean(strategyUsed),
      endpoint_used: propertyEndpoint,
      strategy_used: strategyUsed,
      total_records: records.length,
      mapped_count: edgeListingsCache.deals.length,
      last_sync: edgeListingsCache.lastSync,
      sample_raw_keys: [],
      sample_mapped: edgeListingsCache.deals[0] || null,
      attempts
    });
  }

  return res.status(200).json({
    ok: true,
    centris_live: Boolean(strategyUsed),
    ready_for_key: false,
    last_sync: edgeListingsCache.lastSync,
    deals: edgeListingsCache.deals
  });
}
