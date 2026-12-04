export const consentDuration = 30 * 24 * 60 * 60 * 1000;

export function accountId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export function subject(geoId, category, activity = '') {
  if (typeof geoId !== 'string' || !/^FR-(?:\d{5}|2[AB]\d{3})$/.test(geoId)
      || typeof category !== 'string' || !/^[a-z]{1,30}$/.test(category)
      || typeof activity !== 'string' || activity.length > 160) return null;
  const label = activity.normalize('NFC').trim().replace(/ +/g, ' ');
  if (label && (label.length > 80 || !/^[\p{L}][\p{L}\p{M} ’'-]*$/u.test(label))) return null;
  // Match spelling variants only. Distinct activities in the same city remain independent.
  const key = label.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr')
    .replace(/[’' -]+/g, ' ').trim();
  return {geoId, category, activity: label, key};
}

export const rejected = reason => ({ok: false, reason});

export function changeStage(previous, action) {
  if (action === 'propose') return previous ? rejected('duplicate') : {ok: true, stage: 'interest'};
  if (action === 'vote') {
    if (previous === 'voted' || previous === 'confirmed') return rejected('duplicate');
    return {ok: true, stage: 'voted'};
  }
  if (action === 'confirm') {
    if (!previous) return rejected('missing');
    if (previous === 'confirmed') return rejected('duplicate');
    if (previous !== 'voted') return rejected('stage');
    return {ok: true, stage: 'confirmed'};
  }
  return rejected('invalid');
}

export function validSession(identity, initial) {
  const current = identity();
  return initial?.known === true && accountId(initial.id) && Number.isSafeInteger(initial.epoch)
    && current?.known === true && current.id === initial.id && current.epoch === initial.epoch;
}
