import {entryLink} from './discovery-entry-v653.mjs';
import {categoryIntent, linkCityIntents} from './seo-city-taxonomy-v651.mjs';
import {applyGroupQuality} from './seo-quality-v649.mjs';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const validId = value => typeof value === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const validDate = value => Number.isFinite(value) && Number.isFinite(new Date(value).getTime());
export const isPagePath = path => typeof path === 'string' &&
  /^\/(evenements|villes|regions|categories|envies|envies-villes)\/[A-Za-z0-9-]+\.html$/.test(path);

function page(url, title, description, body, structured) {
  const json = JSON.stringify(structured).replace(/</g, '\\u003c');
  return {
    url,
    html: '<!doctype html><html lang="fr"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + escape(title) + '</title><meta name="description" content="' + escape(description) + '">' +
      '<link rel="canonical" href="' + escape(url) + '"><script type="application/ld+json">' + json +
      '</script></head><body><main><h1>' + escape(title) + '</h1>' + body + '</main></body></html>'
  };
}

function location(event) {
  const region = nonempty(event.region) ? ', ' + event.region.trim() : '';
  return event.city.trim() + ' (' + event.country + region + ')';
}

function groupLabels(events, key, label) {
  const labels = new Map();
  for (const event of events) {
    const id = key(event);
    if (!id) continue;
    if (!labels.has(id)) labels.set(id, new Set());
    labels.get(id).add(label(event));
  }
  return labels;
}

