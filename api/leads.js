import { createHash } from 'node:crypto';
import nodemailer from 'nodemailer';
import { getAuthenticatedBroker } from './_portalAuth.js';
import { ensurePortalSchema } from './_portalDb.js';

/**
 * Vercel Serverless Function — Réception, Persistance Neon & Notification sécurisée des prospects Himalaya
 * Routes : GET / POST / PATCH / DELETE /api/leads
 */

const DEFAULT_AGENCY_EMAIL = 'info@himalayacorp.com';
const DEFAULT_CRM_WEBHOOK = 'https://himalaya-prospection.vercel.app/api/cloud-sync';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_STATUSES = new Set(['Nouveau', 'Contacté', 'Visite', 'Fermé']);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_PATTERN.test(value.trim());
}

function normText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getLeadIpKey(req) {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  const rawIp = fwd || req?.socket?.remoteAddress || 'unknown';
  return `lead_ip:${createHash('sha256').update(rawIp).digest('hex').slice(0, 16)}`;
}

async function checkAndRecordLeadRateLimit(sql, ipKey) {
  const rows = await sql`
    INSERT INTO portal_login_attempts (ip_key, fail_count, locked_until, updated_at)
    VALUES (${ipKey}, 1, NULL, NOW())
    ON CONFLICT (ip_key) DO UPDATE SET
      fail_count = CASE
        WHEN portal_login_attempts.updated_at < NOW() - INTERVAL '15 minutes' THEN 1
        ELSE portal_login_attempts.fail_count + 1
      END,
      locked_until = CASE
        WHEN (
          CASE
            WHEN portal_login_attempts.updated_at < NOW() - INTERVAL '15 minutes' THEN 1
            ELSE portal_login_attempts.fail_count + 1
          END
        ) > 12 THEN NOW() + INTERVAL '15 minutes'
        ELSE NULL
      END,
      updated_at = NOW()
    RETURNING fail_count, locked_until
  `;
  const row = rows[0];
  return Boolean(row?.locked_until && new Date(row.locked_until) > new Date());
}

export function buildRecipients(lead, agencyEmailSetting = process.env.LEAD_NOTIFICATION_EMAIL, allowedEmails = null) {
  const candidates = [];
  if (Array.isArray(lead?.broker_emails)) {
    candidates.push(...lead.broker_emails);
  }
  if (lead?.broker_email) {
    candidates.push(lead.broker_email);
  }

  const agencySetting = agencyEmailSetting ? String(agencyEmailSetting).trim() : '';
  if (agencySetting && agencySetting.toLowerCase() !== 'none' && agencySetting.toLowerCase() !== 'false') {
    candidates.push(...agencySetting.split(/[,;]/));
  }

  const seen = new Set();
  const recipients = [];
  for (const raw of candidates) {
    if (!isValidEmail(raw)) continue;
    const addr = raw.trim();
    const key = addr.toLowerCase();
    if (allowedEmails && !allowedEmails.has(key)) continue;
    if (!seen.has(key)) {
      seen.add(key);
      recipients.push(addr);
    }
  }

  if (recipients.length === 0) {
    recipients.push(DEFAULT_AGENCY_EMAIL);
  }
  return recipients;
}

