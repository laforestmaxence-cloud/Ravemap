
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const VERSION = "23.8";

const SUPABASE_URL =
  Deno.env.get("SUPABASE_URL") || "";

const SERVICE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const OPENAGENDA_KEY =
  Deno.env.get("OPENAGENDA_API_KEY") || "";

const SYNC_SECRET =
  Deno.env.get("AUTO_SYNC_SECRET") || "";

function response(data: unknown, status = 200) {

  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json"
    }
  });
}

function french(value: any): string {

  if (typeof value === "string") return value;

  return typeof value?.fr === "string"
    ? value.fr : "";
}

function readName(value: any): string {

  if (typeof value === "string") {
    return value.trim();
  }

  return french(value?.name).trim();
}

function readLicense(value: any): string {

  if (typeof value === "string") {
    return value.trim().toLowerCase();
  }

  return typeof value?.id === "string"
    ? value.id.trim().toLowerCase()
    : "";
}

function normalize(value: string): string {

  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const RULES: Record<string, string[]> = {

  music: [
    "concert", "concerts", "musique",
    "reggae", "dub", "rock", "jazz",
    "rap", "hip hop", "chorale",
    "orchestre", "sound system"
  ],

  festival: [
    "festival", "festivals"
  ],

  party: [
    "soiree", "soirees", "techno",
    "psytrance", "trance", "rave",
    "bal", "dj set", "free party",
    "electro", "discotheque"
  ],

  culture: [
    "theatre", "spectacle", "spectacles",
    "cinema", "cirque", "humour",
    "danse", "conference", "projection"
  ],

  art: [
    "exposition", "expositions",
    "vernissage", "peinture", "sculpture",
    "photographie", "galerie"
  ],

  market: [
    "marche", "marches", "brocante",
    "vide grenier", "braderie",
    "marche artisanal", "puces"
  ],

  nature: [
    "randonnee", "balade", "nature",
    "foret", "botanique",
    "ornithologie", "biodiversite"
  ],

  associative: [
    "association", "solidarite",
    "benevolat", "repair cafe",
    "rencontre associative"
  ],

  workshop: [
    "atelier", "ateliers", "stage",
    "initiation", "poterie", "ceramique",
    "menuiserie", "artisanat", "couture",
    "travail du bois"
  ],

  wellness: [
    "yoga", "meditation", "bien etre",
    "relaxation", "sophrologie",
    "qi gong", "tai chi"
  ],

  food: [
    "gastronomie", "degustation",
    "cuisine", "repas", "food truck"
  ],

  sport: [
    "sport", "football", "rugby",
    "course", "cyclisme", "trail",
    "tournoi", "escalade"
  ],

  family: [
    "enfants", "famille", "jeune public",
    "conte", "parent enfant"
  ],

  heritage: [
    "patrimoine", "chateau",
    "monument", "visite guidee",
    "histoire", "musee"
  ]
};

function contains(text: string, word: string) {

  return (" " + text + " ").includes(
    " " + normalize(word) + " "
  );
}

function classify(
  title: string,
  description: string,
  keywords: string
) {

  const t = normalize(title);
  const d = normalize(description);
  const k = normalize(keywords);

  if (
    contains(t, "festival") ||
    contains(t, "festivals")
  ) {

    return {
      category: "festival",
      score: 100
    };
  }

  let category = "other";
  let bestScore = 3;

  for (const [name, words] of Object.entries(RULES)) {

    let score = 0;

    for (const word of words) {

      if (contains(t, word)) score += 12;
      if (contains(k, word)) score += 5;
      if (contains(d, word)) score += 1;
    }

    if (score > bestScore) {

      bestScore = score;
      category = name;
    }
  }

  return {
    category,
    score: category === "other" ? 0 : bestScore
  };
}

function reject(reason: string) {

  return {
    event: null,
    reason
  };
}

function convert(raw: any) {

  const title = french(raw.title).trim();

  if (!title) {
    return reject("titre_manquant");
  }

  const excluded = [
    "conseil municipal",
    "conseil communautaire",
    "reunion interne",
    "permanence administrative",
    "collecte de sang",
    "fermeture exceptionnelle",
    "horaires ouverture"
  ];

  const normalized = normalize(title);

  if (
    excluded.some(
      word => normalized.includes(word)
    )
  ) {
    return reject("exclusion_volontaire");
  }

  if (Number(raw.status) !== 1) {
    return reject("statut_incompatible");
  }

  const location = raw.location;

  if (!location || location.deleted) {
    return reject("lieu_invalide");
  }

  const city = String(
    location.city || ""
  ).trim();

  if (!city) {
    return reject("ville_manquante");
  }

  const rawCountry =
    location.countryCode ||
    location.country ||
    "";

  const country = normalize(
    typeof rawCountry === "string"
      ? rawCountry
      : rawCountry.code ||
        rawCountry.id ||
        readName(rawCountry)
  );

  if (
    country &&
    !["fr", "fra", "france"].includes(country)
  ) {
    return reject("pays_non_reconnu");
  }

  if (
    location.latitude == null ||
    location.longitude == null ||
    String(location.latitude).trim() === "" ||
    String(location.longitude).trim() === ""
  ) {
    return reject("coordonnees_manquantes");
  }

  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return reject("coordonnees_invalides");
  }

  const timing = raw.nextTiming;

  if (!timing?.begin || !timing?.end) {
    return reject("horaire_manquant");
  }

  const start = new Date(timing.begin);
  const end = new Date(timing.end);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end < start
  ) {
    return reject("dates_invalides");
  }

  if (end.getTime() < Date.now()) {
    return reject("evenement_termine");
  }

  // Correction du format OpenAgenda.

  const license = readLicense(
    raw.rights?.license
  );

  if (license !== "etalab-2.0") {
    return reject("licence_incompatible");
  }

  const licensor = readName(
    raw.rights?.licensor
  );

  if (!licensor) {
    return reject("auteur_manquant");
  }

  const publisher = readName(
    raw.rights?.publisher
  );

  if (!raw.uid) {
    return reject("identifiant_manquant");
  }

  const sourceUrl = String(
    raw.canonicalUrl || ""
  ).trim();

  try {

    const parsed = new URL(sourceUrl);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      ![
        "openagenda.com",
        "www.openagenda.com"
      ].includes(parsed.hostname)
    ) {
      return reject("url_non_autorisee");
    }

  } catch {

    return reject("url_invalide");
  }

  const description = french(
    raw.description
  );

  const rawKeywords =
    raw.keywords?.fr ||
    raw.keywords ||
    [];

  const keywords = Array.isArray(rawKeywords)
    ? rawKeywords.join(" ")
    : french(rawKeywords);

  const classification = classify(
    title,
    description,
    keywords
  );

  const attribution = [

    "Source : OpenAgenda — " + licensor,

    publisher
      ? "Editeur : " + publisher
      : "",

    "Licence : Etalab 2.0",

    "Date de recuperation : " +
      new Date().toISOString().slice(0, 10),

    "Source originale : " + sourceUrl

  ].filter(Boolean).join("\n");

  return {

    reason: null,

    event: {

      title,

      description:
        description + "\n\n" + attribution,

      category: classification.category,

      classification_score:
        classification.score,

      city,

      venue: String(location.name || city),

      address: String(location.address || ""),

      latitude,
      longitude,

      start_at: start.toISOString(),
      end_at: end.toISOString(),

      price: null,

      source_url: sourceUrl,
      ticket_url: sourceUrl,

      external_id: String(raw.uid),

      source_name: "OpenAgenda",

      license,
      licensor,
      publisher,

      timing_id: String(
        timing.id || timing.uid || ""
      )
    }
  };
}

