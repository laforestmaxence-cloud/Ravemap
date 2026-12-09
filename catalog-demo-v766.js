(function(root){
function enrich(rows){
 const out=rows.map((e,i)=>{const j=i%15;const start=Date.parse(e.start_at)+(8+j%14)*3600000;return {...e,start_at:new Date(start).toISOString(),end_at:new Date(start+(e.category_id==='festival'?50:1+j%5)*3600000).toISOString(),price_min:j%4===0?0:5+j*2,price_max:j%4===0?0:10+j*3,fixturePractical:{accessibility:['oui','non','à confirmer'][j%3],pets:['à confirmer','oui','non'][j%3]}};});
 for(const e of rows.filter(e=>e.category_id==='music')){const start=Date.parse(e.start_at)+18*3600000;out.push({...e,id:e.id.replace(/-0$/,'-online'),title:'[FICTIF] Atelier en ligne — '+e.venues.city,category_id:'online',start_at:new Date(start).toISOString(),end_at:new Date(start+3600000).toISOString(),venues:{city:e.venues.city,country_code:'FR',timezone:'Europe/Paris',latitude:null,longitude:null},fixtureProof:undefined,fixtureDerivedFrom:e.id,attribute_provenance:{online_v407:{mode:'online'}},price_min:0,price_max:0,fixturePractical:{accessibility:'à confirmer',pets:'sans objet'}});}
 return out.map(e=>({...e,fixtureDerivedFrom:e.fixtureDerivedFrom||e.id,fixtureProof:undefined}));
}
const api={enrich};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RaveMap766=api;
})(globalThis);