function formatQuebecTimestamp(isoTimestamp) {
  try {
    return new Date(isoTimestamp).toLocaleString('fr-CA', {
      timeZone: 'America/Toronto',
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch {
    return String(isoTimestamp);
  }
}

function buildEmailSubject(leadData) {
  if (leadData.subject) {
    return sanitizeHeader(`[Prospect Himalaya] ${leadData.subject} — ${leadData.fullName}`);
  }
  const mlsSuffix = leadData.mlsNumber ? ` (#${leadData.mlsNumber})` : '';
  return sanitizeHeader(`[Prospect Himalaya] ${leadData.sourceLabel} — ${leadData.fullName}${mlsSuffix}`);
}

function buildEmailText(leadData) {
  const lines = [
    'IMMOBILIER HIMALAYA REAL ESTATE CORP. — NOUVEAU PROSPECT WEB',
    `Identifiant : ${leadData.leadId}`,
    `Source : ${leadData.sourceLabel}`,
    `Nom complet : ${leadData.fullName}`,
    `Courriel : ${leadData.email}`,
    `Téléphone : ${leadData.phone}`
  ];
  if (leadData.city) lines.push(`Secteur / Ville : ${leadData.city}`);
  if (leadData.franchiseName) lines.push(`Franchise / Bannière : ${leadData.franchiseName}`);
  lines.push(`Courtier(s) attitré(s) : ${leadData.broker}`);
  if (leadData.propertyTitle || leadData.mlsNumber) {
    lines.push(`Dossier / Propriété : ${leadData.propertyTitle || ''} ${leadData.mlsNumber ? `(Réf. #${leadData.mlsNumber})` : ''}`.trim());
  }
  if (leadData.message) {
    lines.push('', 'Détails :', leadData.message);
  }
  lines.push('', `Reçu le ${formatQuebecTimestamp(leadData.timestamp)}`);
  return lines.join('\n');
}

function buildEmailHtml(leadData) {
  const safeEmail = escapeHtml(leadData.email);
  const safePhone = escapeHtml(leadData.phone);
  const emailCell = isValidEmail(leadData.email)
    ? `<a href="mailto:${safeEmail}" style="color: #e3c485;">${safeEmail}</a>`
    : `<span style="color: #e4e4ea;">${safeEmail}</span>`;
  const phoneDigits = String(leadData.phone || '').replace(/[^\d+]/g, '');
  const phoneCell = phoneDigits
    ? `<a href="tel:${escapeHtml(phoneDigits)}" style="color: #e3c485;">${safePhone}</a>`
    : `<span style="color: #e4e4ea;">${safePhone}</span>`;

  const optionalRows = [];
  if (leadData.city) {
    optionalRows.push(`
      <tr>
        <td style="padding: 8px 0; color: #8a8a94;">Secteur / Ville :</td>
        <td style="padding: 8px 0; color: #ffffff;">${escapeHtml(leadData.city)}</td>
      </tr>`);
  }
  if (leadData.franchiseName) {
    optionalRows.push(`
      <tr>
        <td style="padding: 8px 0; color: #8a8a94;">Franchise / Bannière :</td>
        <td style="padding: 8px 0; color: #c8a45d; font-weight: 600;">${escapeHtml(leadData.franchiseName)}</td>
      </tr>`);
  }
  if (leadData.propertyTitle || leadData.mlsNumber) {
    const propertyText = `${leadData.propertyTitle || ''} ${leadData.mlsNumber ? `(Réf. #${leadData.mlsNumber})` : ''}`.trim();
    optionalRows.push(`
      <tr>
        <td style="padding: 8px 0; color: #8a8a94;">Dossier / Propriété :</td>
        <td style="padding: 8px 0; color: #ffffff;">${escapeHtml(propertyText)}</td>
      </tr>`);
  }

  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #09090b; color: #ffffff; border: 1px solid #c8a45d; border-radius: 8px; overflow: hidden;">
      <div style="background: #121215; padding: 20px 24px; border-bottom: 1px solid rgba(200,164,93,0.35);">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #c8a45d; font-weight: 700;">
          IMMOBILIER HIMALAYA REAL ESTATE CORP. &bull; NOUVEAU PROSPECT WEB
        </div>
        <h2 style="margin: 6px 0 0; font-size: 20px; color: #ffffff;">
          ${escapeHtml(leadData.sourceLabel)} &mdash; ${escapeHtml(leadData.fullName)}
        </h2>
      </div>
      <div style="padding: 24px; font-size: 14px; line-height: 1.6; color: #e4e4ea;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
          <tr>
            <td style="padding: 8px 0; color: #8a8a94; width: 38%;">Identifiant :</td>
            <td style="padding: 8px 0; color: #ffffff; font-weight: 600;">${escapeHtml(leadData.leadId)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #8a8a94;">Nom complet :</td>
            <td style="padding: 8px 0; color: #ffffff; font-weight: 600;">${escapeHtml(leadData.fullName)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #8a8a94;">Courriel :</td>
            <td style="padding: 8px 0;">${emailCell}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #8a8a94;">Téléphone :</td>
            <td style="padding: 8px 0;">${phoneCell}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #8a8a94;">Courtier(s) attitré(s) :</td>
            <td style="padding: 8px 0; color: #c8a45d; font-weight: 600;">${escapeHtml(leadData.broker)}</td>
          </tr>
          ${optionalRows.join('')}
        </table>
        ${
          leadData.message
            ? `<div style="background: #151519; border-left: 3px solid #c8a45d; padding: 14px 16px; border-radius: 4px; margin-top: 12px;">
                <div style="font-size: 11px; text-transform: uppercase; color: #c8a45d; font-weight: 700; margin-bottom: 6px;">Détails &amp; Demande :</div>
                <div style="white-space: pre-line; color: #c4c4cc;">${escapeHtml(leadData.message)}</div>
              </div>`
            : ''
        }
      </div>
      <div style="background: #050506; padding: 14px 24px; font-size: 12px; color: #8a8a94; border-top: 1px solid rgba(255,255,255,0.08);">
        Reçu le ${escapeHtml(formatQuebecTimestamp(leadData.timestamp))} &bull; Portail Web Immobilier Himalaya
      </div>
    </div>
  `;
}

async function sendViaResend({ to, replyTo, subject, html, text }) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return null;

  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'Portail Himalaya <notifications@himalayacorp.com>',
        to,
        reply_to: replyTo,
        subject,
        html,
        text
      })
    });
    if (emailRes.ok) {
      return { ok: true, provider: 'resend' };
    }
    const errText = await emailRes.text().catch(() => '');
    return {
      ok: false,
      provider: 'resend',
      error: `Resend HTTP ${emailRes.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'resend',
      error: err?.message || 'Resend request failed'
    };
  }
}

async function sendViaSmtp({ to, replyTo, subject, html, text }) {
  if (!isSmtpConfigured()) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : port === 465;
  const user = process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || process.env.RESEND_FROM_EMAIL || `Portail Himalaya <${user}>`;

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: {
        user,
        pass: process.env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from,
      to: to.join(', '),
      replyTo,
      subject,
      text,
      html
    });

    return { ok: true, provider: 'smtp' };
  } catch (err) {
    return {
      ok: false,
      provider: 'smtp',
      error: err?.message || 'SMTP send failed'
    };
  }
}

async function dispatchEmailNotification(mailPayload) {
  const transports = [sendViaResend, sendViaSmtp];
  let lastResult = null;

  for (const sendFn of transports) {
    const attempt = await sendFn(mailPayload);
    if (!attempt) continue;
    lastResult = attempt;
    if (attempt.ok) {
      return { sent: true, provider: attempt.provider, error: null };
    }
  }

  if (!lastResult) {
    return {
      sent: false,
      provider: 'none',
      error: 'Aucun fournisseur courriel configuré sur Vercel (RESEND_API_KEY ou SMTP).'
    };
  }

  return { sent: false, provider: lastResult.provider, error: lastResult.error };
}

function brokerOwnsLeadRow(row, broker) {
  if (!broker) return false;
  if (broker.role === 'admin') return true;
  if (row.broker_id && row.broker_id === broker.id) return true;
  const bEmail = String(broker.email || '').toLowerCase().trim();
  const emails = Array.isArray(row.broker_emails_json) ? row.broker_emails_json.map(e => String(e).toLowerCase()) : [];
  if (bEmail && emails.includes(bEmail)) return true;

  const target = normText(broker.name);
  const parts = target.split(/\s+/).filter(Boolean);
  const last = parts[parts.length - 1] || target;
  const assigned = normText(row.assigned_broker);
  return Boolean(assigned && target && (assigned.includes(target) || assigned.includes(last)));
}

function mapLeadRow(row) {
  return {
    id: row.id,
    source: row.source,
    type: row.lead_type || 'WEB',
    fullName: row.full_name,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    franchise_name: row.franchise_name,
    property_title: row.property_title,
    dealTitle: row.property_title,
    mls_number: row.mls_number,
    message: row.message,
    assigned_broker: row.assigned_broker,
    broker_id: row.broker_id,
    broker_emails: Array.isArray(row.broker_emails_json) ? row.broker_emails_json : [],
    status: row.status || 'Nouveau',
    notes: row.notes || '',
    created_at: row.created_at,
    updated_at: row.updated_at
  };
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
        return res.status(200).json({
          ok: true,
          status: 'ok',
          service: 'Himalaya Website 2.0 — Lead Gateway'
        });
      }

      const rows = await sql`
        SELECT * FROM portal_web_leads
        ORDER BY created_at DESC
        LIMIT 250
      `;
      const visible = rows.filter(r => brokerOwnsLeadRow(r, broker)).map(mapLeadRow);
      return res.status(200).json({ ok: true, leads: visible });
    }

    if (req.method === 'POST') {
      const lead = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

      // Honeypot anti-robot
      if (String(lead.website_hp || lead.hp_field || '').trim()) {
        return res.status(200).json({ ok: true, lead_id: 'filtered', email_sent: false });
      }

      const ipKey = getLeadIpKey(req);
      if (await checkAndRecordLeadRateLimit(sql, ipKey)) {
        return res.status(429).json({
          ok: false,
          error: 'Trop de requêtes envoyées récemment. Veuillez patienter quelques minutes.'
        });
      }

      const activeBrokers = await sql`
        SELECT id, name, email FROM portal_brokers WHERE active = TRUE
      `;
      const allowedEmails = new Set([DEFAULT_AGENCY_EMAIL.toLowerCase()]);
      for (const b of activeBrokers) {
        if (isValidEmail(b.email)) allowedEmails.add(String(b.email).trim().toLowerCase());
      }
      const extraEnv = String(process.env.LEAD_NOTIFICATION_EMAIL || '').trim();
      if (extraEnv && extraEnv.toLowerCase() !== 'none' && extraEnv.toLowerCase() !== 'false') {
        for (const addr of extraEnv.split(/[,;]/)) {
          if (isValidEmail(addr)) allowedEmails.add(addr.trim().toLowerCase());
        }
      }

      const timestamp = lead.created_at || new Date().toISOString();
      const leadId = String(lead.id || `WEB-${Date.now()}`).slice(0, 80);
      const sourceLabel = String(lead.source || lead.type || 'Portail Web Himalaya').slice(0, 120);
      const leadType = String(lead.type || lead.source || 'WEB').slice(0, 40);
      const fullName = String(lead.name || lead.fullName || 'Visiteur Web').slice(0, 160);
      const email = String(lead.email || '').slice(0, 180);
      const phone = String(lead.phone || '').slice(0, 60);
      const city = String(lead.city || '').slice(0, 120);
      const franchiseName = String(lead.franchise_name || '').slice(0, 120);
      const brokerLabel = String(lead.assigned_broker || lead.broker || 'Direction Himalaya (Montréal)').slice(0, 160);
      const propertyTitle = String(lead.property_title || lead.deal_title || '').slice(0, 220);
      const mlsNumber = String(lead.mls_number || lead.centris_number || '').slice(0, 60);
      const message = String(lead.message || lead.notes || '').slice(0, 4000);

      const recipients = buildRecipients(lead, process.env.LEAD_NOTIFICATION_EMAIL, allowedEmails);

      // Associer le prospect au courtier dans Neon
      const recipientSet = new Set(recipients.map(r => r.toLowerCase()));
      const normBroker = normText(brokerLabel);
      const matchedBroker = activeBrokers.find(
        b =>
          (b.email && recipientSet.has(String(b.email).toLowerCase())) ||
          (normBroker && normText(b.name) && normBroker.includes(normText(b.name)))
      );
      const matchedBrokerId = matchedBroker?.id || '';

      await sql`
        INSERT INTO portal_web_leads (
          id, source, lead_type, full_name, email, phone, city, franchise_name,
          property_title, mls_number, message, assigned_broker, broker_id,
          broker_emails_json, status, notes, created_at, updated_at
        )
        VALUES (
          ${leadId}, ${sourceLabel}, ${leadType}, ${fullName}, ${email}, ${phone}, ${city}, ${franchiseName},
          ${propertyTitle}, ${mlsNumber}, ${message}, ${brokerLabel}, ${matchedBrokerId},
          ${JSON.stringify(recipients)}::jsonb, 'Nouveau', '', ${timestamp}::timestamptz, NOW()
        )
        ON CONFLICT (id) DO NOTHING
      `;

      const normalizedLead = {
        ...lead,
        id: leadId,
        created_at: timestamp,
        source: sourceLabel,
        name: fullName,
        email: email || 'Non renseigné',
        phone: phone || 'Non renseigné',
        city: city || null,
        franchise_name: franchiseName || null,
        assigned_broker: brokerLabel,
        broker_emails: recipients,
        property_title: propertyTitle || null,
        mls_number: mlsNumber || null,
        message,
        origin: 'himalaya-website-vercel'
      };

      const deliveryResults = {
        lead_id: leadId,
        timestamp,
        email_sent: false,
        email_provider: 'none',
        email_recipients: recipients,
        email_error: null,
        webhook_forwarded: false
      };

      // 1. Pont automatique vers Himalaya Prospection Cloud
      const webhookUrl =
        process.env.CRM_WEBHOOK_URL ||
        process.env.PROSPECTION_REMOTE_URL ||
        DEFAULT_CRM_WEBHOOK;

      try {
        const whRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'ingest_web_lead',
            lead: normalizedLead
          }),
          signal: AbortSignal.timeout(5000)
        });
        deliveryResults.webhook_forwarded = whRes.ok;
      } catch {
        deliveryResults.webhook_forwarded = false;
      }

      // 2. Notification courriel HTML aux courtiers attitrés (liste blanche validée)
      const mailData = {
        leadId,
        timestamp,
        sourceLabel,
        subject: lead.subject || null,
        fullName,
        email: email || 'Non renseigné',
        phone: phone || 'Non renseigné',
        city: city || null,
        franchiseName: franchiseName || null,
        broker: brokerLabel,
        propertyTitle: propertyTitle || null,
        mlsNumber: mlsNumber || null,
        message
      };

      const emailOutcome = await dispatchEmailNotification({
        to: recipients,
        replyTo: isValidEmail(email) ? sanitizeHeader(email) : undefined,
        subject: buildEmailSubject(mailData),
        html: buildEmailHtml(mailData),
        text: buildEmailText(mailData)
      });

      deliveryResults.email_sent = emailOutcome.sent;
      deliveryResults.email_provider = emailOutcome.provider;
      deliveryResults.email_error = emailOutcome.error;

      return res.status(200).json({
        ok: true,
        ...deliveryResults
      });
    }

    // PATCH & DELETE exigent une session courtier authentifiée
    const broker = await getAuthenticatedBroker(req, sql);
    if (!broker) {
      return res.status(401).json({ ok: false, error: 'Connexion courtier requise.' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const id = String(req.query?.id || body.id || '').trim();
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Identifiant du prospect requis.' });
    }

    const existingRows = await sql`SELECT * FROM portal_web_leads WHERE id = ${id} LIMIT 1`;
    if (existingRows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Prospect introuvable.' });
    }
    const existing = existingRows[0];
    if (!brokerOwnsLeadRow(existing, broker)) {
      return res.status(403).json({ ok: false, error: 'Accès refusé à ce prospect.' });
    }

    if (req.method === 'PATCH') {
      const nextStatus = ALLOWED_STATUSES.has(body.status) ? body.status : existing.status;
      const nextNotes = body.notes !== undefined ? String(body.notes).slice(0, 2000) : existing.notes;
      const updated = await sql`
        UPDATE portal_web_leads
        SET status = ${nextStatus}, notes = ${nextNotes}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return res.status(200).json({ ok: true, lead: mapLeadRow(updated[0]) });
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM portal_web_leads WHERE id = ${id}`;
      return res.status(200).json({ ok: true, deletedId: id });
    }

    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Erreur serveur prospects'
    });
  }
}
