export function proposal({minimum,expires,now}){
 if(!Number.isSafeInteger(minimum)||minimum<2||!Number.isFinite(expires)||!Number.isFinite(now)||expires<=now)throw Error('Invalid configuration');
 const votes=new Set();let confirmed=false;
 return {vote(owner,consent,t){if(confirmed||!Number.isFinite(t)||t<now||t>=expires||consent!==true||typeof owner!=='string'||!owner||votes.has(owner))return false;votes.add(owner);return true;},withdraw(owner){return !confirmed&&votes.delete(owner);},state(t){return {count:votes.size,minimum,status:confirmed?'interest_confirmed':!Number.isFinite(t)||t<now||t>=expires?'expired':votes.size>=minimum?'threshold_reached':'collecting',reservation:false};},confirm(t,approved){if(confirmed||approved!==true||!Number.isFinite(t)||t<now||t>=expires||votes.size<minimum)return false;confirmed=true;return true;}};
}
