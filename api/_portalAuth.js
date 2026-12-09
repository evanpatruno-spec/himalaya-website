import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'himalaya_broker_session';
const SESSION_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 jours

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getSigningKey() {
  const raw =
    process.env.BROKER_AUTH_SECRET ||
    process.env.CENTRIS_API_KEY ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    '';
  if (!raw) return null;
  return createHash('sha256').update(`himalaya-portal-v1:${raw}`).digest();
}

export function signSessionToken(payloadObj, ttlSeconds = SESSION_TTL_SECONDS) {
  const key = getSigningKey();
  if (!key) {
    throw new Error('Clé de signature de session indisponible');
  }
  const body = {
    ...payloadObj,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  };
  const encodedBody = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = createHmac('sha256', key).update(encodedBody).digest('base64url');
  return `${encodedBody}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const key = getSigningKey();
  if (!key) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedBody, sig] = parts;
  if (!encodedBody || !sig) return null;

  try {
    const expectedSig = createHmac('sha256', key).update(encodedBody).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(Buffer.from(encodedBody, 'base64url').toString('utf8'));
    if (!payload || !payload.sub || !payload.exp) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req?.headers?.cookie || '';
  const result = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function setSessionCookie(res, token) {
  const isSecure =
    process.env.VERCEL === '1' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL_ENV === 'preview';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isSecure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isSecure =
    process.env.VERCEL === '1' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL_ENV === 'preview';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function sanitizeBrokerRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone || '',
    photo: row.photo || '/gx/00/defaut_courtier.jpg',
    role: row.role || 'broker',
    must_change_password: Boolean(row.must_change_password),
    active: row.active !== false
  };
}

export async function getAuthenticatedBroker(req, sql) {
  const cookies = parseCookies(req);
  let token = cookies[SESSION_COOKIE_NAME] || '';

  if (!token && typeof req?.headers?.authorization === 'string') {
    const auth = req.headers.authorization.trim();
    if (auth.toLowerCase().startsWith('bearer ')) {
      token = auth.slice(7).trim();
    }
  }

  const payload = verifySessionToken(token);
  if (!payload || !sql) return null;

  const rows = await sql`
    SELECT id, email, name, phone, photo, role, must_change_password, active, token_version
    FROM portal_brokers
    WHERE id = ${payload.sub} AND active = TRUE
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  if (Number(payload.tv || 1) !== Number(rows[0].token_version || 1)) {
    return null;
  }
  return sanitizeBrokerRow(rows[0]);
}
