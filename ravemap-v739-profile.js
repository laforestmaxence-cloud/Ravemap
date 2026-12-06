/* V73.9 — presentation of the existing portrait step, without storing answers. */
(function(root){
 'use strict';
 function progress(step,total){
  if(!Number.isSafeInteger(step)||!Number.isSafeInteger(total)||total<1||step<0||step>total)return null;
  return {value:step,max:total,text:step===total?'Portrait prêt à enregistrer':`Question ${step+1} sur ${total}`,detail:`${step} / ${total} étapes parcourues`};
 }
 function sync(doc,step,total){const state=progress(step,total),bar=doc.getElementById('rmJourneyProgress739'),text=doc.getElementById('rmJourneyStep739');if(!state||!bar||!text)return false;bar.setAttribute('aria-valuemax',String(state.max));bar.setAttribute('aria-valuenow',String(state.value));bar.setAttribute('aria-valuetext',state.detail);if(text.textContent!==state.text)text.textContent=state.text;return true;}
 function focus(root,choice=null){if(!root.closest('dialog[open]'))return false;const buttons=[...root.querySelectorAll('.journeyChoice')];const target=Number.isSafeInteger(choice)&&choice>=0?buttons[choice]:root.querySelector('h3');if(!target||target.disabled||target.closest('[hidden],[inert]')||!target.getClientRects().length)return false;if(choice===null)target.setAttribute('tabindex','-1');target.focus({preventScroll:true});return true;}
 const api=Object.freeze({progress,sync,focus});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap739=api;
})(globalThis);
