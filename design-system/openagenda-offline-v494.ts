// Offline extract of actual openagenda-sync v7 / application v35.1. No network or database code.
// Source bundle SHA256: d7cc2c0a16203e9a9056ff786953fd43e2872e6a94c5a4c3262331b7b8f68f38
import {reviewOpenAgendaLocation} from './geo-gate-v494.mjs';
function french(value: any): string {
  if (typeof value === "string") return value;
  if (typeof value?.fr === "string") return value.fr;
  return "";
}

function normalize(value: string) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const RULES: Record<string, string[]> = {

  festival: [
    "festival",
    "festivals",
    "festoche"
  ],

  party: [
    "soiree",
    "rave",
    "free party",
    "discotheque",
    "bal dansant",
    "fete de village",
    "fete locale",
    "techno",
    "sound system"
  ],

  music: [
    "concert",
    "concerts",
    "musique",
    "reggae",
    "dub",
    "rock",
    "jazz",
    "rap",
    "chorale",
    "hip hop",
    "orchestre",
    "musical"
  ],

  culture: [
    "theatre",
    "spectacle",
    "cinema",
    "projection",
    "cirque",
    "humour",
    "comedie",
    "lecture",
    "conte",
    "conference"
  ],

  art: [
    "exposition",
    "expositions",
    "galerie",
    "peinture",
    "sculpture",
    "photographie",
    "vernissage",
    "art contemporain"
  ],

  market: [
    "marche",
    "brocante",
    "vide grenier",
    "braderie",
    "puces",
    "marche artisanal",
    "marche de noel"
  ],

  nature: [
    "nature",
    "randonnee",
    "biodiversite",
    "balade",
    "astronomie",
    "foret",
    "ornithologie",
    "sortie nature",
    "botanique"
  ],

  associative: [
    "association",
    "associatif",
    "benevolat",
    "solidarite",
    "repair cafe",
    "rencontre citoyenne",
    "ressourcerie"
  ],

  workshop: [
    "atelier",
    "ateliers",
    "stage",
    "initiation",
    "formation",
    "menuiserie",
    "poterie",
    "ceramique",
    "couture",
    "artisanat",
    "tournage sur bois"
  ],

  wellness: [
    "yoga",
    "meditation",
    "bien etre",
    "spiritualite",
    "sophrologie",
    "relaxation",
    "qi gong",
    "tai chi"
  ],

  food: [
    "gastronomie",
    "degustation",
    "cuisine",
    "oenologie",
    "food truck",
    "repas festif",
    "atelier cuisine"
  ],

  sport: [
    "sport",
    "football",
    "basketball",
    "rugby",
    "tennis",
    "vtt",
    "cyclisme",
    "marathon",
    "course",
    "trail",
    "escalade"
  ],

  family: [
    "enfants",
    "famille",
    "familial",
    "jeune public",
    "parents",
    "petite enfance",
    "jeux pour enfants"
  ],

  heritage: [
    "patrimoine",
    "chateau",
    "monument",
    "visite guidee",
    "medieval",
    "histoire locale",
    "journees du patrimoine",
    "archeologie"
  ]

};

function contains(text: string, word: string) {
  return (" " + text + " ").includes(
    " " + normalize(word) + " "
  );
}

function classify(event: any) {

  const title = normalize(french(event.title));

  const keywords = normalize(
    Array.isArray(event.keywords?.fr)
      ? event.keywords.fr.join(" ")
      : french(event.keywords)
  );

  const description = normalize(
    french(event.description)
  );

  let bestCategory = "other";
  let bestScore = 0;

  const priority: Record<string, string[]> = {

    festival: ["festival", "festivals"],

    market: [
      "brocante",
      "vide grenier",
      "marche de noel"
    ],

    workshop: [
      "atelier",
      "ateliers",
      "initiation",
      "stage"
    ],

    art: [
      "exposition",
      "vernissage"
    ],

    music: [
      "concert",
      "concerts",
      "chorale"
    ],

    heritage: [
      "patrimoine",
      "visite guidee"
    ],

    wellness: [
      "yoga",
      "meditation",
      "sophrologie"
    ],

    food: [
      "atelier cuisine",
      "degustation"
    ],

    nature: [
      "randonnee",
      "sortie nature"
    ]

  };

  for (const [category, words] of Object.entries(RULES)) {

    let score = 0;

    for (const word of words) {

      if (contains(title, word)) {
        score += 12;
      }

      if (contains(keywords, word)) {
        score += 5;
      }

      if (contains(description, word)) {
        score += 1;
      }

    }

    const priorityWords = priority[category] || [];

    if (
      priorityWords.some(
        word => contains(title, word)
      )
    ) {
      score += category === "festival" ? 100 : 35;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }

  }

  return {
    category: bestScore >= 5
      ? bestCategory
      : "other",
    score: bestScore
  };

}