function validCursor(cursor: any): boolean {

  return Array.isArray(cursor) &&
    cursor.length > 0 &&
    cursor.length <= 10 &&
    cursor.every(value =>

      (
        typeof value === "string" ||
        typeof value === "number"
      ) &&

      String(value).length <= 300
    );
}

async function getPage(
  agenda: string,
  size: number,
  cursor: any
) {

  if (!/^\d+$/.test(agenda)) {
    throw new Error("Identifiant agenda invalide.");
  }

  const params = new URLSearchParams();

  params.set("size", String(size));

  params.append("relative[]", "current");
  params.append("relative[]", "upcoming");

  if (validCursor(cursor)) {

    for (const value of cursor) {
      params.append("after[]", String(value));
    }
  }

  const url =
    "https://api.openagenda.com/v2/agendas/" +
    agenda + "/events?" + params.toString();

  const result = await fetch(url, {

    headers: {
      key: OPENAGENDA_KEY,
      Accept: "application/json"
    },

    signal: AbortSignal.timeout(20000)
  });

  if (!result.ok) {

    throw new Error(
      "OpenAgenda HTTP " + result.status
    );
  }

  const data = await result.json();

  if (!Array.isArray(data.events)) {

    throw new Error(
      "Reponse OpenAgenda invalide."
    );
  }

  return data;
}

