import {communeChoices} from './travel-local-v663.mjs';
// Normalized offline exports only: provenance metadata is a gate, not proof of authenticity.
export function prepareCommunes(reference,positions,manifest){
 const required={reference:'INSEE-COG',positions:'IGN-ADMIN-EXPRESS-COG',zones:'TBB'};
 for(const [key,provider] of Object.entries(required)){const m=manifest?.[key];if(m?.provider!==provider||m.license!==(key==='zones'?'ODbL-1.0':'LO-2.0')||typeof m.version!=='string'||!m.version.trim()||!/^[a-f0-9]{64}$/.test(m.sha256??''))throw Error('Missing source metadata: '+key);}
 if(manifest.reference.version!==manifest.positions.version)throw Error('Mismatched COG vintage');
 const rows=communeChoices(reference,positions.filter(p=>p?.zoneMatches===1&&p.source==='IGN-ADMIN-EXPRESS-COG'));
 return {rows,excluded:positions.length-rows.length,manifest};
}
