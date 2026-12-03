(function (root) {
  'use strict';
  const pageSize = 100;
  const eventFields = 'id,title,start_at,end_at,publication_status,visibility,event_status,category_id,online_mode:attribute_provenance->online_v407->>mode,venues(name,city,country_code,latitude,longitude)';

  function declarations(data, year, now) {
    if (!Array.isArray(data?.entries) || !Number.isInteger(year) || !Number.isFinite(now)) return null;
    const ids = new Set();
    for (const entry of data.entries) {
      const time = root.TodayMemories ? root.TodayMemories.instant(entry?.created_at) : Date.parse(entry?.created_at);
      if (typeof entry?.event_id === 'string' && entry.event_id.trim() && Number.isFinite(time) && time <= now && new Date(time).getUTCFullYear() === year) ids.add(entry.event_id.trim());
    }
    return {year, count: ids.size, partial: !Number.isSafeInteger(data.visits) || data.visits !== data.entries.length};
  }

  async function load(db, owner, active) {
    if (!active()) return null;
    if (typeof owner !== 'string' || !owner.trim()) throw Error('Compte requis');
    const rows = [];
    let last = null;
    while (active()) {
      let query = db.from('ravemap_exploration_log').select(`user_id,event_id,created_at,events(${eventFields})`).eq('user_id', owner).order('event_id', {ascending: true}).limit(pageSize);
      if (last !== null) query = query.gt('event_id', last);
      const response = await query;
      if (!active()) return null;
      if (response?.error || !Array.isArray(response?.data)) throw Error('Historique indisponible');
      const page = response.data;
      for (const row of page) {
        if (typeof row?.event_id !== 'string' || !row.event_id || row.user_id !== owner || (last !== null && row.event_id <= last)) throw Error('Historique incohérent');
        rows.push(row);
        last = row.event_id;
      }
      if (page.length < pageSize) return rows;
    }
    return null;
  }

  function element(doc, tag, content) {
    const node = doc.createElement(tag);
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function privateShare(doc, section, label, active, share, getText) {
    if (typeof share !== 'function') return;
    const button = element(doc, 'button', label);
    button.type = 'button';
    const status = element(doc, 'span');
    status.setAttribute?.('role', 'status');
    button.onclick = async () => {
      if (!active() || button.disabled) return;
      button.disabled = true;
      status.textContent = '';
      try {
        await share(getText());
      } catch (error) {
        if (active() && error?.name !== 'AbortError') status.textContent = 'Partage indisponible.';
      } finally {
        if (active()) button.disabled = false;
      }
    };
    section.append(button, status);
  }

  function declaredOutings(count) {
    return count + (count > 1 ? ' sorties déclarées' : ' sortie déclarée');
  }

  function map(doc, parent, places) {
    const section = element(doc, 'details');
    section.append(element(doc, 'summary', 'Ma carte de vie · privée'));
    if (!places.length) section.append(element(doc, 'p', 'Aucun lieu avec des coordonnées documentées dans ces souvenirs.'));
    else {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = (tag, attrs) => {
        const node = doc.createElementNS(ns, tag);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        return node;
      };
      const plane = svg('svg', {viewBox: '0 0 360 200', width: '100%', role: 'img', 'aria-label': 'Lieux de mes sorties déclarées, toutes années confondues'});
      plane.append(svg('image', {href: 'desire-memories-land.svg', width: 360, height: 200}));
      const list = element(doc, 'ul');
      for (const place of places) {
        const description = `${place.name}, ${place.city} (${place.country}) · ${declaredOutings(place.visits)}`;
        const pin = svg('circle', {cx: 180 + place.longitude * .9, cy: 100 - place.latitude * .9, r: 2, fill: '#472879', stroke: '#fff', 'stroke-width': .6});
        const title = svg('title', {});
        title.textContent = description;
        pin.append(title);
        plane.append(pin);
        list.append(element(doc, 'li', description));
      }
      section.append(plane, list);
    }
    parent.append(section);
  }

  // D09 has no verified attendance feed. Its private declaration channel cannot issue Prestige points.
  function collection(doc, parent, ranks) {
    const details = element(doc, 'details');
    details.append(element(doc, 'summary', 'B Prestige'), element(doc, 'p', 'Les déclarations du carnet donnent 0 point Prestige.'));
    if (ranks?.length) {
      const list = element(doc, 'ol');
      ranks.forEach((rank, index) => {
        const row = element(doc, 'li'), badge = element(doc, 'img');
        badge.alt = ''; badge.width = 32; badge.height = 32; badge.loading = 'lazy';
        badge.src = `design-system/prestige/${String(index + 1).padStart(2, '0')}.svg`;
        row.append(badge, element(doc, 'span', rank));
        list.append(row);
      });
      details.append(list);
    }
    parent.append(details);
  }

  function mount(doc, parent, data, active, share, now = Date.now(), journal) {
    const year = new Date(now).getUTCFullYear(), summary = declarations(data, year, now);
    if (!summary || !active()) return;
    const section = element(doc, 'section');
    section.append(element(doc, 'h3', 'Mon année avec Today — carnet privé'));
    if (!journal) {
      const text = `${summary.partial ? 'Au moins ' : ''}${summary.count} déclaration(s) enregistrée(s) en ${year} (UTC).`;
      section.append(element(doc, 'p', text), element(doc, 'p', 'La date de déclaration ne prouve pas la date de participation. Défi des 30 expériences : progression non calculable avec ces données.'));
      privateShare(doc, section, 'Partager volontairement mon nombre de déclarations', active, share, () => text);
    } else {
      const years = [...new Set([year, ...journal.records.map(r => new Date(r.endedAt).getUTCFullYear())])].sort((a, b) => b - a);
      const label = element(doc, 'label', 'Année du carnet (UTC) '), select = element(doc, 'select');
      for (const value of years) {
        const option = element(doc, 'option', String(value)); option.value = String(value); select.append(option);
      }
      select.value = String(year); label.append(select); section.append(label);
      const area = element(doc, 'div'); area.setAttribute('aria-live', 'polite');
      let shareText = '';
      function render() {
        if (!active()) return;
        const year = Number(select.value);
        if (!years.includes(year)) return;
        const recap = root.TodayMemories.recap(journal.records, journal.owner, year, now);
        const prefix = journal.uncertain || journal.partial ? 'Au moins ' : '';
        shareText = `Mon année avec Today · ${year} (UTC) · ${prefix}${declaredOutings(recap.declared)} avec une date de fin documentée.`;
        const challenge = element(doc, 'progress'); challenge.max = 30; challenge.value = recap.challenge.completed;
        challenge.setAttribute('aria-label', 'Défi des 30 expériences déclarées');
        const memories = element(doc, 'ul');
        for (const record of journal.records.filter(r => new Date(r.endedAt).getUTCFullYear() === year)) {
          const date = new Intl.DateTimeFormat('fr', {dateStyle: 'medium', timeZone: 'UTC'}).format(record.endedAt);
          memories.append(element(doc, 'li', `${date} · ${record.title || 'Titre non renseigné'} · participation déclarée`));
        }
        area.replaceChildren(element(doc, 'p', shareText), element(doc, 'p', `Défi des 30 expériences · ${prefix}${recap.challenge.completed} / 30`), challenge, element(doc, 'h4', 'Mes souvenirs'), memories);
        if (journal.uncertain || journal.partial) area.append(element(doc, 'p', 'Certaines déclarations ne peuvent pas être rattachées à une expérience terminée et datée.'));
      }
      select.onchange = render; render(); section.append(area);
      privateShare(doc, section, 'Partager uniquement le nombre de sorties de cette année', active, share, () => shareText);
      const browser = doc.defaultView;
      if (browser?.URL?.createObjectURL && browser.Blob) {
        const download = element(doc, 'button', 'Exporter mes souvenirs de cette année');
        const exportStatus = element(doc, 'span');
        exportStatus.setAttribute('role', 'status');
        download.type = 'button';
        download.onclick = () => {
          if (!active()) return;
          const selected = Number(select.value);
          if (!years.includes(selected)) return;
          const memories = journal.records.filter(r => new Date(r.endedAt).getUTCFullYear() === selected)
            .map(r => ({dateFinUTC: new Date(r.endedAt).toISOString(), titre: r.title, participation: 'déclarée'}));
          exportStatus.textContent = '';
          const link = element(doc, 'a');
          let url;
          try {
            const file = new browser.Blob([JSON.stringify({anneeUTC: selected, partiel: Boolean(journal.uncertain || journal.partial), souvenirs: memories}, null, 2)], {type: 'application/json'});
            url = browser.URL.createObjectURL(file);
            link.href = url; link.download = `today-souvenirs-${selected}.json`; section.append(link); link.click();
          } catch {
            exportStatus.textContent = 'Export indisponible. Tu peux réessayer.';
          } finally {
            link.remove();
            if (url) browser.setTimeout(() => browser.URL.revokeObjectURL(url), 1000);
          }
        };
        section.append(download, exportStatus);
      }
      map(doc, section, journal.places);
      collection(doc, section, journal.ranks);
    }
    parent.append(section);
  }

  async function show(doc, parent, data, active, share, db, owner, now = Date.now()) {
    if (!active()) return;
    const slot = element(doc, 'div'); parent.append(slot);
    const refresh = async () => {
      if (!active()) return;
      slot.replaceChildren(element(doc, 'p', 'Chargement des souvenirs…'));
      try {
        const rows = await load(db, owner, active);
        if (!active() || !rows) return;
        const journal = root.TodayMemories.notebook(rows, owner, now);
        const ranks = await import('./design-system/prestige-v502.mjs').then(module => module.ranks, () => []);
        if (!active()) return;
        slot.replaceChildren();
        mount(doc, slot, data, active, share, now, {...journal, owner, ranks, partial: Number.isSafeInteger(data?.visits) && data.visits !== rows.length});
      } catch {
        if (!active()) return;
        slot.replaceChildren(); mount(doc, slot, data, active, share, now);
        const retry = element(doc, 'button', 'Réessayer de charger les souvenirs'); retry.type = 'button';
        retry.onclick = () => {
          if (retry.disabled || !active()) return;
          retry.disabled = true;
          return refresh();
        };
        slot.append(retry);
      }
    };
    await refresh();
  }

  root.TodayMemoriesUI = Object.freeze({declarations, load, mount, show});
})(typeof window === 'undefined' ? globalThis : window);
