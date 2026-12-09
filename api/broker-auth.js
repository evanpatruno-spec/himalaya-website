import {
  clearSessionCookie,
  getAuthenticatedBroker,
  hashPassword,
  sanitizeBrokerRow,
  setSessionCookie,
  signSessionToken,
  verifyPassword
} from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

function slugifyId(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const sql = await ensurePortalSchema();

    if (req.method === 'GET') {
      const broker = await getAuthenticatedBroker(req, sql);
      if (!broker) {
        return res.status(200).json({ ok: true, authenticated: false, broker: null });
      }

      if (req.query?.list_brokers === '1' && broker.role === 'admin') {
        const rows = await sql`
          SELECT id, email, name, phone, photo, role, must_change_password, active, created_at
          FROM portal_brokers
          ORDER BY (role = 'admin') DESC, name ASC
        `;
        return res.status(200).json({
          ok: true,
          authenticated: true,
          broker,
          brokers: rows.map(sanitizeBrokerRow)
        });
      }

      return res.status(200).json({ ok: true, authenticated: true, broker });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Méthode non autorisée' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const action = String(body.action || 'login').trim();

    if (action === 'logout') {
      clearSessionCookie(res);
      return res.status(200).json({ ok: true, authenticated: false, broker: null });
    }

    if (action === 'login') {
      const identifier = String(body.identifier || body.email || body.username || '')
        .trim()
        .toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return res.status(400).json({ ok: false, error: 'Identifiant et mot de passe requis.' });
      }

      let rows = await sql`
        SELECT id, email, name, phone, photo, role, password_hash, must_change_password, active
        FROM portal_brokers
        WHERE active = TRUE AND (LOWER(email) = ${identifier} OR LOWER(id) = ${identifier})
        LIMIT 2
      `;

      // Support du prénom seul s'il est unique (ex: "roger", "evan")
      if (rows.length === 0 && !identifier.includes('@') && !identifier.includes(' ')) {
        const firstNameRows = await sql`
          SELECT id, email, name, phone, photo, role, password_hash, must_change_password, active
          FROM portal_brokers
          WHERE active = TRUE AND LOWER(SPLIT_PART(name, ' ', 1)) = ${identifier}
          LIMIT 2
        `;
        if (firstNameRows.length === 1) {
          rows = firstNameRows;
        }
      }

      if (rows.length === 0) {
        return res.status(401).json({ ok: false, error: 'Identifiants invalides ou compte inactif.' });
      }

      const user = rows[0];
      if (!verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ ok: false, error: 'Identifiants invalides ou compte inactif.' });
      }

      const token = signSessionToken({
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      });
      setSessionCookie(res, token);

      return res.status(200).json({
        ok: true,
        authenticated: true,
        broker: sanitizeBrokerRow(user)
      });
    }

    // Toutes les actions suivantes exigent un courtier connecté
    const currentBroker = await getAuthenticatedBroker(req, sql);
    if (!currentBroker) {
      return res.status(401).json({ ok: false, error: 'Session expirée ou non connectée.' });
    }

    if (action === 'change_password') {
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) {
        return res.status(400).json({
          ok: false,
          error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.'
        });
      }

      const rows = await sql`
        SELECT password_hash FROM portal_brokers WHERE id = ${currentBroker.id} LIMIT 1
      `;
      if (rows.length === 0 || !verifyPassword(currentPassword, rows[0].password_hash)) {
        return res.status(403).json({ ok: false, error: 'Mot de passe actuel incorrect.' });
      }

      const nextHash = hashPassword(newPassword);
      const updated = await sql`
        UPDATE portal_brokers
        SET password_hash = ${nextHash}, must_change_password = FALSE, updated_at = NOW()
        WHERE id = ${currentBroker.id}
        RETURNING id, email, name, phone, photo, role, must_change_password, active
      `;

      return res.status(200).json({
        ok: true,
        broker: sanitizeBrokerRow(updated[0])
      });
    }

    // Actions d'administration réservées à la direction
    if (currentBroker.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Accès réservé à la direction.' });
    }

    if (action === 'admin_create_broker') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const role = body.role === 'admin' ? 'admin' : 'broker';
      const tempPassword = String(body.tempPassword || process.env.BROKER_INITIAL_PASSWORD || 'Himalaya2026!');

      if (!name || !email || !email.includes('@')) {
        return res.status(400).json({ ok: false, error: 'Nom complet et courriel valide requis.' });
      }
      if (tempPassword.length < 6) {
        return res.status(400).json({ ok: false, error: 'Mot de passe temporaire trop court (min 6 caractères).' });
      }

      const baseId = slugifyId(name) || `courtier_${Date.now()}`;
      const existing = await sql`
        SELECT id FROM portal_brokers WHERE id = ${baseId} OR LOWER(email) = ${email} LIMIT 1
      `;
      if (existing.length > 0) {
        return res.status(409).json({ ok: false, error: 'Un courtier avec ce nom ou courriel existe déjà.' });
      }

      const hash = hashPassword(tempPassword);
      const inserted = await sql`
        INSERT INTO portal_brokers (id, email, name, phone, photo, role, password_hash, must_change_password, active)
        VALUES (${baseId}, ${email}, ${name}, ${phone}, '/gx/00/defaut_courtier.jpg', ${role}, ${hash}, TRUE, TRUE)
        RETURNING id, email, name, phone, photo, role, must_change_password, active
      `;

      return res.status(201).json({ ok: true, created: sanitizeBrokerRow(inserted[0]) });
    }

    if (action === 'admin_reset_password') {
      const brokerId = String(body.brokerId || '').trim();
      const tempPassword = String(body.tempPassword || process.env.BROKER_INITIAL_PASSWORD || 'Himalaya2026!');
      if (!brokerId || tempPassword.length < 6) {
        return res.status(400).json({ ok: false, error: 'Identifiant courtier et mot de passe (min 6) requis.' });
      }

      const hash = hashPassword(tempPassword);
      const updated = await sql`
        UPDATE portal_brokers
        SET password_hash = ${hash}, must_change_password = TRUE, updated_at = NOW()
        WHERE id = ${brokerId}
        RETURNING id, email, name, phone, photo, role, must_change_password, active
      `;
      if (updated.length === 0) {
        return res.status(404).json({ ok: false, error: 'Courtier introuvable.' });
      }
      return res.status(200).json({ ok: true, updated: sanitizeBrokerRow(updated[0]) });
    }

    if (action === 'admin_toggle_broker') {
      const brokerId = String(body.brokerId || '').trim();
      const active = Boolean(body.active);
      if (!brokerId) {
        return res.status(400).json({ ok: false, error: 'Identifiant courtier requis.' });
      }
      if (brokerId === currentBroker.id && !active) {
        return res.status(400).json({ ok: false, error: 'Impossible de désactiver votre propre compte administrateur.' });
      }

      const updated = await sql`
        UPDATE portal_brokers
        SET active = ${active}, updated_at = NOW()
        WHERE id = ${brokerId}
        RETURNING id, email, name, phone, photo, role, must_change_password, active
      `;
      if (updated.length === 0) {
        return res.status(404).json({ ok: false, error: 'Courtier introuvable.' });
      }
      return res.status(200).json({ ok: true, updated: sanitizeBrokerRow(updated[0]) });
    }

    return res.status(400).json({ ok: false, error: 'Action inconnue.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Erreur serveur auth courtier' });
  }
}
