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
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise.' });
    }

    if (req.method === 'GET') {
      const [announcements, buyerRequests] = await Promise.all([
        sql`
          SELECT id, title, body, priority, pinned, author_id, author_name, created_at
          FROM portal_announcements
          ORDER BY pinned DESC, created_at DESC
          LIMIT 30
        `,
        sql`
          SELECT id, title, asset_type, regions, budget_min, budget_max, financing_status, notes, status,
                 broker_id, broker_name, broker_phone, broker_email, created_at, updated_at
          FROM portal_buyer_requests
          ORDER BY (status = 'Actif') DESC, updated_at DESC
          LIMIT 80
        `
      ]);

      return res.status(200).json({
        ok: true,
        announcements,
        buyerRequests: buyerRequests.map((r) => ({
          ...r,
          budget_min: Number(r.budget_min || 0) || 0,
          budget_max: Number(r.budget_max || 0) || 0
        }))
      });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const resource = String(body.resource || req.query?.resource || '').trim();

    if (req.method === 'POST') {
      if (resource === 'announcement') {
        if (broker.role !== 'admin') {
          return res.status(403).json({ ok: false, error: 'Seule la direction peut publier une annonce.' });
        }
        const title = String(body.title || '').trim();
        const textBody = String(body.body || '').trim();
        if (!title || !textBody) {
          return res.status(400).json({ ok: false, error: 'Titre et message requis.' });
        }
        const priority = body.priority === 'important' ? 'important' : 'normal';
        const pinned = Boolean(body.pinned);
        const id = `ann_${randomBytes(5).toString('hex')}`;

        const inserted = await sql`
          INSERT INTO portal_announcements (id, title, body, priority, pinned, author_id, author_name)
          VALUES (${id}, ${title}, ${textBody}, ${priority}, ${pinned}, ${broker.id}, ${broker.name})
          RETURNING *
        `;
        return res.status(201).json({ ok: true, announcement: inserted[0] });
      }

      if (resource === 'buyer_request') {
        const title = String(body.title || '').trim();
        if (!title) {
          return res.status(400).json({ ok: false, error: 'Titre de recherche acheteur requis.' });
        }
        const id = `buy_${randomBytes(5).toString('hex')}`;
        const assetType = String(body.asset_type || 'Commercial').trim();
        const regions = String(body.regions || '').trim();
        const budgetMin = Math.max(0, Number(body.budget_min || 0) || 0);
        const budgetMax = Math.max(0, Number(body.budget_max || 0) || 0);
        const financingStatus = String(body.financing_status || '').trim();
        const notes = String(body.notes || '').trim();

        const inserted = await sql`
          INSERT INTO portal_buyer_requests (
            id, title, asset_type, regions, budget_min, budget_max, financing_status, notes, status,
            broker_id, broker_name, broker_phone, broker_email
          )
          VALUES (
            ${id}, ${title}, ${assetType}, ${regions}, ${budgetMin}, ${budgetMax}, ${financingStatus}, ${notes}, 'Actif',
            ${broker.id}, ${broker.name}, ${broker.phone || ''}, ${broker.email || ''}
          )
          RETURNING *
        `;
        const row = inserted[0];
        return res.status(201).json({
          ok: true,
          buyerRequest: {
            ...row,
            budget_min: Number(row.budget_min || 0) || 0,
            budget_max: Number(row.budget_max || 0) || 0
          }
        });
      }

      return res.status(400).json({ ok: false, error: 'Ressource invalide.' });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const id = String(body.id || req.query?.id || '').trim();
      if (!id) {
        return res.status(400).json({ ok: false, error: 'Identifiant requis.' });
      }

      if (resource === 'announcement') {
        if (broker.role !== 'admin') {
          return res.status(403).json({ ok: false, error: 'Seule la direction peut modifier une annonce.' });
        }
        const updated = await sql`
          UPDATE portal_announcements
          SET pinned = ${Boolean(body.pinned)}
          WHERE id = ${id}
          RETURNING *
        `;
        if (updated.length === 0) return res.status(404).json({ ok: false, error: 'Annonce introuvable.' });
        return res.status(200).json({ ok: true, announcement: updated[0] });
      }

      if (resource === 'buyer_request') {
        const existing = await sql`SELECT * FROM portal_buyer_requests WHERE id = ${id} LIMIT 1`;
        if (existing.length === 0) return res.status(404).json({ ok: false, error: 'Recherche introuvable.' });
        if (existing[0].broker_id !== broker.id && broker.role !== 'admin') {
          return res.status(403).json({ ok: false, error: 'Vous ne pouvez modifier que vos propres recherches.' });
        }

        const nextStatus = ['Actif', 'Comblé', 'Archivé'].includes(body.status) ? body.status : existing[0].status;
        const updated = await sql`
          UPDATE portal_buyer_requests
          SET
            status = ${nextStatus},
            title = ${String(body.title ?? existing[0].title).trim()},
            asset_type = ${String(body.asset_type ?? existing[0].asset_type).trim()},
            regions = ${String(body.regions ?? existing[0].regions).trim()},
            budget_min = ${body.budget_min !== undefined ? Math.max(0, Number(body.budget_min) || 0) : Number(existing[0].budget_min || 0)},
            budget_max = ${body.budget_max !== undefined ? Math.max(0, Number(body.budget_max) || 0) : Number(existing[0].budget_max || 0)},
            financing_status = ${String(body.financing_status ?? existing[0].financing_status).trim()},
            notes = ${String(body.notes ?? existing[0].notes).trim()},
            updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        const row = updated[0];
        return res.status(200).json({
          ok: true,
          buyerRequest: {
            ...row,
            budget_min: Number(row.budget_min || 0) || 0,
            budget_max: Number(row.budget_max || 0) || 0
          }
        });
      }

      return res.status(400).json({ ok: false, error: 'Ressource invalide.' });
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) return res.status(400).json({ ok: false, error: 'Identifiant requis.' });

      if (resource === 'announcement') {
        if (broker.role !== 'admin') {
          return res.status(403).json({ ok: false, error: 'Seule la direction peut supprimer une annonce.' });
        }
        await sql`DELETE FROM portal_announcements WHERE id = ${id}`;
        return res.status(200).json({ ok: true, deletedId: id });
      }

      if (resource === 'buyer_request') {
        const existing = await sql`SELECT broker_id FROM portal_buyer_requests WHERE id = ${id} LIMIT 1`;
        if (existing.length === 0) return res.status(404).json({ ok: false, error: 'Recherche introuvable.' });
        if (existing[0].broker_id !== broker.id && broker.role !== 'admin') {
          return res.status(403).json({ ok: false, error: 'Vous ne pouvez supprimer que vos propres recherches.' });
        }
        await sql`DELETE FROM portal_buyer_requests WHERE id = ${id}`;
        return res.status(200).json({ ok: true, deletedId: id });
      }

      return res.status(400).json({ ok: false, error: 'Ressource invalide.' });
    }

    return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur serveur Hub Courtier' });
  }
}
