// Service-side adapter for a private SQLite database. Only a trusted host receives the
// operator capability. User sessions receive their own rows without cross-account counts.
import {createHash} from 'node:crypto';
import {accountId, changeStage, consentDuration, rejected, subject, validSession} from './desire-wish-model.mjs';

export function accountFence(id) {
  return createHash('sha256').update('today-wish-retired/' + id.toLowerCase()).digest('hex');
}

export function wishLedger(db, {territories, categories, minimum = 10, duration = consentDuration, now = Date.now}) {
  if (!Number.isSafeInteger(minimum) || minimum < 2 || !Number.isSafeInteger(duration)
      || duration <= 0 || duration > consentDuration) throw Error('Invalid demand policy');
  // These two lists are supplied by the host from its documented territory export and taxonomy.
  const allowedTerritories = new Set(territories);
  const allowedCategories = new Set(categories);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS wish_proposal (
      id INTEGER PRIMARY KEY AUTOINCREMENT, geo TEXT NOT NULL, category TEXT NOT NULL, topic TEXT NOT NULL,
      deadline INTEGER NOT NULL, minimum INTEGER NOT NULL CHECK(minimum >= 2),
      approved INTEGER NOT NULL DEFAULT 0, UNIQUE(geo, category, topic)
    );
    CREATE TABLE IF NOT EXISTS wish_member (
      proposal INTEGER REFERENCES wish_proposal(id) ON DELETE CASCADE,
      owner TEXT NOT NULL, label TEXT NOT NULL,
      stage TEXT NOT NULL CHECK(stage IN ('interest', 'voted', 'confirmed')),
      PRIMARY KEY (proposal, owner)
    );
    CREATE INDEX IF NOT EXISTS wish_owner ON wish_member(owner);
    CREATE INDEX IF NOT EXISTS wish_deadline ON wish_proposal(deadline);
    CREATE TABLE IF NOT EXISTS wish_retired (fence TEXT PRIMARY KEY);
  `);
  const query = sql => db.prepare(sql);

  const lookup = (g, c, k) => query('SELECT * FROM wish_proposal WHERE geo=? AND category=? AND topic=?').get(g, c, k);
  const eligible = `SELECT count(*) FROM wish_member m
    WHERE m.proposal=wish_proposal.id AND m.stage IN ('voted','confirmed')`;
  function clean() {
    db.exec(`DELETE FROM wish_proposal WHERE NOT EXISTS (SELECT 1 FROM wish_member WHERE proposal=wish_proposal.id);
      UPDATE wish_proposal SET approved=0 WHERE approved=1 AND (${eligible}) < max(10, minimum);`);
  }
  function transact(fn) {
    let owner = false;
    try {
      db.exec('BEGIN IMMEDIATE');
      owner = true;
      const t = now();
      if (!Number.isSafeInteger(t) || !Number.isSafeInteger(t + duration)) throw Error('Invalid time');
      const result = fn(t);
      db.exec('COMMIT');
      return result;
    } catch {
      if (owner && db.isTransaction) db.exec('ROLLBACK');
      return rejected('storage');
    }
  }
  const purge = t => query('DELETE FROM wish_proposal WHERE deadline <= ?').run(t);
  function open(identity, onErase) {
    const initial = {...identity()};
    const id = accountId(initial.id) ? initial.id.toLowerCase() : null;
    let closed = false;
    function run(action, geoId, category, consent, activity = '', replacement) {
      return transact(t => {
        if (closed || !validSession(identity, initial)
            || query('SELECT 1 FROM wish_retired WHERE fence=?').get(accountFence(id))) return rejected('session');
        if (action === 'erase' || action === 'revoke') {
          if (action === 'erase') {
            query('INSERT INTO wish_retired(fence) VALUES (?)').run(accountFence(id));
            onErase?.(id);
          }
          query('DELETE FROM wish_member WHERE owner=?').run(id);
          purge(t);
          clean();
          return {ok: true};
        }
        if (action === 'list') {
          const expired = query(`SELECT count(*) AS n FROM wish_member m JOIN wish_proposal p
            ON p.id=m.proposal WHERE m.owner=? AND p.deadline<=?`).get(id, t).n;
          purge(t);
          const rows = query(`SELECT p.geo AS geoId, p.category, m.label AS activity, m.stage, p.deadline AS expires
            FROM wish_member m JOIN wish_proposal p ON m.proposal=p.id
            WHERE m.owner=? ORDER BY p.deadline, p.id`).all(id).map(row => ({...row}));
          return {ok: true, rows, expired};
        }
        const topic = subject(geoId, category, activity);
        if (!topic || !allowedTerritories.has(geoId) || !allowedCategories.has(category)
            || (action !== 'withdraw' && consent !== true)) return rejected('invalid');
        let group = lookup(geoId, category, topic.key);
        const expired = group && group.deadline <= t;
        // An unrelated account cannot discover another account's expired request.
        const wasMine = expired && query('SELECT 1 FROM wish_member WHERE proposal=? AND owner=?').get(group.id, id);
        purge(t);
        if (expired) group = undefined;
        const entry = group && query('SELECT stage FROM wish_member WHERE proposal=? AND owner=?').get(group.id, id);
        if (action === 'replace') {
          const target = subject(geoId, category, replacement);
          if (!target || !target.activity || !entry || entry.stage !== 'interest') return rejected('invalid');
          if (target.key === topic.key) return rejected('duplicate');
          let dest = lookup(geoId, category, target.key);
          if (dest && query('SELECT 1 FROM wish_member WHERE proposal=? AND owner=?').get(dest.id,id)) return rejected('duplicate');
          if (!dest) {
            query('INSERT INTO wish_proposal(geo,category,topic,deadline,minimum) VALUES (?,?,?,?,?)').run(geoId,category,target.key,group.deadline,minimum);
            dest = lookup(geoId,category,target.key);
          }
          query("INSERT INTO wish_member(proposal,owner,label,stage) VALUES (?,?,?,'interest')").run(dest.id,id,target.activity);
          query('DELETE FROM wish_member WHERE proposal=? AND owner=?').run(group.id,id);
          clean();
          return {ok:true};
        }
        if (action === 'withdraw') {
          if (!entry) return rejected(wasMine ? 'expired' : 'missing');
          query('DELETE FROM wish_member WHERE proposal=? AND owner=?').run(group.id, id);
          clean();
          return {ok: true};
        }
        if (action === 'confirm' && wasMine) return rejected('expired');
        const next = changeStage(entry?.stage, action);
        if (!next.ok) return next;
        if (!group) {
          // The boundary depends only on the published period. A later member cannot infer
          // another person's submission time from their displayed expiry.
          const deadline = (Math.floor(t / duration) + 1) * duration;
          query('INSERT INTO wish_proposal(geo,category,topic,deadline,minimum) VALUES (?,?,?,?,?)')
            .run(geoId, category, topic.key, deadline, minimum);
          group = lookup(geoId, category, topic.key);
        }
        query(`INSERT INTO wish_member(proposal,owner,label,stage) VALUES (?,?,?,?)
          ON CONFLICT(proposal,owner) DO UPDATE SET stage=excluded.stage`).run(group.id, id, topic.activity, next.stage);
        return {ok: true};
      });
    }
    return {
      list: () => run('list'),
      propose: (g, c, consent, activity) => run('propose', g, c, consent, activity),
      vote: (g, c, consent, activity) => run('vote', g, c, consent, activity),
      confirm: (g, c, consent, activity) => run('confirm', g, c, consent, activity),
      replace: (g, c, consent, activity, replacement) => run('replace', g, c, consent, activity, replacement),
      withdraw: (g, c, activity) => run('withdraw', g, c, false, activity),
      revoke: () => run('revoke'),
      erase: () => run('erase'),
      close() { closed = true; }
    };
  }
  const operator = Object.freeze({
    // No arbitrary filters, participant identifiers, exact counts, free text or public statistics.
    // Review eligible requests by opaque id. A floor of ten applies to review, regardless of demand policy.
    review() {
      return transact(t => {
        purge(t);
        const rows = query(`SELECT id, geo AS geoId, category, minimum, approved, deadline AS expires
          FROM wish_proposal WHERE (${eligible}) >= max(10, minimum) ORDER BY id`).all()
          .map(({approved, ...row}) => ({...row, status: approved ? 'interest_confirmed' : 'threshold_reached'}));
        return {ok: true, rows};
      });
    },
    approve(id, consent) {
      if (!Number.isSafeInteger(id) || consent !== true) return rejected('invalid');
      return transact(t => {
        purge(t);
        const result = query(`UPDATE wish_proposal SET approved=1 WHERE id=? AND approved=0
          AND (${eligible}) >= max(10, minimum)`).run(id);
        return result.changes ? {ok: true} : rejected('unavailable');
      });
    }
  });
  return {open, operator};
}
