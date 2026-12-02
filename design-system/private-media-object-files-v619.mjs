// File backend of the pinned Storage v1.25.7 fixture. The caller supplies its
// trusted account directory. Only direct, versioned, and legacy file forms are recognized.
import {readdir} from 'node:fs/promises';
import {join} from 'node:path';

export async function objectFilesAbsent(accountDirectory, name) {
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/.test(name)) {
    throw Error('Invalid private object name');
  }
  const entries = await readdir(accountDirectory,{withFileTypes:true});
  for (const entry of entries) {
    if (entry.name.startsWith(name+'-$v-')) return false;
    if (entry.name === name) {
      if (!entry.isDirectory()) return false;
      if ((await readdir(join(accountDirectory,name))).length) return false;
    }
  }
  return true;
}

// retiredKeys comes exclusively from the trusted tombstone/catalog query after
// prior writers are drained. An individual HTTP error cannot supply this proof.
export async function reconcileRetiredFile(ledger,receipt,bucketDirectory,retiredKeys) {
  const {account,id,generation} = receipt;
  if (receipt.state !== 'deleting' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(account)
      || !retiredKeys.has(account+'/'+id)) return 'review';
  try {
    if (!await objectFilesAbsent(join(bucketDirectory,account),id)) return 'review';
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EACCES' || error.code === 'ENOTDIR') return 'review';
    throw error;
  }
  return ledger.reconcile(account,id,{account,id,generation,kind:'absent',authoritative:true,writersFenced:true});
}
