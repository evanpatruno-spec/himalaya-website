import { randomBytes } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { getAuthenticatedBroker } from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

const MAX_KIT_BYTES = 4 * 1024 * 1024;
const ALLOWED_KIT_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel.sheet.macroenabled.12',
  'text/html',
  'application/zip'
]);

function sanitizeFileName(rawName) {
  return String(rawName || 'document')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'document';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const sql = await ensurePortalSchema();
    const broker = await getAuthenticatedBroker(req, sql);
    if (!broker) {
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise pour accéder au Kit Himalaya.' });
    }

    if (req.method === 'GET') {
      const docs = await sql`
        SELECT id, title, category, description, file_name, file_url, file_size, mime_type, uploaded_by, is_builtin, download_count, created_at
        FROM portal_kit_docs
        ORDER BY category ASC, created_at DESC
      `;
      return res.status(200).json({ ok: true, docs });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const id = String(body.id || '').trim();
      if (body.action === 'track_download' && id) {
        const updated = await sql`
          UPDATE portal_kit_docs
          SET download_count = COALESCE(download_count, 0) + 1
          WHERE id = ${id}
          RETURNING id, download_count
        `;
        return res.status(200).json({
          ok: true,
          id,
          download_count: updated[0]?.download_count ?? null
        });
      }
      return res.status(400).json({ ok: false, error: 'Action invalide.' });
    }

    if (broker.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Seule la direction peut modifier le Kit de base Himalaya.' });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const title = String(body.title || '').trim();
      const category = String(body.category || 'Guides').trim();
      const description = String(body.description || '').trim();

      if (!title) {
        return res.status(400).json({ ok: false, error: 'Le titre du document est requis.' });
      }

      let fileUrl = String(body.externalUrl || body.fileUrl || '').trim();
      let fileName = sanitizeFileName(body.fileName || title);
      let mimeType = String(body.mimeType || 'application/octet-stream').toLowerCase().trim();
      let fileSize = Number(body.fileSize || 0) || 0;

      if (body.fileBase64) {
        if (!ALLOWED_KIT_MIME.has(mimeType)) {
          return res.status(400).json({ ok: false, error: `Format de fichier non autorisé (${mimeType}).` });
        }
        const rawBase64 = String(body.fileBase64).replace(/^data:[^;]+;base64,/, '').trim();
        const buffer = Buffer.from(rawBase64, 'base64');
        if (buffer.length === 0 || buffer.length > MAX_KIT_BYTES) {
          return res.status(413).json({
            ok: false,
            error: 'Fichier trop volumineux (max 4 Mo en upload direct). Pour un gros fichier d’imprimerie, utilisez un lien Drive/Cloud.'
          });
        }

        const blob = await put(`kit/${Date.now()}_${fileName}`, buffer, {
          access: 'public',
          contentType: mimeType,
          addRandomSuffix: true
        });
        fileUrl = blob.url;
        fileSize = buffer.length;
      } else if (!fileUrl || (!fileUrl.startsWith('https://') && !fileUrl.startsWith('/'))) {
        return res.status(400).json({ ok: false, error: 'Fichier ou URL HTTPS valide requis.' });
      }

      const id = `kit_${randomBytes(6).toString('hex')}`;
      const inserted = await sql`
        INSERT INTO portal_kit_docs (id, title, category, description, file_name, file_url, file_size, mime_type, uploaded_by, is_builtin)
        VALUES (${id}, ${title}, ${category}, ${description}, ${fileName}, ${fileUrl}, ${fileSize}, ${mimeType}, ${broker.name}, FALSE)
        RETURNING id, title, category, description, file_name, file_url, file_size, mime_type, uploaded_by, is_builtin, download_count, created_at
      `;

      return res.status(201).json({ ok: true, doc: inserted[0] });
    }

    if (req.method === 'DELETE') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) {
        return res.status(400).json({ ok: false, error: 'Identifiant du document requis.' });
      }

      const rows = await sql`SELECT id, file_url FROM portal_kit_docs WHERE id = ${id} LIMIT 1`;
      if (rows.length === 0) {
        return res.status(404).json({ ok: false, error: 'Document introuvable.' });
      }

      const fileUrl = rows[0].file_url || '';
      if (fileUrl.includes('.blob.vercel-storage.com')) {
        try {
          await del(fileUrl);
        } catch {
          // Ignore si le blob n'existe plus
        }
      }

      await sql`DELETE FROM portal_kit_docs WHERE id = ${id}`;
      return res.status(200).json({ ok: true, deletedId: id });
    }

    return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur serveur Kit Himalaya' });
  }
}
