import {randomBytes,createHash} from 'node:crypto';
const digest=t=>createHash('sha256').update(t).digest('hex');
// Disposable server-side model. Actor IDs must come from trusted authentication.
export function inviteAuthority(owner,{now=Date.now}={}){
 if(typeof owner!=='string'||!owner.trim())throw new TypeError('owner required');
 const invitations=new Map(),members=new Set([owner]);let revision=0;
 const denied=()=>({ok:false,reason:'denied'});
 return Object.freeze({issue(actor,recipient,ttl=3600000){
  if(actor!==owner||typeof recipient!=='string'||!recipient.trim()||members.has(recipient)||!Number.isSafeInteger(ttl)||ttl<1000||ttl>86400000)return denied();
  const token=randomBytes(32).toString('base64url');
  invitations.set(digest(token),{recipient,expires:now()+ttl,state:'pending'});return {ok:true,token};
 },accept(actor,token){
  if(typeof token!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(token))return denied();
  const i=invitations.get(digest(token));if(!i||i.recipient!==actor||i.state!=='pending'||now()>=i.expires||members.has(actor))return denied();
  i.state='used';members.add(actor);revision++;return {ok:true,revision};
 },revoke(actor,token){
  if(actor!==owner||typeof token!=='string'||token.length!==43)return denied();
  const i=invitations.get(digest(token));if(!i||i.state!=='pending')return denied();i.state='revoked';return {ok:true};
 },remove(actor,recipient){
  if(actor!==owner||recipient===owner||!members.delete(recipient))return denied();
  for(const i of invitations.values())if(i.recipient===recipient&&i.state==='pending')i.state='revoked';
  revision++;return {ok:true,revision};
 },snapshot(actor){return members.has(actor)?{ok:true,revision,members:[...members]}:denied();},
 check(actor,expected){return members.has(actor)&&expected===revision?{ok:true,revision}:denied();}
 });
}
