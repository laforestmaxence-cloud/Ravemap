// Schematic local projection; the search engine remains authoritative.
export function corridorGeometry(points,radiusKm){
 if(!Array.isArray(points)||!points.length||points.length>100||!Number.isFinite(radiusKm)||radiusKm<0||radiusKm>500||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[1])>180))throw Error('Invalid corridor');
 const lat=points.reduce((s,p)=>s+p[0],0)/points.length,lon=points[0][1],cos=Math.cos(lat*Math.PI/180);
 if(cos<0.1)throw Error('Polar projection unsupported');
 const xy=points.map(([a,b])=>[111.195*cos*((b-lon+540)%360-180),111.195*(a-lat)]);
 const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
 const pad=Math.max(radiusKm,5),left=Math.min(...xs)-pad,right=Math.max(...xs)+pad,bottom=Math.min(...ys)-pad,top=Math.max(...ys)+pad;
 const scale=Math.min(280/(right-left),180/(top-bottom));
 return {points:xy.map(([x,y])=>[160+(x-(left+right)/2)*scale,110-(y-(bottom+top)/2)*scale]),radiusPx:radiusKm*scale,scale};
}
export function drawCorridor(svg,points,radiusKm){
 const g=corridorGeometry(points,radiusKm),doc=svg.ownerDocument,ns='http://www.w3.org/2000/svg';
 const make=(tag,attrs)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 320 220');
 if(g.radiusPx>0){if(g.points.length===1){const [cx,cy]=g.points[0];svg.append(make('circle',{cx,cy,r:g.radiusPx,fill:'#b67a50','fill-opacity':'.35'}));}else svg.append(make('polyline',{points:g.points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#b67a50','stroke-opacity':'.35','stroke-width':2*g.radiusPx,'stroke-linecap':'round','stroke-linejoin':'round'}));}
 if(g.points.length>1)svg.append(make('polyline',{points:g.points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#e5a678','stroke-width':2}));
 g.points.forEach(([cx,cy])=>svg.append(make('circle',{cx,cy,r:4,fill:'#fff'})));
 return g;
}
