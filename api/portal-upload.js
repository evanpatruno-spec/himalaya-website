import { put } from '@vercel/blob';
import { getAuthenticatedBroker } from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

const LISTING_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif'
]);

const KIT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip'
]);

const MAX_BYTES = 3.8 * 1024 * 1024; // Sous la limite de corps Vercel (4.5 Mo)

function sanitizeFileName(rawName) {
  return String(rawName || 'fichier')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'fichier';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
  }

  try {
    const sql = await ensurePortalSchema();
    const broker = await getAuthenticatedBroker(req, sql);
    if (!broker) {
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise.' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const folder = body.folder === 'kit' ? 'kit' : 'listings';

    if (folder === 'kit' && broker.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Seule la direction peut ajouter des fichiers au Kit.' });
    }

    const mimeType = String(body.mimeType || '').toLowerCase().trim();
    const allowedSet = folder === 'kit' ? KIT_MIME_TYPES : LISTING_MIME_TYPES;
    if (!allowedSet.has(mimeType)) {
      return res.status(400).json({ ok: false, error: `Format de fichier non supporté (${mimeType || 'inconnu'}).` });
    }

    const rawBase64 = String(body.fileBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!rawBase64) {
      return res.status(400).json({ ok: false, error: 'Contenu du fichier manquant.' });
    }

    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_BYTES) {
      return res.status(413).json({
        ok: false,
        error: 'Fichier trop volumineux (max ~3,8 Mo par fichier). Compressez l’image ou utilisez un lien externe pour les fichiers d’imprimerie très lourds.'
      });
    }

    const safeName = sanitizeFileName(body.fileName);
    const pathname = `${folder}/${broker.id}/${Date.now()}_${safeName}`;
    const blob = await put(pathname, buffer, {
      access: 'public',
      contentType: mimeType,
      addRandomSuffix: true
    });

    return res.status(200).json({
      ok: true,
      url: blob.url,
      pathname: blob.pathname,
      size: buffer.length
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur téléversement Vercel Blob' });
  }
}
