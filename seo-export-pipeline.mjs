import {catalogPreview} from './seo-catalog-adapter.mjs';

export function decodeExport(text) {
  if (typeof text !== 'string') throw Error('Invalid export');
  const events = [], geography = [];
  let complete = false;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    if (complete || !row || !row.data || typeof row.data !== 'object' || Array.isArray(row.data)) throw Error('Invalid row');
    if (row.kind === 'event') events.push(row.data);
    else if (row.kind === 'geo') geography.push(row.data);
    else if (row.kind === 'complete') {
      if (row.data.version !== 1 || row.data.events !== events.length || row.data.geography !== geography.length) {
        throw Error('Incomplete export');
      }
      complete = true;
    } else throw Error('Unknown export kind');
  }
  return {events, geography, complete};
}

export function exportPreview(text, options) {
  const {events, geography, complete} = decodeExport(text);
  return catalogPreview(events, geography, {...options, complete: options.complete === true && complete});
}
