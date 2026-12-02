import {validSession} from './desire-wish-model.mjs';

export function wishHttpStore(identity, credential, renew) {
  function open() {
    const initial = {...identity()};
    let token = credential();
    let closed = false;
    let renewal = null;
    const valid = () => !closed && validSession(identity, initial) && credential() === token;
    async function send(action, fields = {}) {
      if (!valid()) return {ok:false, reason:'session'};
      try {
        let sent = token;
        const request = () => fetch('/private/wishes', {method:'POST', redirect:'error', cache:'no-store',
          credentials:'omit', headers:{authorization:'Bearer '+sent,'content-type':'application/json'},
          body:JSON.stringify({action,...fields})});
        let response = await request();
        if (response.status === 401 && renew && !closed && validSession(identity, initial)) {
          if (sent === token) {
            if (!renewal && valid()) {
              renewal = Promise.resolve().then(renew).then(next => {
                if (!next || closed || !validSession(identity, initial) || credential() !== next) return false;
                token = next;
                return true;
              }).finally(() => { renewal = null; });
            }
            if (renewal && !await renewal) return {ok:false, reason:'session'};
          }
          if (!valid() || sent === token) return {ok:false, reason:'session'};
          sent = token;
          response = await request();
        }
        const data = await response.json();
        if (!valid() || sent !== token || response.status === 401) return {ok:false, reason:'session'};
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
