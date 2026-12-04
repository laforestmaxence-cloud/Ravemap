from pathlib import Path
root=Path(__file__).parent
ui=(root/'desire-travel-ui-v693.js').read_text()
def replace(old,new):
 global ui
 assert ui.count(old)==1,old
 ui=ui.replace(old,new)
replace("['from','Début (heure appareil)','datetime-local'],['to','Fin (heure appareil)','datetime-local']", "['timezone','Fuseau de cette étape (ex. Europe/Paris)','text'],['from','Début (heure locale étape)','datetime-local'],['to','Fin (heure locale étape)','datetime-local']")
replace("return {origin:[n('lat'),n('lng')],from:Date.parse(val('from')),to:Date.parse(val('to')),query:", "const origin=[n('lat'),n('lng')],timezone=val('timezone');if(!TodayTravelRules694.coordinates(origin)||budget!==''&&(!Number.isFinite(Number(budget))||Number(budget)<0))throw Error('Étape invalide');return {origin,timezone,from:TodayTravelRules694.localInstant(val('from'),timezone),to:TodayTravelRules694.localInstant(val('to'),timezone),query:")
replace("function run(mystery){const current=read(),v=++revision;result.replaceChildren();", "function run(mystery){let current;try{current=read();if(!TodayTravelRules694.stagesValid(current))throw Error();}catch{invalidate();result.textContent='Étapes invalides : vérifie les coordonnées, horaires et fuseaux.';return;}const v=++revision;result.replaceChildren();")
replace('TodayCalendarUI693.mount','TodayCalendarUI694.mount')
replace('return {reset(){calendar?.reset();','api.onInvalidate?.(invalidate);return {invalidate,reset(){calendar?.reset();')
(root/'desire-travel-ui-v694.js').write_text(ui)
