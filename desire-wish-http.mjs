import {validSession} from './desire-wish-model.mjs';

export function wishHttpStore(identity, credential, renew) {
  function open() {
    const initial = {...identity()};
    let token = credential();
    let closed = false;
    const valid = () => !closed && validSession(identity, initial) && credential() === token;
    async function send(action, fields = {}) {
      if (!valid()) return {ok:false, reason:'session'};
      try {
        const request = () => fetch('/private/wishes', {method:'POST', redirect:'error', cache:'no-store',
          credentials:'omit', headers:{authorization:'Bearer '+token,'content-type':'application/json'},
          body:JSON.stringify({action,...fields})});
        let response = await request();
        if (response.status === 401 && renew && valid()) {
          const next = await renew();
          if (!next || closed || !validSession(identity, initial) || credential() !== next)
            return {ok:false, reason:'session'};
          token = next;
          response = await request();
        }
        const data = await response.json();
        if (!valid() || response.status === 401) return {ok:false, reason:'session'};
        if (response.status >= 500 || !data || typeof data.ok !== 'boolean') return {ok:false, reason:'network'};
        return data;
      } catch { return {ok:false, reason:valid()?'network':'session'}; }
    }
    const change = action => (geoId,category,consent,activity) => send(action,{geoId,category,consent,activity});
    return {list:()=>send('list'),propose:change('propose'),vote:change('vote'),confirm:change('confirm'),
      replace:(geoId,category,consent,activity,replacement)=>send('replace',{geoId,category,consent,activity,replacement}),
      withdraw:(geoId,category,activity)=>send('withdraw',{geoId,category,activity}), revoke:()=>send('revoke'),
      erase:()=>send('erase'),close(){closed=true;}};
  }
  return {open, async erase(id){return identity()?.id === id && (await open().erase()).ok;}};
}
