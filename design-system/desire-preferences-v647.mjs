// Session-local preferences; changing tastes does not change eligibility.
export function mountPreferences(parent,initial,onChange){
 const state=globalThis.TodayC06.preferences(initial),doc=parent.ownerDocument;
 const node=(tag,text)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
 const box=node('fieldset');box.append(node('legend','Mes préférences'));
 function checkbox(name){const label=node('label',name+' '),input=node('input');input.type='checkbox';label.append(input);box.append(label);return input;}
 const enabled=checkbox('Personnaliser les suggestions'),diversity=checkbox('Varier les catégories');
 const choices=[['art','Art'],['music','Musique'],['nature','Nature'],['workshop','Ateliers'],['culture','Culture']].map(([key,label])=>[key,checkbox(label)]);
 const reset=node('button','Réinitialiser mes préférences');reset.type='button';box.append(reset);parent.replaceChildren(box);
 function sync(){const p=state.get();enabled.checked=p.enabled;diversity.checked=p.diversity;for(const [key,input] of choices){input.checked=p.categories.includes(key);input.disabled=!p.enabled;}diversity.disabled=!p.enabled;onChange(p);}
 enabled.onchange=()=>{state.update({enabled:enabled.checked});sync();};diversity.onchange=()=>{state.update({diversity:diversity.checked});sync();};
 for(const [key,input] of choices)input.onchange=()=>{state.toggleCategory(key);sync();};reset.onclick=()=>{state.reset();sync();};sync();
 return Object.freeze({get:state.get});
}
