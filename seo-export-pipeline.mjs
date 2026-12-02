import {catalogPreview} from './seo-catalog-adapter.mjs';
export function decodeExport(text){
 if(typeof text!=='string')throw Error('Invalid export');
 const events=[],geography=[];
 for(const line of text.split(/\r?\n/).filter(Boolean)){
 const row=JSON.parse(line);
 if(!row||typeof row.data!=='object'||!row.data||Array.isArray(row.data))throw Error('Invalid row');
 if(row.kind==='event')events.push(row.data);
 else if(row.kind==='geo')geography.push(row.data);
 else throw Error('Unknown export kind');
 }
 return {events,geography};
}
export function exportPreview(text,options){const {events,geography}=decodeExport(text);return catalogPreview(events,geography,{...options,complete:false});}
