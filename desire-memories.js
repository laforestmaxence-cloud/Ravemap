(function (root) {
  'use strict';

  function recap(records, owner, year, now) {
    if (!Array.isArray(records) || typeof owner !== 'string' || !owner.trim() ||
        !Number.isInteger(year) || year < 1970 || year > 9999 || !Number.isFinite(now)) {
      throw Error('Contexte du carnet invalide');
    }
    const seen = new Map();
    for (const record of records) {
      if (record?.owner !== owner || typeof record.eventId !== 'string' || !record.eventId.trim() ||
          !['declared', 'verified'].includes(record.status) || record.cancelled !== false ||
          !Number.isFinite(record.endedAt) || record.endedAt < 0 || record.endedAt > now ||
          new Date(record.endedAt).getUTCFullYear() !== year) continue;
      const id = record.eventId.trim();
      if (!seen.has(id) || record.status === 'verified') seen.set(id, record.status);
    }
    const verified = [...seen.values()].filter(status => status === 'verified').length;
    return {year, total: seen.size, verified, declared: seen.size - verified,
      challenge: {target: 30, completed: Math.min(30, seen.size)}, visibility: 'private'};
  }

  // PostgreSQL timestamptz supplies an offset. Date-only or normalized invalid dates are ambiguous.
  function instant(value) {
    if (typeof value !== 'string') return NaN;
    const match = /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
    if (!match) return NaN;
    const day = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    if (day.getUTCFullYear() !== +match[1] || day.getUTCMonth() !== +match[2] - 1 || day.getUTCDate() !== +match[3]) return NaN;
    return Date.parse(value);
  }

  function coordinate(value, limit) {
    if (typeof value !== 'number' && !(typeof value === 'string' && /^[+-]?\d+(?:\.\d+)?$/.test(value))) return null;
    const number = Number(value);
    return Number.isFinite(number) && Math.abs(number) <= limit ? number : null;
  }

  const text = value => typeof value === 'string' ? value.trim() : '';

  // Read only the owner's declaration and its published event. Status fields on the declaration
  // itself (or catalog verification of the event) cannot attest that someone attended.
  function notebook(rows, owner, now) {
    if (!Array.isArray(rows) || typeof owner !== 'string' || !owner.trim() || !Number.isFinite(now)) throw Error('Carnet invalide');
    const memories = new Map(), places = new Map(), undated = new Set();
    for (const row of rows) {
      const id = text(row?.event_id), event = row?.events;
      if (!id || row.user_id !== owner || memories.has(id)) continue;
      if (event == null) {
        undated.add(id);
        continue;
      }
      if (event.id !== id || event.publication_status !== 'published' || event.visibility !== 'public' || event.event_status !== 'scheduled') continue;
      const declared = instant(row.created_at), started = instant(event.start_at), ended = instant(event.end_at);
      if (![declared, started, ended].every(Number.isFinite) || ended < started || ended > declared || declared > now || started < 0) {
        undated.add(id);
        continue;
      }
      const memory = {owner, eventId: id, title: text(event.title), status: 'declared', cancelled: false, endedAt: ended};
      memories.set(id, memory);
      undated.delete(id);
      if (event.category_id === 'online' || event.online_mode === 'online' || event.attribute_provenance?.online_v407?.mode === 'online') continue;
      const venue = event.venues;
      const latitude = coordinate(venue?.latitude, 90), longitude = coordinate(venue?.longitude, 180);
      const name = text(venue?.name), city = text(venue?.city), country = text(venue?.country_code);
      if (latitude === null || longitude === null || (!latitude && !longitude) || !name || !city || !country) continue;
      const key = JSON.stringify([country, city.toLowerCase(), name.toLowerCase(), latitude, longitude]);
      if (!places.has(key)) places.set(key, {name, city, country, latitude, longitude, visits: 0});
      places.get(key).visits++;
    }
    const records = [...memories.values()].sort((a, b) => b.endedAt - a.endedAt || a.eventId.localeCompare(b.eventId));
    return {records, places: [...places.values()].sort((a, b) => a.city.localeCompare(b.city, 'fr') || a.name.localeCompare(b.name, 'fr')), uncertain: undated.size};
  }

  root.TodayMemories = Object.freeze({recap, instant, notebook});
})(typeof window === 'undefined' ? globalThis : window);
