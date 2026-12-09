import { createHmac, timingSafeEqual } from 'node:crypto';

function isPrivateOrLocalHost(hostname) {
  if (!hostname) return true;
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  if (
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    host.startsWith('0.')
  ) {
    return true;
  }

  // RFC1918 172.16.0.0/12
  const m172 = host.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }

  // IPv6 ULA / link-local
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }

  return false;
}

function isValidPublicHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isPrivateOrLocalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function computeSignature(encodedUrl, secret) {
  return createHmac('sha256', String(secret))
    .update(encodedUrl)
    .digest('hex')
    .slice(0, 32);
}

/**
 * Encode une URL média Centris et génère un chemin signé vers /api/centris-media
 * afin de ne jamais exposer ni hotlinker directement les URLs média Centris.
 */
export function signCentrisMediaPath(rawUrl, secret) {
  if (!secret || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!isValidPublicHttpsUrl(trimmed)) return '';

  const u = Buffer.from(trimmed, 'utf8').toString('base64url');
  const sig = computeSignature(u, secret);
  return `/api/centris-media?u=${u}&sig=${sig}`;
}

/**
 * Vérifie la signature HMAC-SHA256 en temps constant et valide l'URL cible.
 * Retourne l'URL HTTPS décodée ou null si invalide.
 */
export function verifyCentrisMediaParams(u, sig, secret) {
  if (!secret || typeof u !== 'string' || typeof sig !== 'string' || !u || !sig) {
    return null;
  }

  const expected = computeSignature(u, secret);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = Buffer.from(u, 'base64url').toString('utf8');
    if (!isValidPublicHttpsUrl(decoded)) return null;
    return decoded;
  } catch {
    return null;
  }
}
