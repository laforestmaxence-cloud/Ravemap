// Single-process identity exchange for the isolated RaveWish host.
import {verify} from 'node:crypto';
import {accountId} from './desire-wish-model.mjs';

export function wishExchange(service, publicKey, now = Date.now) {
  if (publicKey?.type !== 'public' || publicKey.asymmetricKeyType !== 'ed25519')
    throw new TypeError('Expected a pinned Ed25519 public key');
  const used = new Map();
  return function exchange(grant, signature, previous) {
    if (typeof grant !== 'string' || grant.length > 512 || typeof signature !== 'string'
        || !/^[A-Za-z0-9_-]{86}$/.test(signature)) return null;
    if (!verify(null, Buffer.from(grant), publicKey, Buffer.from(signature,'base64url'))) return null;
    let claims;
    try { claims = JSON.parse(grant); } catch { return null; }
    const time = now();
    if (claims?.aud !== 'today-wish-isolated' || !accountId(claims.sub) || !accountId(claims.jti)
        || !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp)
        || claims.iat > time || claims.exp <= time || claims.exp - claims.iat > 300000) return null;
    for (const [id, until] of used) if (until <= time) used.delete(id);
    const id = claims.jti.toLowerCase();
    if (used.has(id)) return null;
    const token = service.issue(claims.sub, claims.exp);
    used.set(id, claims.exp);
    if (typeof previous === 'string' && /^[a-f0-9]{64}$/.test(previous)) service.invalidate(previous);
    return token;
  };
}
