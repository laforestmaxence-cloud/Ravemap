export function mount(doc,parent,api,territories,categories){
 const d=doc.createElement('details'),head=doc.createElement('summary'),body=doc.createElement('div');head.textContent='RaveWish — mes envies privées';d.append(head,body);parent.append(d);let rev=0;
 function render(){const v=++rev;body.replaceChildren();const p=doc.createElement('p');p.textContent='Prototype temporaire sur cet appareil, sans envoi ni réservation.';body.append(p);
 function select(items,label){const s=doc.createElement('select');s.setAttribute('aria-label',label);for(const item of items){const o=doc.createElement('option');o.value=item.id;o.textContent=item.label;s.append(o);}body.append(s);return s;}
 const geo=select(territories,'Territoire'),cat=select(categories,'Envie');const consent=doc.createElement('input'),l=doc.createElement('label');consent.type='checkbox';l.append(consent,doc.createTextNode('Je souhaite enregistrer cette envie pendant 30 jours'));body.append(l);
 function button(label,fn){const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(v===rev)fn();};body.append(b);}
 button('Ajouter mon envie',()=>{if(territories.some(t=>t.id===geo.value)&&categories.some(c=>c.id===cat.value)&&api.vote(geo.value,cat.value,consent.checked))render();else p.textContent='Envie non ajoutée : vérifie ton consentement et ta sélection.';});
 for(const row of api.list()){const n=doc.createElement('p');n.textContent=(territories.find(t=>t.id===row.geoId)?.label||row.geoId)+' — '+(categories.find(c=>c.id===row.category)?.label||row.category);body.append(n);button('Retirer cette envie',()=>{api.withdraw(row.geoId,row.category);render();});}}
 render();return {close(){api.close();rev++;body.replaceChildren();d.open=false;}};
}

import {bindStore} from './desire-wish-store.mjs';

const foldName = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim();
const communeCode = /^(?:\d{5}|2[AB]\d{3})$/;

export function communeIndex(data) {
 if (!Array.isArray(data)) throw new Error('Communes indisponibles');
 const byId = new Map(), conflicts = new Set();
 for (const row of data) {
  if (row?.country !== 'FR' || typeof row.code !== 'string' || !communeCode.test(row.code)
      || typeof row.label !== 'string' || !row.label.trim()) continue;
  const id = 'FR-' + row.code;
  const name = row.label.trim();
  if (byId.has(id) && byId.get(id).name !== name) conflicts.add(id);
  byId.set(id, {id, name, label: name + ' (' + row.code + ')', search: foldName(name) + ' ' + row.code.toLowerCase()});
 }
 for (const id of conflicts) byId.delete(id);
 if (!byId.size) throw new Error('Communes indisponibles');
 return byId;
}

const errors = {
 invalid: 'Vérifie la commune, le type d’activité, son nom et ton accord.',
 duplicate: 'Cette envie ou ce vote existe déjà sur ton compte.',
 expired: 'Cette demande a expiré.',
 missing: 'Cette demande a été retirée ou a expiré.',
 stage: 'Cette étape demande d’abord un vote.',
 session: 'La session a changé. Recharge tes envies.',
 network: 'Réponse du service indisponible. Actualise tes demandes pour vérifier leur enregistrement.',
 storage: 'Le stockage privé de cet appareil est indisponible.',
 unavailable: 'Le stockage privé nécessite un navigateur compatible.'
};

