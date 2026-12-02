import {guardedGroup} from './group-guard-v644.mjs';
import {persistentGroupHttp} from './group-http-v641.mjs';
// Isolated fixture: the HTTP adapter never receives an unguarded store.
export function guardedGroupHttp(live,witness,config,credentials){
 const group=guardedGroup(live,witness,config);
 const server=persistentGroupHttp(group,credentials);
 server.once('close',()=>group.close());
 return server;
}
