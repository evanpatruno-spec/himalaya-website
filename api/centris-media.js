import { verifyCentrisMediaParams } from './_centrisMediaSign.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = process.env.CENTRIS_API_KEY;
  const u = typeof req.query?.u === 'string' ? req.query.u : '';
  const sig = typeof req.query?.sig === 'string' ? req.query.sig : '';

  const targetUrl = verifyCentrisMediaParams(u, sig, apiKey);
  if (!targetUrl) {
    return res.status(403).json({ ok: false, error: 'Signature invalide ou clé API absente' });
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        'User-Agent': 'HimalayaWebsiteMediaProxy/1.0'
      },
      signal: AbortSignal.timeout(10000)
    });

    if (!upstream.ok) {
      return res.status(upstream.status === 404 ? 404 : 502).json({
        ok: false,
        error: `Upstream media error (${upstream.status})`
      });
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return res.status(415).json({ ok: false, error: 'Unsupported media type' });
    }

    const arrayBuf = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    res.setHeader('Content-Type', contentType || 'image/jpeg');
    res.setHeader(
      'Cache-Control',
      'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000'
    );
    return res.status(200).send(buffer);
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err?.name === 'TimeoutError' ? 'Upstream media timeout' : 'Upstream media fetch failed'
    });
  }
}