function increment(
  counter: Record<string, number>,
  key: string
) {

  counter[key] = (counter[key] || 0) + 1;
}


const terms=["reggae","dub","psytrance","techno","sound system","free party","hardtek","artisanat","meditation","yoga"];
Deno.serve(async req=>{
if(req.method!=="POST"||!SYNC_SECRET||req.headers.get("x-sync-secret")!==SYNC_SECRET)return response({error:"Forbidden"},403);
const db=createClient(SUPABASE_URL,SERVICE_KEY,{auth:{persistSession:false}});const check=(r:any)=>{if(r.error)throw Error(r.error.message);return r.data};
try{
const b=await req.json().catch(()=>({}));const day=Math.floor(Date.now()/86400000);const term=terms[Number.isInteger(b.offset)?Math.max(0,Math.min(9,b.offset)):day%10];
const agendas=check(await db.from("source_agendas").select("external_id,title").eq("enabled",true).eq("automatic_sync",true).eq("provider","openagenda").order("external_id"));
const a=b.agenda_uid?agendas.find((x:any)=>x.external_id===String(b.agenda_uid)):agendas[Math.floor(day/10)%agendas.length];
if(!a)return response({error:"Unknown source"},400);
const url=new URL("https://api.openagenda.com/v2/agendas/"+a.external_id+"/events");url.searchParams.set("search",term);url.searchParams.set("size","50");url.searchParams.append("relative[]","current");url.searchParams.append("relative[]","upcoming");
const get=async(u:URL)=>{const r=await fetch(u,{headers:{key:OPENAGENDA_KEY,Accept:"application/json"},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("OpenAgenda "+r.status);return r.json()};
const j=await get(url);if(!Array.isArray(j.events))throw Error("Invalid events response");
let imported=0,duplicates=0,irrelevant=0,observations=0;const reasons:Record<string,number>={};const ranked=[];
for(const raw of j.events){const c=convert(raw);if(!c.event){increment(reasons,c.reason||"unknown");continue}const score=check(await db.rpc("ravemap_v263_relevance",{t:c.event.title,d:c.event.description}));if(Number(score.score)<15){irrelevant++;continue}ranked.push({event:c.event,score:score.score})}
ranked.sort((a,b)=>b.score-a.score);
for(const x of ranked.slice(0,30)){const r=check(await db.rpc("import_source_event",{p:x.event}));if(r.status==="imported")imported++;else if(r.status==="duplicate")duplicates++;else throw Error("Import status unexpected")}
const watches=check(await db.from("ravemap_v263_festival_watch").select("*").lte("next_check_at",new Date().toISOString()).order("next_check_at").limit(4));const watchResults=[];
for(const w of watches){try{const u=new URL("https://api.openagenda.com/v2/agendas/"+w.uid+"/events");u.searchParams.set("size","1");u.searchParams.append("relative[]","current");u.searchParams.append("relative[]","upcoming");const r=await get(u);if(!Array.isArray(r.events))throw Error("Invalid festival response");check(await db.from("ravemap_v263_festival_watch").update({available:Number.isInteger(r.total)?r.total:null,checked_at:new Date().toISOString(),next_check_at:new Date(Date.now()+7*86400000).toISOString(),notes:"Disponibilite API, pas une confirmation de recurrence"}).eq("uid",w.uid));watchResults.push({uid:w.uid,total:r.total})}catch(e){watchResults.push({uid:w.uid,error:String(e)})}}
return response({term,agenda:a.title,total:j.total,detected:j.events.length,imported,duplicates,irrelevant,reasons,watchResults});
}catch(e){return response({error:String(e)},500)}
});