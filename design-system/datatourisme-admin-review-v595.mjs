const columns = [
  ['source_uri', 'URI source'],
  ['period_start', 'Début'],
  ['period_end', 'Fin'],
  ['publication_status', 'État'],
  ['last_seen', 'Date source de la période'],
  ['observation_id', 'Observation'],
  ['source_updated', 'Date de l’observation'],
  ['producer', 'Producteur'],
];

const reasons = new Map([
  ['period_location_differs_from_observation', 'Lieu enregistré différent de l’observation source'],
  ['period_missing_from_newer_observation', 'Période absente d’une observation plus récente'],
]);

// The caller supplies its signed-in client and disposes the panel on session changes.
export function mountDatatourismeReview(root, client) {
  const document = root.ownerDocument;
  root.innerHTML = `
    <h2>Revue des périodes DATAtourisme</h2>
    <p>Les écarts sont soumis à vérification. Une omission ne confirme aucune annulation.</p>
    <form>
      <label>URI du lieu touristique <input name="uri" type="url" required></label>
      <button type="submit">Rechercher</button>
    </form>
    <p role="status" aria-live="polite"></p>
    <div data-results></div>`;
  const form = root.querySelector('form');
  const input = form.elements.namedItem('uri');
  const status = root.querySelector('[role=status]');
  const results = root.querySelector('[data-results]');
  let request = 0;

  async function search(event) {
    event.preventDefault();
    const current = ++request;
    results.replaceChildren();
    status.textContent = 'Recherche en cours…';
    try {
      const { data, error } = await client.rpc('ravemap_datatourisme_admin_review_v595', {
        p_uri: input.value.trim(),
      });
      if (current !== request) return;
      if (error?.code === '42501') {
        status.textContent = 'Accès administrateur requis.';
        return;
      }
      if (error || !Array.isArray(data)) throw new Error('Review lookup failed');
      if (data.length === 0) {
        status.textContent = 'Aucun écart à examiner.';
        return;
      }

      const table = document.createElement('table');
      const heading = table.createTHead().insertRow();
      for (const [, label] of [...columns, ['reason', 'Motif']]) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        heading.append(th);
      }
      const body = table.createTBody();
      for (const row of data) {
        const item = body.insertRow();
        for (const [field] of columns) item.insertCell().textContent = row[field] ?? '—';
        item.insertCell().textContent = reasons.get(row.reason) ?? row.reason ?? '—';
      }
      results.replaceChildren(table);
      status.textContent = `${data.length} période(s) à examiner.`;
    } catch {
      if (current === request) status.textContent = 'La revue est momentanément indisponible.';
    }
  }

  form.addEventListener('submit', search);
  return () => {
    request++;
    form.removeEventListener('submit', search);
    root.replaceChildren();
  };
}