function isRelevant(event: any) {

  const title = normalize(french(event.title));

  const excluded = [

    "conseil municipal",
    "conseil communautaire",
    "reunion interne",
    "reunion administrative",
    "permanence administrative",
    "rendez vous medical",
    "consultation medicale",
    "entretien embauche",
    "recrutement interne",
    "assemblee generale ordinaire"

  ];

  return !excluded.some(
    fragment => title.includes(fragment)
  );

}

export function convert(event: any) {
  const geo = reviewOpenAgendaLocation(event);
  if (geo.decision !== 'pass_geo_screen') throw new Error('Geo V49.4: ' + geo.flags.join(','));

  const title = french(event.title).trim();

  if (!title) {
    throw new Error("Titre absent");
  }

  if (!isRelevant(event)) {
    throw new Error("Evenement hors sujet");
  }

  if (event.status !== 1) {
    throw new Error("Statut a verifier");
  }

  const location = event.location;

  if (!location || location.deleted) {
    throw new Error("Lieu absent");
  }

  if (!location.city) {
    throw new Error("Ville absente");
  }

  if (
    location.latitude == null ||
    location.longitude == null
  ) {
    throw new Error("GPS absent");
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
    throw new Error("GPS invalide");
  }

  const rawCountry =
    location.countryCode ||
    location.country;

  if (typeof rawCountry === "string") {

    const country = normalize(rawCountry);

    if (!["fr", "fra", "france"].includes(country)) {
      throw new Error("Evenement hors France");
    }

  }

  const timing = event.nextTiming;

  if (!timing?.begin || !timing?.end) {
    throw new Error("Date future absente");
  }

  const start = new Date(timing.begin);
  const end = new Date(timing.end);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end < start ||
    end.getTime() < Date.now()
  ) {
    throw new Error("Date passee ou invalide");
  }

  const license = event.rights?.license;

  if (license?.id !== "etalab-2.0") {
    throw new Error("Licence a verifier");
  }

  const source = new URL(event.canonicalUrl);

  if (
    source.protocol !== "https:" ||
    source.hostname !== "openagenda.com"
  ) {
    throw new Error("Lien source invalide");
  }

  const licensor =
    event.rights?.licensor?.name ||
    event.originAgenda?.title;

  if (!licensor) {
    throw new Error("Attribution absente");
  }

  if (event.uid == null) {
    throw new Error("Identifiant source absent");
  }

  const publisher =
    event.rights?.publisher?.name || "";

  const classification = classify(event);

  const description = [

    french(event.description),

    "",

    "Source : OpenAgenda",

    "Producteur : " + licensor,

    "Diffuseur : " + publisher,

    "Licence Ouverte 2.0",

    "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",

    "Donnees recuperees le : " +
      new Date().toISOString().slice(0, 10),

    "Horaires et informations a verifier : " +
      source.href

  ].join("\n");

  return {

    title,

    description,

    category: classification.category,

    classification_score: classification.score,

    city: location.city,

    venue: location.name || location.city,

    address: location.address || "",

    latitude,

    longitude,

    start_at: start.toISOString(),

    end_at: end.toISOString(),

    price: null,

    source_url: source.href,

    ticket_url: source.href,

    external_id: String(event.uid),

    source_name: "OpenAgenda",

    license: license.id,

    licensor,

    publisher,

    timing_id: timing.id || null

  };

}


export function convertPage(rawEvents: any[]) {
 const events:any[]=[]; const errors:any[]=[]; const seen=new Set<string>(); let duplicates=0;
 for(const event of rawEvents){try{const converted=convert(event);const fingerprint=[normalize(converted.title),normalize(converted.city),converted.start_at,converted.latitude.toFixed(3),converted.longitude.toFixed(3)].join('|');if(seen.has(fingerprint)){duplicates++;continue;}seen.add(fingerprint);events.push(converted);}catch(error){errors.push({uid:event?.uid??null,reason:error instanceof Error?error.message:String(error)});}}
 return {events,errors,duplicates};
}
