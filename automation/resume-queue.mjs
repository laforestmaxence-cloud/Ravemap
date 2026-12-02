import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function queueWarnings(report) {
  if (report?.version !== 1 || !Array.isArray(report.queue) || !/^[0-9a-f]{40}$/.test(report.commit)) {
    throw Error('Rapport du coordinateur invalide.');
  }
  const lines = ['Contrôles du coordinateur au commit ' + report.commit];
  if (report.decision === 'paused') lines.push('Arrêt manuel actif au moment du rapport.');
  if (report.recovered) lines.push('Bail expiré récupéré pour ' + report.recovered + '.');
  for (const row of report.queue) {
    if (row.status === 'failed' || row.reason === 'failed_dependency' || row.reason === 'backoff' || row.reason === 'lease_expired') {
      lines.push(row.id + ' — ' + row.reason + ' (' + row.attempts + ' tentative(s))');
    }
  }
  if (lines.length === 1) lines.push('Aucun échec terminal, délai de reprise ou blocage par dépendance signalé.');
  return lines;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(queueWarnings(JSON.parse(readFileSync(0,'utf8'))).join('\n'));
}
