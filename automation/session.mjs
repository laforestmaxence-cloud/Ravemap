// Plan de reprise local. La sélection est en lecture seule et ne réserve pas de fichiers.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function roadmapRows(markdown) {
  const rows = new Map();
  for (const line of markdown.split('\n')) {
    if (!/^\| [A-Z]\d{2} \|/.test(line)) continue;
    const [, id, milestone, status, goal] = line.split('|').map(cell => cell.trim());
    if (!/^J\d+$/.test(milestone) || !goal || !status || rows.has(id)) {
      throw Error('Ligne de roadmap invalide ou dupliquée : ' + id);
    }
    rows.set(id, {id, milestone: Number(milestone.slice(1)), status, goal});
  }
  if (!rows.size) throw Error('Backlog maître introuvable.');
  return rows;
}

export function planSession(rows, work) {
  const steps = new Map();
  for (const step of work) {
    const parent = step.id?.split('-')[0];
    if (!rows.has(parent) || !/^[A-Z]\d{2}-[a-z0-9-]+$/.test(step.id) ||
        steps.has(step.id) || !Number.isSafeInteger(step.priority) || step.priority < 0 ||
        !step.next?.trim() || !Array.isArray(step.depends) ||
        new Set(step.depends).size !== step.depends.length ||
        (step.done !== undefined && !step.done?.trim()) ||
        (step.blocked !== undefined && !step.blocked?.trim()) || (step.done && step.blocked)) {
      throw Error('Étape invalide : ' + step.id);
    }
    steps.set(step.id, {...step, parent});
  }
  const visiting = new Set(), visited = new Set();
  function visit(id) {
    if (visited.has(id)) return;
    if (!steps.has(id) || visiting.has(id)) throw Error('Dépendance inconnue ou cyclique : ' + id);
    visiting.add(id);
    for (const dep of steps.get(id).depends) visit(dep);
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of steps.keys()) visit(id);

  for (const step of steps.values()) {
    if (step.done && step.depends.some(dep => !steps.get(dep).done)) {
      throw Error('Preuve incohérente : dépendance non terminée pour ' + step.id);
    }
  }
  const blockers = new Map();
  function rootBlockers(id) {
    if (blockers.has(id)) return blockers.get(id);
    const step = steps.get(id), row = rows.get(step.parent);
    const direct = step.done ? null : step.blocked || (/^(ACQUIS|BLOQUÉ|À ARBITRER)/.test(row.status) && row.status);
    const roots = step.done ? [] : [...new Set([...(direct ? [id + ' — ' + direct] : []), ...step.depends.flatMap(rootBlockers)])];
    blockers.set(id, roots);
    return roots;
  }
  const ready = [], waiting = [], complete = [];
  for (const step of steps.values()) {
    const row = rows.get(step.parent);
    if (step.done) {
      complete.push(step);
      continue;
    }
    const outstanding = step.depends.filter(dep => !steps.get(dep).done);
    const reason = step.blocked || (/^(ACQUIS|BLOQUÉ|À ARBITRER)/.test(row.status) && row.status)
      || (outstanding.length && 'Dépendances : ' + outstanding.join(', '));
    if (reason) {
      const roots = rootBlockers(step.id);
      waiting.push({id: step.id, reason, ...(roots.length ? {rootBlockers: roots} : {})});
    }
    else ready.push({...step, milestone: row.milestone});
  }
  ready.sort((a,b) => a.milestone - b.milestone || a.priority - b.priority || a.id.localeCompare(b.id));
  const planned = new Set([...steps.values()].map(s => s.parent));
  const remaining = [...rows.values()].filter(r => !planned.has(r.id));
  return {ready, waiting, complete, remaining};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const read = path => readFileSync(new URL(path, import.meta.url),'utf8');
  const rows = roadmapRows(read('../design-system/ROADMAP-MASTER.md'));
  const plan = planSession(rows, JSON.parse(read('./session-work.json')));
  console.log('Relire design-system/ROADMAP-MASTER.md et design-system/ROADMAP-V49.md, puis les CI et les travaux concurrents.');
  console.log('\nÉtapes admissibles par priorité');
  for (const step of plan.ready) console.log('J' + step.milestone, step.id, '—', step.next);
  if (!plan.ready.length) console.log('Décomposer la prochaine ligne admissible de la roadmap dans automation/session-work.json.');
  console.log('\nÉtapes en attente');
  for (const step of plan.waiting) console.log(step.id, '—', step.reason, ...(step.rootBlockers?.length ? ['| Blocages racines :', step.rootBlockers.join(' ; ')] : []));
  console.log('\nÉtapes terminées avec preuve');
  for (const step of plan.complete) console.log(step.id, '—', step.done);
  console.log('\nAutres lignes du backlog maître, par jalon');
  for (const row of plan.remaining.sort((a,b) => a.milestone - b.milestone)) {
    console.log('J' + row.milestone, row.id, row.status, '—', row.goal);
  }
}
