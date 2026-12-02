// Private identity exchange for the isolated RaveWish host.
import {verify} from 'node:crypto';
import {accountId} from './desire-wish-model.mjs';

export function wishExchange(service, publicKey, now = Date.now) {
  const db = service.database;
  if (publicKey?.type !== 'public' || publicKey.asymmetricKeyType !== 'ed25519')
    throw new TypeError('Expected a pinned Ed25519 public key');
  db.exec(`CREATE TABLE IF NOT EXISTS wish_used_grant (
    id TEXT PRIMARY KEY, expires INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS wish_used_expiry ON wish_used_grant(expires);`);
  const purge = db.prepare('DELETE FROM wish_used_grant WHERE expires <= ?');
  const consume = db.prepare('INSERT INTO wish_used_grant VALUES (?, ?) ON CONFLICT(id) DO NOTHING');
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
    if (!Number.isSafeInteger(time)) return null;
    if (db.isTransaction) return null;
    let started = false;
    try {
      db.exec('BEGIN IMMEDIATE');
      started = true;
      const lockedTime = now();
      if (!Number.isSafeInteger(lockedTime) || lockedTime < claims.iat || lockedTime >= claims.exp) {
        db.exec('ROLLBACK');
        return null;
      }
      purge.run(lockedTime);
      if (!consume.run(claims.jti.toLowerCase(), claims.exp).changes) {
        db.exec('ROLLBACK');
        return null;
      }
      const token = service.issue(claims.sub, claims.exp);
      if (typeof previous === 'string' && /^[a-f0-9]{64}$/.test(previous)) service.invalidate(previous);
      db.exec('COMMIT');
      return token;
    } catch {
      if (started && db.isTransaction) db.exec('ROLLBACK');
      return null;
    }
  };
}
