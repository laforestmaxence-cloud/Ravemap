/* V74.0 — presentation of existing community state, no permission or transport changes. */
(function(root){
 'use strict';
 const steps=['Univers','Informations','Lieu','Dates et tarifs','Prévisualisation'];
 function proposal(step){if(!Number.isInteger(step)||step<0||step>=steps.length)return null;return {value:step+1,max:steps.length,text:'Étape '+(step+1)+' sur '+steps.length+' · '+steps[step]};}
 function syncProposal(doc,step,move=false){const state=proposal(step),bar=doc.getElementById('rmProposalProgress740');if(!state||!bar)return false;bar.setAttribute('aria-valuenow',String(state.value));bar.setAttribute('aria-valuemax',String(state.max));bar.setAttribute('aria-valuetext',state.text);if(move){const sheet=doc.getElementById('proposalSheet'),heading=sheet?.querySelector('[data-proposal-step="'+step+'"] h3');if(sheet?.open&&heading&&!heading.closest('[hidden],[inert]')){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});heading.scrollIntoView({block:'nearest',behavior:'instant'});}}return true;}
 function invitation(count,busy=false){if(!Number.isSafeInteger(count)||count<0)return null;return {disabled:!!busy||count===0,text:busy?'Enregistrement simulé…':'Inviter '+count+' ami(s) · simulation'};}
 function updateInvite(button,count,busy=false){const state=invitation(count,busy);if(!button||!state)return false;button.disabled=state.disabled;button.textContent=state.text;return true;}
 const api=Object.freeze({proposal,syncProposal,invitation,updateInvite});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap740=api;
})(globalThis);
