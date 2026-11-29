// Native-only geolocation bridge: preserve web fallback and user-triggered consent.
(()=>{const c=window.Capacitor;if(!c?.isNativePlatform?.())return;
const geo=c.Plugins?.Geolocation;if(!geo)return;
const original=navigator.geolocation;
const bridge={getCurrentPosition(ok,fail,options){geo.getCurrentPosition({enableHighAccuracy:!!options?.enableHighAccuracy,timeout:options?.timeout||10000,maximumAge:options?.maximumAge||0}).then(ok).catch(e=>fail?.({code:/denied|permission/i.test(e.message||'')?1:2,message:'Position indisponible'}));},watchPosition:original?.watchPosition?.bind(original),clearWatch:original?.clearWatch?.bind(original)};
try{Object.defineProperty(navigator,'geolocation',{value:bridge,configurable:true});}catch{ /* retain browser geolocation if property is not configurable */ }
})();
