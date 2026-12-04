import {accountId, changeStage, consentDuration, rejected, subject, validSession} from './desire-wish-model.mjs';

const key = id => 'today:wish:v1:' + id;
const retired = id => 'today:c06:retired:' + id;
const lock = id => 'today:groups:v1:' + id;

function decode(raw) {
  const saved = raw == null ? [] : JSON.parse(raw);
  if (!Array.isArray(saved)) throw Error('Invalid wishes');
  return saved.map(row => {
    const topic = subject(row?.geoId, row?.category, row?.activity);
    // V1 stored only explicit votes, without an activity label or stage.
    const stage = row && Object.hasOwn(row, 'stage') ? row.stage : 'voted';
    if (!topic || !['interest', 'voted', 'confirmed'].includes(stage)
        || !Number.isSafeInteger(row.expires)) throw Error('Invalid wish');
    return {geoId: topic.geoId, category: topic.category, activity: topic.activity, stage, expires: row.expires};
  });
}

function matches(row, topic) {
  return row.geoId === topic.geoId && row.category === topic.category
    && subject(row.geoId, row.category, row.activity).key === topic.key;
}

export function bindStore(storage, identity, locks, now = Date.now) {
  function open() {
    const initial = {...identity()};
    const id = initial.id;
    let closed = false;

    async function run(action, geoId, category, consent, activity = '') {
      if (!locks?.request) return rejected('unavailable');
      if (!accountId(id)) return rejected('session');
      try {
        return await locks.request(lock(id), () => {
          if (closed || !validSession(identity, initial) || storage.getItem(retired(id)) === '1') {
            return rejected('session');
          }
          // Erasure also works on malformed or unreadable older records.
          if (action === 'revoke') {
            storage.removeItem(key(id));
            return {ok: true};
          }
          const t = now();
          if (!Number.isSafeInteger(t) || !Number.isSafeInteger(t + consentDuration)) return rejected('invalid');
          const saved = decode(storage.getItem(key(id)));
          const rows = saved.filter(row => row.expires > t);
          const expired = saved.length - rows.length;
          function persist() {
            if (rows.length) storage.setItem(key(id), JSON.stringify(rows));
            else storage.removeItem(key(id));
          }
          if (action === 'list') {
            if (expired) persist();
            return {ok: true, rows, expired};
          }
          const topic = subject(geoId, category, activity);
          if (!topic || (action !== 'withdraw' && consent !== true)) return rejected('invalid');
          const index = rows.findIndex(row => matches(row, topic));
          if (action === 'withdraw' || action === 'confirm') {
            if (index < 0 && saved.some(row => matches(row, topic))) {
              persist();
              return rejected('expired');
            }
          }
          if (action === 'withdraw') {
            if (index < 0) return rejected('missing');
            rows.splice(index, 1);
          } else {
            const next = changeStage(rows[index]?.stage, action);
            if (!next.ok) return next;
            if (index >= 0) rows[index].stage = next.stage;
            else rows.push({geoId, category, activity: topic.activity, stage: next.stage, expires: t + consentDuration});
          }
          persist();
          return {ok: true};
        });
      } catch {
        return rejected('storage');
      }
    }

    return {
      list: () => run('list'),
      propose: (g, c, consent, activity) => run('propose', g, c, consent, activity),
      vote: (g, c, consent, activity) => run('vote', g, c, consent, activity),
      confirm: (g, c, consent, activity) => run('confirm', g, c, consent, activity),
      withdraw: (g, c, activity) => run('withdraw', g, c, false, activity),
      revoke: () => run('revoke'),
      close() { closed = true; }
    };
  }

  async function erase(id) {
    if (!accountId(id) || !locks?.request) return false;
    try {
      return await locks.request(lock(id), () => {
        storage.setItem(retired(id), '1');
        storage.removeItem(key(id));
        return true;
      });
    } catch { return false; }
  }
  return {open, erase};
}
