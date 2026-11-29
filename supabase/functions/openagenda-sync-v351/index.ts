
import { createClient } from "npm:@supabase/supabase-js@2";

const VERSION = 35.1;

const HEADERS = {
  "Access-Control-Allow-Origin": "https://laforestmaxence-cloud.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Content-Type": "application/json",
  "Vary": "Origin"
};

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: HEADERS
  });
}

async function openAgenda(path: string) {
  const key = Deno.env.get("OPENAGENDA_API_KEY");

  if (!key) {
    throw new Error("Cle OpenAgenda absente");
  }

  const response = await fetch(
    "https://api.openagenda.com/v2/" + path,
    {
      headers: {
        "key": key,
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(25000)
    }
  );

  if (!response.ok) {
    throw new Error("OpenAgenda HTTP " + response.status);
  }

  const data = await response.json();

  if (data.success === false) {
    throw new Error("Requete OpenAgenda refusee");
  }

  return data;
}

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

function convert(event: any) {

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

function sanitizeCursor(value: any) {

  if (value == null) {
    return null;
  }

  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > 10
  ) {
    throw new Error("Curseur invalide");
  }

  return value.map(item => {

    if (
      typeof item !== "string" &&
      typeof item !== "number"
    ) {
      throw new Error("Curseur invalide");
    }

    const text = String(item);

    if (text.length > 300) {
      throw new Error("Curseur trop long");
    }

    return text;

  });

}

Deno.serve(async (req) => {

  if (req.method === "OPTIONS") {

    return new Response(null, {
      status: 204,
      headers: HEADERS
    });

  }

  if (
    req.method !== "POST" &&
    req.method !== "GET"
  ) {

    return reply({
      error: "Methode non autorisee"
    }, 405);

  }

  try {

    const authorization =
      req.headers.get("Authorization");

    if (!authorization) {

      return reply({
        error: "Connexion obligatoire"
      }, 401);

    }

    const supabase = createClient(

      Deno.env.get("SUPABASE_URL")!,

      Deno.env.get("SUPABASE_ANON_KEY")!,

      {
        global: {
          headers: {
            Authorization: authorization
          }
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }

    );

    const token = authorization.replace(
      /^Bearer\s+/i,
      ""
    );

    const user = await supabase.auth.getUser(token);

    if (user.error || !user.data.user) {

      return reply({
        error: "Session invalide"
      }, 401);

    }

    const admin = await supabase.rpc(
      "is_ravemap_admin"
    );

    if (admin.error || admin.data !== true) {

      return reply({
        error: "Acces administrateur refuse"
      }, 403);

    }

    let body: any = {};

    if (req.method === "POST") {

      body = await req.json().catch(() => ({}));

    }

    if (!body || typeof body !== "object") {
      body = {};
    }

    /* TEST DE CONNEXION */

    if (
      body.test === true ||
      req.method === "GET"
    ) {

      const data = await openAgenda(
        "agendas?size=1"
      );

      return reply({

        success: true,

        message: "OpenAgenda V35.1 operationnel",

        agendas: data.total,

        version: VERSION,

        pagination: true,

        max_page_size: 100

      });

    }

    /* RECHERCHE DES AGENDAS */

    if (body.action === "search") {

      const search = String(
        body.search || ""
      ).trim().slice(0, 100);

      if (!search) {

        return reply({
          error: "Recherche vide"
        }, 400);

      }

      const params = new URLSearchParams();

      params.set("size", "20");
      params.set("search", search);

      const data = await openAgenda(
        "agendas?" + params.toString()
      );

      return reply({

        success: true,

        total: data.total,

        agendas: (data.agendas || []).map(
          (a: any) => ({

            uid: a.uid,

            title: a.title,

            description: a.description,

            official: a.official,

            slug: a.slug

          })
        )

      });

    }

    /* IMPORTATION PAGINEE */

    const agenda = Number(
      body.agenda_uid || 50522407
    );

    if (
      !Number.isSafeInteger(agenda) ||
      agenda <= 0
    ) {

      return reply({
        error: "Identifiant agenda invalide"
      }, 400);

    }

    const requestedSize = Number(
      body.size || 100
    );

    const size = Number.isFinite(requestedSize)

      ? Math.max(
          1,
          Math.min(
            100,
            Math.floor(requestedSize)
          )
        )

      : 100;

    const after = sanitizeCursor(body.after);

    const params = new URLSearchParams();

    params.set("size", String(size));

    if (body.future_only === true) {

      params.append("relative[]", "upcoming");

      params.append("relative[]", "current");

    }

    if (after) {

      for (const value of after) {

        params.append("after[]", value);

      }

    }

    const data = await openAgenda(

      "agendas/" +
      agenda +
      "/events?" +
      params.toString()

    );

    const events: any[] = [];

    const errors: any[] = [];

    const seen = new Set<string>();

    const categoryStats: Record<string, number> = {};

    let localDuplicates = 0;

    const rawEvents = Array.isArray(data.events)
      ? data.events
      : [];

    // V35.1: capture licensed provider observations before conversion.
    const archive = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const capture = await archive.rpc("ravemap_capture_openagenda_v351", { p_agenda: agenda, p_events: rawEvents });
    if (capture.error) throw new Error("Observation archive failed: " + capture.error.code);
    for (const event of rawEvents) {

      try {

        const converted = convert(event);

        const fingerprint = [

          normalize(converted.title),

          normalize(converted.city),

          converted.start_at,

          converted.latitude.toFixed(3),

          converted.longitude.toFixed(3)

        ].join("|");

        if (seen.has(fingerprint)) {

          localDuplicates++;

          continue;

        }

        seen.add(fingerprint);

        events.push(converted);

        categoryStats[converted.category] =

          (categoryStats[converted.category] || 0) + 1;

      } catch (error) {

        errors.push({

          uid: event?.uid || null,

          title: french(event?.title) || "Inconnu",

          reason: error instanceof Error

            ? error.message

            : String(error)

        });

      }

    }

    const nextCursor =

      Array.isArray(data.after) &&
      data.after.length > 0

        ? data.after

        : null;

    const repeatedCursor =

      after !== null &&
      nextCursor !== null &&

      JSON.stringify(after.map(String)) ===

      JSON.stringify(nextCursor.map(String));

    const hasMore =

      rawEvents.length > 0 &&

      nextCursor !== null &&

      !repeatedCursor;

    return reply({

      success: true,

      version: VERSION,

      source: "OpenAgenda",

      agenda_uid: agenda,

      total_available: data.total,

      detected: rawEvents.length,

      converted: events.length,

      local_duplicates: localDuplicates,

      rejected: errors.length,

      category_stats: categoryStats,

      events,

      errors,

      after: hasMore ? nextCursor : null,

      has_more: hasMore,

      repeated_cursor: repeatedCursor,

      page_size: size,

      future_only: body.future_only === true

    });

  } catch (error) {

    return reply({

      success: false,

      error: error instanceof Error

        ? error.message

        : String(error),

      version: VERSION

    }, 500);

  }

});