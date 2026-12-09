import { randomBytes } from 'node:crypto';
import { getAuthenticatedBroker } from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const sql = await ensurePortalSchema();
    const broker = await getAuthenticatedBroker(req, sql);
    if (!broker) {
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise pour accéder à l’Académie Himalaya.' });
    }

    if (req.method === 'GET') {
      const items = await sql`
        SELECT id, kind, title, category, badge, author, read_time, summary, content_json, created_at, updated_at
        FROM portal_academy_items
        ORDER BY kind ASC, created_at ASC
      `;
      return res.status(200).json({ ok: true, items });
    }

    if (broker.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Seule la direction peut modifier les guides et scripts.' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    if (req.method === 'POST') {
      const kind = body.kind === 'script' ? 'script' : 'sop';
      const title = String(body.title || '').trim();
      const category = String(body.category || (kind === 'script' ? 'Appel Téléphonique' : 'Prospection & Mandats')).trim();
      if (!title) {
        return res.status(400).json({ ok: false, error: 'Titre requis.' });
      }

      const id = `${kind}_${randomBytes(5).toString('hex')}`;
      const contentJson = body.content_json && typeof body.content_json === 'object' ? body.content_json : {};

      const inserted = await sql`
        INSERT INTO portal_academy_items (id, kind, title, category, badge, author, read_time, summary, content_json)
        VALUES (
          ${id}, ${kind}, ${title}, ${category},
          ${String(body.badge || '').trim()},
          ${String(body.author || broker.name).trim()},
          ${String(body.read_time || '4 min').trim()},
          ${String(body.summary || '').trim()},
          ${JSON.stringify(contentJson)}::jsonb
        )
        RETURNING *
      `;
      return res.status(201).json({ ok: true, item: inserted[0] });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = String(body.id || req.query?.id || '').trim();
      if (!id) return res.status(400).json({ ok: false, error: 'Identifiant requis.' });

      const existing = await sql`SELECT * FROM portal_academy_items WHERE id = ${id} LIMIT 1`;
      if (existing.length === 0) return res.status(404).json({ ok: false, error: 'Élément introuvable.' });

      const cur = existing[0];
      const updated = await sql`
        UPDATE portal_academy_items
        SET
          title = ${String(body.title ?? cur.title).trim()},
          category = ${String(body.category ?? cur.category).trim()},
          badge = ${String(body.badge ?? cur.badge).trim()},
          author = ${String(body.author ?? cur.author).trim()},
          read_time = ${String(body.read_time ?? cur.read_time).trim()},
          summary = ${String(body.summary ?? cur.summary).trim()},
          content_json = ${JSON.stringify(body.content_json ?? cur.content_json)}::jsonb,
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return res.status(200).json({ ok: true, item: updated[0] });
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) return res.status(400).json({ ok: false, error: 'Identifiant requis.' });
      await sql`DELETE FROM portal_academy_items WHERE id = ${id}`;
      return res.status(200).json({ ok: true, deletedId: id });
    }

    return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur serveur Académie Himalaya' });
  }
}
