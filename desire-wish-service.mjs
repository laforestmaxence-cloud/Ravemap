// Isolated host adapter. The host issues capabilities only after verifying its account.
import {randomBytes, createHash} from 'node:crypto';
import {accountFence} from './desire-wish-ledger.mjs';
import {accountId} from './desire-wish-model.mjs';

export function wishService(ledger, db, {now = Date.now, onErase} = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS wish_session (
    digest TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS wish_session_owner ON wish_session(owner);
  CREATE INDEX IF NOT EXISTS wish_session_expiry ON wish_session(expires);`);
  const lookup = db.prepare('SELECT owner, expires FROM wish_session WHERE digest=?');
  const purge = db.prepare('DELETE FROM wish_session WHERE expires<=?');
  const insert = db.prepare(`INSERT INTO wish_session(digest,owner,expires)
    SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM wish_retired WHERE fence=?)`);
  const removeOwner = db.prepare('DELETE FROM wish_session WHERE owner=?');
  const invalidate = db.prepare('DELETE FROM wish_session WHERE digest=?');
  const digest = token => createHash('sha256').update(token).digest('hex');
  function issue(owner, expires) {
    if (!accountId(owner) || !Number.isSafeInteger(expires) || expires <= now())
      throw new TypeError('Invalid session');
    purge.run(now());
    const token = randomBytes(32).toString('hex');
    if (!insert.run(digest(token), owner.toLowerCase(), expires, accountFence(owner)).changes)
      throw new TypeError('Account unavailable');
    return token;
  }
  function reply(status, body) {
    return Response.json(body, {status, headers: {'cache-control': 'no-store'}});
  }
  async function handle(request) {
    if (new URL(request.url).pathname !== '/private/wishes' || request.method !== 'POST')
      return reply(404, {ok:false});
    const match = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') ?? '');
    const key = match && digest(match[1]);
    const identity = () => {
      const session = key && lookup.get(key);
      if (session && session.expires > now()) return {known:true, id:session.owner, epoch:0};
      return {known:false};
    };
    if (!identity().known) return reply(401, {ok:false});
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
      return reply(415, {ok:false});
    const reader = request.body?.getReader();
    if (!reader) return reply(400, {ok:false});
    let body;
    try {
      const chunks = [];
      let size = 0;
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 2048) { await reader.cancel(); return reply(413, {ok:false}); }
        chunks.push(value);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { return reply(400, {ok:false}); }
    if (!identity().known) return reply(401, {ok:false});
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, {ok:false});
    const {action, geoId, category, consent, activity, replacement} = body;
    const scoped = ['propose','vote','confirm','withdraw','replace'].includes(action);
    const fields = scoped ? ['action','geoId','category','activity',...(action === 'withdraw' ? [] : ['consent']),...(action === 'replace' ? ['replacement'] : [])] : ['action'];
    if ((!scoped && !['list','erase','revoke'].includes(action)) || Object.keys(body).some(k => !fields.includes(k)))
      return reply(400, {ok:false});
    const member = ledger.open(identity, owner => {
      onErase?.(owner);
      removeOwner.run(owner);
    });
    try {
      const result = action === 'withdraw' ? member.withdraw(geoId, category, activity)
        : scoped ? member[action](geoId, category, consent, activity, replacement) : member[action]();
      return reply(result.ok ? 200 : result.reason === 'storage' ? 503 : result.reason === 'session' ? 401 : 409, result);
    } finally { member.close(); }
  }
  return {database:db, issue, invalidate(token) { invalidate.run(digest(token)); }, handle};
}
