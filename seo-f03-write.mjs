import {mkdtemp,mkdir,writeFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {generateV2} from './seo-f03-v2.mjs';
const safe=p=>typeof p==='string'&&/^\/(evenements|villes|envies)\/[A-Za-z0-9-]+\.html$/.test(p);
export async function writePreview(result){
 if(!(result.pages instanceof Map)||typeof result.sitemap!=='string'||!result.manifest||!Array.isArray(result.manifest.active)||!Array.isArray(result.manifest.remove))throw Error('Invalid output');
 const paths=[...result.pages.keys()];
 if(paths.some(p=>!safe(p))||result.manifest.remove.some(p=>!safe(p)||result.pages.has(p))||JSON.stringify([...paths].sort())!==JSON.stringify(result.manifest.active)||(!result.manifest.complete&&result.manifest.remove.length))throw Error('Unsafe manifest');
 for(const page of result.pages.values())if(typeof page.html!=='string')throw Error('Invalid page');
 const root=await mkdtemp(join(await realpath(tmpdir()),'today-seo-'));
 try{for(const [path,page] of result.pages){const file=join(root,path.slice(1));await mkdir(dirname(file),{recursive:true});await writeFile(file,page.html,{flag:'wx',mode:0o600});}
 await writeFile(join(root,'sitemap.xml'),result.sitemap,{flag:'wx',mode:0o600});await writeFile(join(root,'manifest.json'),JSON.stringify(result.manifest,null,2),{flag:'wx',mode:0o600});return root;
 }catch(e){await rm(root,{recursive:true,force:true});throw e;}
}
export function preview(rows,options){return writePreview(generateV2(rows,options));}