export function bindWishPanel(doc, host, {identity, storage, locks, categories, loadCommunes, now = Date.now, transport}) {
 const store = transport || bindStore(storage, identity, locks, now);
 const allowed = new Map(categories.map(item => [item.id, item.label]));
 function element(tag, label, parent) {
  const node = doc.createElement(tag);
  if (label) node.textContent = label;
  parent.append(node);
  return node;
 }
 const details = element('details', '', host);
 const summary = element('summary', 'RaveWish — demander une activité', details);
 const body = element('div', '', details);
 let generation = 0, session = null, expiryTimer = null, geoPromise = null, suggestion = '';
 function clear() {
  generation++;
  session?.close();
  session = null;
  clearTimeout(expiryTimer);
  body.replaceChildren();
 }
 function communes() {
  if (!geoPromise) geoPromise = Promise.resolve().then(loadCommunes).then(communeIndex).catch(error => {
   geoPromise = null;
   throw error;
  });
  return geoPromise;
 }
 function statusLine(message, parent) {
  const line = element('p', message, parent);
  line.setAttribute('role', 'status');
  line.setAttribute('aria-live', 'polite');
  return line;
 }
 function button(label, parent, click) {
  const control = element('button', label, parent);
  control.type = 'button';
  control.onclick = click;
  return control;
 }
 function inputWithLabel(label, tag, parent) {
  const wrap = element('label', label, parent);
  return element(tag, '', wrap);
 }
 async function refresh(notice = '') {
  clear();
  if (!details.open) return;
  const version = generation;
  const user = identity();
  if (!user?.known || !user.id) {
   statusLine('Connecte-toi pour retrouver tes demandes privées sur cet appareil.', body);
   return;
  }
  const current = () => {
   const active = identity();
   return version === generation && active?.known === true && active.id === user.id && active.epoch === user.epoch;
  };
  const s = store.open();
  session = s;
  body.setAttribute('aria-busy', 'true');
  statusLine('Chargement de tes demandes…', body);
  // A directory failure must never prevent access to existing votes or erasure.
  const [list, geo] = await Promise.all([s.list().catch(() => ({ok:false, reason:'storage'})), communes().catch(() => null)]);
  if (!current()) return;
  body.replaceChildren();
  body.setAttribute('aria-busy', 'false');
  const status = statusLine(notice, body);
  if (!list.ok) {
   status.textContent = errors[list.reason] || errors.storage;
   button('Réessayer', body, () => current() && refresh());
   return;
  }
  if (list.expired) status.textContent = [notice, 'Tes demandes arrivées à échéance ont été effacées.'].filter(Boolean).join(' ');
  let pending = false;
  async function act(run, success) {
   if (!current() || pending) return;
   pending = true;
   body.setAttribute('aria-busy', 'true');
   status.textContent = 'Enregistrement en cours…';
   const result = await Promise.resolve().then(run).catch(() => ({ok:false, reason:'storage'}));
   if (!current()) return;
   if (result.ok) {
    await refresh(success);
   } else if (['duplicate','expired','missing','stage','session'].includes(result.reason)) {
    await refresh(errors[result.reason]);
   } else {
    pending = false;
    body.setAttribute('aria-busy', 'false');
    status.textContent = errors[result.reason] || errors.storage;
    if (result.reason === 'network') button('Actualiser mes demandes', body, () => current() && refresh());
   }
  }
  element('p', transport ? 'Tes demandes restent privées dans le service de démonstration jusqu’à leur échéance. Aucune réservation ni prise de contact.' : 'Tes demandes restent sur cet appareil pendant 30 jours. Un vote et sa confirmation expriment ton intérêt. Aucune réservation ni prise de contact.', body);
  if (geo && allowed.size) {
   const form = element('form', '', body);
   const term = inputWithLabel('Rechercher une commune par nom ou code INSEE', 'input', form);
   term.type = 'search';
   term.autocomplete = 'off';
   const place = inputWithLabel('Commune de la demande', 'select', form);
   function options() {
    const query = foldName(term.value);
    place.replaceChildren();
    const placeholder = element('option', query.length < 2 ? 'Saisis au moins deux caractères' : 'Sélectionne ta commune', place);
    placeholder.value = '';
    if (query.length < 2) return;
    let count = 0;
    for (const item of geo.values()) {
     if (!item.search.includes(query)) continue;
     if (++count > 30) break;
     element('option', item.label, place).value = item.id;
    }
    if (!count) placeholder.textContent = 'Aucune commune trouvée';
    else if (count > 30) placeholder.textContent = 'Précise ta recherche ou choisis parmi ces communes';
   }
   options();
   term.oninput = options;
   const category = inputWithLabel('Type d’activité', 'select', form);
   for (const [id,label] of allowed) element('option', label, category).value = id;
   const name = inputWithLabel('Nom de l’activité souhaitée (facultatif)', 'input', form);
   name.maxLength = 80;
   name.autocomplete = 'off';
   name.value = suggestion;
   const consent = inputWithLabel(transport ? 'J’accepte de conserver cette demande dans le service privé de démonstration jusqu’à son échéance' : 'J’accepte de conserver cette demande sur cet appareil pendant 30 jours', 'input', form);
   consent.type = 'checkbox';
   const submit = element('button', 'Enregistrer mon envie', form);
   submit.type = 'submit';
   form.onsubmit = event => {
    event.preventDefault();
    if (!current() || pending) return;
    if (!geo.has(place.value) || !allowed.has(category.value) || !consent.checked) {
     status.textContent = errors.invalid;
     return;
    }
    const activity = name.value.trim();
    const territory = place.value, kind = category.value;
    act(() => s.propose(territory, kind, true, activity), 'Envie enregistrée. Tu peux maintenant voter pour elle.');
   };
  } else {
   element('p', 'Le répertoire des communes est indisponible. Tes demandes enregistrées restent accessibles.', body);
   button('Recharger les communes', body, () => current() && refresh());
  }
  if (!list.rows.length) element('p', 'Aucune demande en cours.', body);
  for (const row of list.rows) {
   const item = element('section', '', body);
   element('h3', row.activity || allowed.get(row.category) || row.category, item);
   const placeLabel = geo?.get(row.geoId)?.label || row.geoId;
   element('p', [placeLabel, allowed.get(row.category), 'Échéance le ' +
    new Date(row.expires).toLocaleDateString('fr-FR')].filter(Boolean).join(' · '), item);
   const label = {interest:'Envie enregistrée', voted:'Vote enregistré', confirmed:'Intérêt confirmé'}[row.stage];
   if (label) element('p', label, item);
   if (row.stage === 'interest') button('Voter pour cette demande', item, () =>
    act(() => s.vote(row.geoId, row.category, true, row.activity), 'Vote enregistré.'));
   if (row.stage === 'voted') button('Confirmer mon intérêt', item, () =>
    act(() => s.confirm(row.geoId, row.category, true, row.activity), 'Ton intérêt est confirmé.'));
   button(row.stage === 'confirmed' ? 'Révoquer mon intérêt et effacer la demande' : 'Retirer cette demande', item, () =>
    act(() => s.withdraw(row.geoId, row.category, row.activity), 'Demande et vote éventuel effacés.'));
  }
  if (list.rows.length) {
   const wipe = button('Effacer toutes mes demandes', body, () => {
    if (!current() || pending) return;
    wipe.disabled = true;
    const prompt = element('div', '', body);
    element('p', transport ? 'Effacer définitivement toutes tes demandes de ce compte de démonstration ?' : 'Effacer définitivement toutes tes demandes RaveWish de cet appareil ?', prompt);
    button('Annuler', prompt, () => { if (current()) { prompt.remove(); wipe.disabled = false; wipe.focus(); } });
    button('Confirmer l’effacement', prompt, () => act(() => s.revoke(), 'Toutes tes demandes ont été effacées.'));
   });
   const firstExpiry = Math.min(...list.rows.map(row => row.expires));
   expiryTimer = setTimeout(() => { if (current()) refresh(); }, Math.min(2147483647, Math.max(1, firstExpiry - now())));
  }
 }
 details.ontoggle = () => refresh();
 return {
  refresh: () => { suggestion = ''; return refresh(); },
  open(activity = '') {
   suggestion = typeof activity === 'string' && /^[\p{L}\p{M} '\u2019-]{1,80}$/u.test(activity) ? activity : '';
   if (details.open) refresh();
   else details.open = true;
   summary.focus();
  },
  async erase(id) {
   clear();
   suggestion = '';
   const version = generation;
   const ok = await store.erase(id);
   if (version === generation && details.open) {
    if (ok) await refresh();
    else {
     statusLine('Effacement non confirmé.', body);
     button('Réessayer l’effacement', body, () => this.erase(id));
    }
   }
   return ok;
  },
  close() { clear(); suggestion = ''; details.ontoggle = null; details.remove(); }
 };
}
