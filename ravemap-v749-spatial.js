(function(root){
'use strict';
const longitude=x=>((x+180)%360+360)%360;
function lower(a,v){let l=0,r=a.length;while(l<r){const m=l+Math.floor((r-l)/2);if(a[m]<v)l=m+1;else r=m;}return l;}
function build(rows,coordinates){
 const stride=Math.max(1,rows.length),temp=Array.from({length:181},()=>[]);
 for(let i=0;i<rows.length;i++){
  const c=coordinates(rows[i]);if(!c||!Number.isFinite(c[0])||c[0]<-90||c[0]>90||!Number.isFinite(c[1]))continue;
  temp[Math.floor(c[0])+90].push(Math.floor(longitude(c[1]))*stride+i);
 }
 const bands=temp.map(a=>Float64Array.from(a.sort((x,y)=>x-y)));
 return {indexBytes:bands.reduce((n,a)=>n+a.byteLength,0),query(bounds){
  const s=bounds.getSouth(),n=bounds.getNorth(),w=bounds.getWest(),e=bounds.getEast();
  if(![s,n,w,e].every(Number.isFinite)||n<s||e<w||Math.max(Math.abs(w),Math.abs(e))>1e8)return rows;
  const a=Math.max(0,Math.floor(s)+90),b=Math.min(180,Math.floor(n)+90),width=e-w;
  if(a>b)return [];
  const start=Math.floor(longitude(w-1e-8)),span=Math.min(360,Math.ceil(width+2)+1);
  if(a===0&&b===180&&span===360)return rows;
  const ids=[];
  for(let j=a;j<=b;j++){
   const band=bands[j];
   const collect=(lo,hi)=>{const end=lower(band,hi*stride);for(let k=lower(band,lo*stride);k<end;k++)ids.push(band[k]%stride);};
   if(span===360)collect(0,360);else{collect(start,Math.min(360,start+span));if(start+span>360)collect(0,start+span-360);}
  }
  ids.sort((x,y)=>x-y);return ids.map(i=>rows[i]);
 }};
}
const api={build};if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap749=api;
})(globalThis);
