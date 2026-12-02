// Session-local cycle: every selection must come from the current eligible pool.
export function surpriseCycle() {
  let key=null, seen=new Set(), last=null;
  return Object.freeze({next(rows,context,intensity,prefs={}){
    const eligible=new Map(rows.filter(e=>typeof e?.id==='string'&&e.id.trim()).map(e=>[e.id,e]));
    const signature=JSON.stringify([context,[...eligible.keys()].sort()]);
    if(signature!==key){key=signature;seen=new Set();last=null;}
    if(!eligible.size)return null;
    if(seen.size===eligible.size)seen.clear();
    let pool=[...eligible.values()].filter(e=>!seen.has(e.id));
    if(pool.length>1&&seen.size===0)pool=pool.filter(e=>e.id!==last);
    const choice=globalThis.TodayC09.surprise(pool,intensity,prefs);
    if(!choice)return null;
    seen.add(choice.event.id);last=choice.event.id;return choice;
  }});
}