const cityId = event => event.country.toLowerCase() + '-' + event.geoId.toLowerCase();
const byDateAndId = (a, b) => a.start - b.start || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function generateV2(rows, {base, now, previous = [], complete = false, minGroupSize = 1, cityDesires = false, cityCategoryDesires = false, discoveryUrl = null}) {
  const origin = new URL(base);
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.hash ||
      origin.search || !validDate(now)) throw Error('Invalid configuration');
  const prefix = origin.href.replace(/\/$/, '');
  const pages = new Map();
  const groups = new Map();
  let snapshotComplete = complete === true;
  const ids = new Set();
  const duplicates = new Set();
  const upcoming = [];
  for (const event of rows) {
    if (!event || event.public !== true || event.published !== true ||
        event.cancelled !== false || event.deleted !== false) continue;
    if (!validDate(event.end) || !validDate(event.start) || event.end <= event.start ||
        !validId(event.id)) {
      snapshotComplete = false;
      continue;
    }
    if (event.end <= now) continue;
    if (ids.has(event.id)) duplicates.add(event.id);
    ids.add(event.id);
    if (!nonempty(event.title) || !validId(event.geoId) ||
        typeof event.country !== 'string' || !/^[A-Z]{2}$/.test(event.country) || !nonempty(event.city)) {
      snapshotComplete = false;
      continue;
    }
    upcoming.push(event);
  }
  const unique = upcoming.filter(event => !duplicates.has(event.id)).sort(byDateAndId);
  const cityLabels = groupLabels(unique, cityId, location);
  if (duplicates.size) snapshotComplete = false;

  function group(kind, id, label, event) {
    const path = '/' + kind + '/' + id + '.html';
    if (!groups.has(path)) groups.set(path, {labels: new Set(), events: []});
    groups.get(path).labels.add(label);
    groups.get(path).events.push(event);
  }

  for (const event of unique) {
    if (cityLabels.get(cityId(event)).size !== 1) {
      snapshotComplete = false;
      continue;
    }
    const label = location(event);
    const start = new Date(event.start).toISOString();
    const end = new Date(event.end).toISOString();
    const path = '/evenements/' + event.id + '.html';
    const url = prefix + path;
    const desc = event.descriptionPublic === true && nonempty(event.description)
      ? event.description.trim().slice(0, 2000) : '';
    const body = '<p>' + escape(label) + '</p><p><time datetime="' + start + '">' + start +
      '</time> — <time datetime="' + end + '">' + end + '</time></p>' +
      (desc ? '<p>' + escape(desc) + '</p>' : '');
    pages.set(path, page(url, event.title, desc || [event.title, label, start].join(' · '), body, {
      '@context': 'https://schema.org', '@type': 'Event', name: event.title, url, startDate: start,
      endDate: end, location: {'@type': 'Place', name: label}, ...(desc ? {description: desc} : {})
    }));
    group('villes', cityId(event), 'Sorties à ' + label, event);
    const intent = cityCategoryDesires === true ? categoryIntent(event) : null;
    if (intent) group('envies-villes', cityId(event) + '-' + intent.id, intent.label + ' à ' + label, event);
    if (validId(event.category)) {
      const category = nonempty(event.categoryLabel) ? event.categoryLabel.trim() : event.category;
      group('categories', event.category.toLowerCase(), 'Sorties · ' + category, event);
    }
    if (validId(event.regionCode) && nonempty(event.region)) {
      group('regions', event.country.toLowerCase() + '-' + event.regionCode.toLowerCase(),
        'Sorties en région · ' + event.region.trim(), event);
    }
    // Same editorial predicate as the "créatif" search in desire-c04.js.
    if (event.creative === true && ['art', 'workshop'].includes(event.category)) {
      group('envies', 'creatif', 'Envie d’une activité créative', event);
      if (cityDesires === true) group('envies-villes', cityId(event) + '-creatif', 'Activités créatives à ' + label, event);
    }
  }

  for (const [path, {labels, events}] of groups) {
    if (labels.size !== 1) {
      snapshotComplete = false;
      continue;
    }
    const [title] = labels;
    const links = events.map(event => {
      const url = prefix + '/evenements/' + event.id + '.html';
      const start = new Date(event.start).toISOString();
      return '<li><a href="' + escape(url) + '">' + escape(event.title) + '</a> · ' +
        escape(location(event)) + ' · <time datetime="' + start + '">' + start + '</time></li>';
    });
    const url = prefix + path;
    const schema = {
      '@context': 'https://schema.org', '@type': 'ItemList', name: title, url,
      itemListElement: events.map((event, index) => ({
        '@type': 'ListItem', position: index + 1, name: event.title,
        url: prefix + '/evenements/' + event.id + '.html'
      }))
    };
    const description = title + ' · ' + events.length + (events.length === 1 ? ' événement' : ' événements');
    pages.set(path, page(url, title, description, '<ul>' + links.join('') + '</ul>', schema));
  }
  for (const [path, group] of groups) {
    if (path.startsWith('/envies-villes/') && pages.has(path) && new Set(group.events.map(e => e.id)).size < 2) pages.delete(path);
  }
  applyGroupQuality(pages, groups, {minGroupSize});
  linkCityIntents(pages, groups);
  if (discoveryUrl !== null) {
    const target = new URL(discoveryUrl);
    if (target.origin !== origin.origin) throw Error('Discovery origin mismatch');
    for (const [path, group] of groups) {
      if (!pages.has(path) || !group.events.length) continue;
      const e = group.events[0], city = cityId(e);
      if (!group.events.every(row => cityId(row) === city)) continue;
      let category = null;
      if (path === '/villes/' + city + '.html') { /* city only */ }
      else if (path === '/envies-villes/' + city + '-creatif.html') category = 'creatif';
      else if (path === '/envies-villes/' + city + '-categorie-' + e.category + '.html' && group.events.every(row => row.category === e.category)) category = e.category;
      else continue;
      const url = entryLink(target.href, {city, category});
      const p = pages.get(path);
      pages.set(path, {...p, html: p.html.replace('</main>', '<p><a href="' + escape(url) + '">Personnaliser ma découverte</a></p></main>')});
    }
  }
  const active = [...pages.keys()].sort();
  const remove = snapshotComplete ? [...new Set(previous.filter(p => isPagePath(p) && !pages.has(p)))].sort() : [];
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    active.map(p => '<url><loc>' + escape(pages.get(p).url) + '</loc></url>').join('') + '</urlset>';
  return {pages, sitemap, manifest: {active, remove, complete: snapshotComplete}};
}
