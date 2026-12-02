import {preview} from './seo-f03-write.mjs';

const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const date = value => typeof value === 'string' && /T.*(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
const text = value => typeof value === 'string' && value.trim().length > 0;

// Offline export of public scheduled events. Verified geography comes from v272.
export function adapt(events, geography) {
  const geoByVenue = new Map(), duplicates = new Set(), rows = [], rejected = [];
  for (const geo of geography) {
    if (!uuid(geo?.venue_id)) continue;
    if (geoByVenue.has(geo.venue_id)) duplicates.add(geo.venue_id);
    geoByVenue.set(geo.venue_id, geo);
  }
  for (const event of events) {
    if (event?.publication_status !== 'published' || event.visibility !== 'public' || event.event_status !== 'scheduled') continue;
    const venue = event.venues, geo = geoByVenue.get(event.venue_id);
    const start = date(event.start_at), end = date(event.end_at);
    if (!uuid(event.id) || !uuid(event.venue_id) || venue?.id !== event.venue_id ||
        duplicates.has(event.venue_id) || !geo || geo.result !== 'matched' || venue.country_code !== 'FR' ||
        typeof geo.commune_code !== 'string' || !/^(?:\d{5}|2[AB]\d{3})$/.test(geo.commune_code) ||
        !Number.isFinite(venue.latitude) || !Number.isFinite(venue.longitude) ||
        Math.abs(venue.latitude) > 90 || Math.abs(venue.longitude) > 180 ||
        geo.latitude !== venue.latitude || geo.longitude !== venue.longitude ||
        !Number.isFinite(start) || !Number.isFinite(end) || end <= start || !text(event.title) || !text(venue.city)) {
      rejected.push(event.id);
      continue;
    }
    const region = typeof geo.region_code === 'string' && /^\d{2}$/.test(geo.region_code) && text(geo.region_name)
      ? {region: geo.region_name.trim(), regionCode: geo.region_code} : {};
    rows.push({
      id: event.id, title: event.title, city: venue.city, geoId: geo.commune_code, country: 'FR', ...region,
      category: event.category_id, categoryLabel: event.category_label,
      creative: ['art', 'workshop'].includes(event.category_id) && text(event.category_label),
      public: true, published: true, cancelled: false, deleted: false, start, end
    });
  }
  return {rows, rejected};
}

export function catalogPreview(events, geography, options) {
  const {rows, rejected} = adapt(events, geography);
  return preview(rows, {...options, complete: options.complete === true && rejected.length === 0});
}
