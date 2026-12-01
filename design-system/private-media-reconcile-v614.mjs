// A07 isolated reconciliation policy. Adapters must implement durable CAS and
// fenced storage operations; no production credentials or network here.
export function reconcileDecision(receipt, proof) {
 if(!receipt || !['reserved','uploading','stored','deleting','released'].includes(receipt.state)) throw Error('invalid state');
 if(receipt.state==='released') return 'noop';
 if(!proof || proof.generation!==receipt.generation || proof.authoritative!==true) return 'review';
 if(proof.kind==='present') {
  if(proof.digest!==receipt.digest || proof.bytes!==receipt.bytes) return 'review';
  return receipt.state==='deleting'?'retry_delete':'mark_stored';
 }
 if(proof.kind!=='absent' || proof.writersFenced!==true) return 'review';
 if(receipt.state==='deleting') return 'release';
 // Absence after an ambiguous upload is not a deletion acknowledgement.
 return receipt.state==='stored'?'review':'retry_upload';
}
