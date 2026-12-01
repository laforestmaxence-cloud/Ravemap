// Cooperative writer lease. All mutations are ordinary fast-forward Git pushes to origin.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const lockRef = 'refs/heads/automation/session-writer-v1';
const branch = 'codex/continuous-development';
const duration = 15 * 60 * 1000;

export function writer(action, target, {cwd=process.cwd(), now=Date.now}={}) {
  const git = (args, input) => execFileSync('git', args, {
    cwd, input, encoding:'utf8', stdio:['pipe','pipe','pipe'],
  }).trim();
  const marker = resolve(cwd, git(['rev-parse','--git-path','ravemap-development-owner']));
  function remoteTip(ref) {
    const entry = git(['ls-remote','--heads','origin',ref]);
    if (!entry) return null;
    const [sha, name] = entry.split('\t');
    if (name !== ref || !/^[0-9a-f]{40,64}$/.test(sha)) throw Error('Référence distante invalide.');
    git(['fetch','--quiet','--no-tags','--no-write-fetch-head','origin',sha]);
    return sha;
  }
  const previous = remoteTip(lockRef);
  const old = previous && JSON.parse(git(['show',previous + ':lease.json']));
  if (previous && (old?.version !== 1 || typeof old.expires !== 'number' ||
      old.branch !== branch || !/^[0-9a-f]{40,64}$/.test(old.base) ||
      !(old.owner === null || typeof old.owner === 'string'))) throw Error('Bail distant invalide.');
  const active = Boolean(old?.owner && old.expires > now());
  if (action === 'status') return {active, lease:old};
  if (!['acquire','renew','release','publish'].includes(action)) throw Error('Action inconnue.');
  if (['acquire','publish'].includes(action) && git(['branch','--show-current']) !== branch) {
    throw Error('Sélectionner la branche locale de développement avant cette opération.');
  }
  let lease, head;
  if (action === 'acquire') {
    if (active) throw Error('Bail actif jusqu’au ' + new Date(old.expires).toISOString());
    if (target && target !== branch) throw Error('Branche non autorisée.');
    const base=remoteTip('refs/heads/' + branch);
    if (!base) throw Error('Branche de développement distante absente.');
    lease={version:1,owner:randomUUID(),branch,base,expires:now()+duration};
  } else {
    if (target) throw Error('La destination est fixée lors de l’acquisition.');
    if (!active || readFileSync(marker,'utf8') !== old.owner) throw Error('Bail expiré ou réattribué.');
    lease={...old, expires:now()+duration};
    if (action === 'release') Object.assign(lease,{owner:null,expires:0});
    if (action === 'publish') {
      head=git(['rev-parse','--verify','HEAD^{commit}']);
      const tip=remoteTip('refs/heads/' + old.branch);
      if (tip !== old.base || tip === head) throw Error('Base distante modifiée ou aucun nouveau commit.');
      git(['merge-base','--is-ancestor',tip,head]);
      lease.base=head;
    }
  }
  const blob=git(['hash-object','-w','--stdin'],JSON.stringify(lease)+'\n');
  const tree=git(['mktree'], '100644 blob '+blob+'\tlease.json\n');
  const commit=git(['commit-tree',tree,...(previous ? ['-p',previous] : []),'-m','writer: '+action]);
  if (action !== 'acquire' && old.expires <= now()) throw Error('Bail expiré avant écriture.');
  const updates=[commit+':'+lockRef];
  if (head) updates.push(head+':refs/heads/'+lease.branch);
  git(['push','--atomic','--no-follow-tags','--porcelain','origin',...updates]);
  if (action === 'acquire') writeFileSync(marker,lease.owner,{mode:0o600});
  if (action === 'release') unlinkSync(marker);
  return {action,branch:lease.branch,base:lease.base,expires:lease.expires,lock:commit};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    console.log(JSON.stringify(writer(process.argv[2] ?? 'status',process.argv[3]),null,2));
  } catch (error) {
    console.error(error.stderr?.toString().trim() || error.message);
    process.exitCode=1;
  }
}
