
import { createClient } from "npm:@supabase/supabase-js@2";

const VERSION = "38.6";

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

  const originalUrl = String(raw.canonicalUrl || "").trim();
  let sourceUrl = originalUrl;
  // Regional DATAtourisme records have an external canonical POI URL.
  // Preserve the original URL in attribution, but use the stable OpenAgenda event identity.
  try {
    const original = new URL(originalUrl);
    const pub = new URL(String(raw.rights?.publisher?.url || ""));
    if (original.protocol === "https:" && original.hostname === "data.datatourisme.fr" &&
        !original.username && !original.password && !original.port &&
        /^\/[0-9A-Za-z_-]+\/[0-9a-f-]+\/?$/i.test(original.pathname) &&
        pub.protocol === "https:" && pub.hostname === "openagenda.com" &&
        !pub.username && !pub.password && !pub.port &&
        /^\/datatourisme-region-[a-z0-9-]+\/?$/.test(pub.pathname) &&
        Number(raw.rights?.publisher?.agendaUid) === Number(raw.originAgenda?.uid) &&
        /^\d+$/.test(String(raw.uid)) && /^[a-z0-9-]+$/.test(String(raw.slug))) {
      sourceUrl = "https://openagenda.com" + pub.pathname.replace(/\/$/,"") + "/events/" + raw.uid + "_" + raw.slug;
    }
  } catch { /* existing URL validation rejects invalid input */ }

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

    "Source originale : " + originalUrl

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

Deno.serve(async request => {

  const started = Date.now();

  if (request.method !== "POST") {

    return response({
      success: false,
      message: "Methode non autorisee."
    }, 405);
  }

  if (
    !SYNC_SECRET ||
    request.headers.get("x-sync-secret") !==
      SYNC_SECRET
  ) {

    return response({
      success: false,
      message: "Acces refuse."
    }, 401);
  }

  if (
    !SUPABASE_URL ||
    !SERVICE_KEY ||
    !OPENAGENDA_KEY
  ) {

    return response({
      success: false,
      message: "Configuration incomplete."
    }, 500);
  }

  const db = createClient(

    SUPABASE_URL,

    SERVICE_KEY,

    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );

  let body: any;

  try {

    body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new Error("JSON invalide");
    }

  } catch {

    return response({
      success: false,
      message: "Corps JSON invalide."
    }, 400);
  }

  if (body.test === true) {

    const { data, error } = await db
      .from("sync_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (error) {

      return response({
        success: false,
        message: error.message
      }, 500);
    }

    return response({

      success: true,

      version: VERSION,

      enabled: data.enabled,

      max_events: data.max_events_per_run,

      future_only: true,

      pagination: true,

      license_format_fixed: true,

      rejection_diagnostic: true,
      observation_capture: true
    });
  }

  // Diagnostic sans ecriture dans la base.

  if (body.diagnostic === true) {

    try {

      const agenda = String(
        body.agenda_uid || "50522407"
      );

      const page = await getPage(
        agenda, 20, null
      );

      const reasons: Record<string, number> = {};

      const examples: any[] = [];

      let accepted = 0;
      let rejected = 0;

      for (const raw of page.events) {

        let result;

        try {

          result = convert(raw);

        } catch {

          result = reject("conversion_exception");
        }

        if (result.event) {

          accepted++;

          if (examples.length < 3) {

            examples.push({

              title: result.event.title,

              category: result.event.category,

              license: result.event.license,

              licensor: result.event.licensor,

              publisher: result.event.publisher,

              timing_id: result.event.timing_id
            });
          }

        } else {

          rejected++;

          increment(
            reasons,
            result.reason || "motif_inconnu"
          );
        }
      }

      return response({

        success: true,

        version: VERSION,

        diagnostic: true,

        total_available: page.total ?? null,

        detected: page.events.length,

        accepted,

        rejected,

        rejection_reasons: reasons,

        examples
      });

    } catch (error) {

      return response({

        success: false,

        version: VERSION,

        message: String(error)

      }, 500);
    }
  }

  const claim = await db.rpc(
    "claim_sync_source"
  );

  if (claim.error) {

    return response({

      success: false,

      message: claim.error.message

    }, 500);
  }

  const job = claim.data;

  if (!job || job.status !== "claimed") {

    return response({

      success: true,

      version: VERSION,

      status: job?.status || "idle"
    });
  }

  const source = job.source;
  const token = job.lock_token;

  let runId: string | null = null;

  let cursor: any =
    validCursor(source.sync_cursor)
      ? source.sync_cursor
      : null;

  const resumed = validCursor(cursor);

  let state = "partial";

  let message: string | null = null;

  let totalAvailable: number | null = null;

  const rejectionReasons:
    Record<string, number> = {};

  const categoryStats:
    Record<string, number> = {};

  const stats = {

    detected: 0,
    observations_saved: 0,
    imported: 0,
    duplicates: 0,
    rejected: 0,
    errors: 0,
    pages: 0
  };

  const maxEvents = Math.max(

    1,

    Math.min(
      300,
      Number(job.max_events || 20)
    )
  );

  const pageSize = Math.max(

    1,

    Math.min(
      100,
      Number(source.page_size || 20)
    )
  );

  const maxPages = Math.max(

    1,

    Math.min(
      3,
      Number(source.max_pages_per_run || 1)
    )
  );

  const seen = new Set<string>();

  if (cursor) {

    seen.add(JSON.stringify(cursor));
  }

  try {

    const run = await db
      .from("source_sync_runs")
      .insert({

        agenda_id: source.id,

        provider: "openagenda",

        status: "running"

      })
      .select("id")
      .single();

    if (run.error) {

      throw new Error(run.error.message);
    }

    runId = run.data.id;

    for (
      let pageNumber = 0;
      pageNumber < maxPages;
      pageNumber++
    ) {

      if (Date.now() - started > 45000) {

        message = "Limite de temps atteinte.";

        break;
      }

      const remaining =
        maxEvents - stats.detected;

      if (remaining <= 0) break;

      const page = await getPage(

        String(source.external_id),

        Math.min(pageSize, remaining),

        cursor
      );

      if (typeof page.total === "number") {

        totalAvailable = page.total;
      }

      const events = page.events;

      // Archive licensed raw observations before filtering or conversion.
      const capture = await db.rpc("ravemap_capture_openagenda_v351", {
        p_agenda: Number(source.external_id),
        p_events: events
      });
      if (capture.error) {
        throw new Error("Observation archive failed: " + capture.error.code);
      }
      stats.observations_saved += Number(capture.data || 0);

      stats.pages++;

      let pageComplete = true;

      for (const raw of events) {

        if (Date.now() - started > 60000) {

          pageComplete = false;

          message = "Page a reprendre.";

          break;
        }

        stats.detected++;

        let converted;

        try {

          converted = convert(raw);

        } catch {

          converted = reject(
            "conversion_exception"
          );
        }

        if (!converted.event) {

          stats.rejected++;

          increment(

            rejectionReasons,

            converted.reason || "motif_inconnu"
          );

          continue;
        }

        const event = converted.event;

        increment(
          categoryStats,
          event.category
        );

        const imported = await db.rpc(

          "import_source_event",

          { p: event }
        );

        if (imported.error) {

          stats.errors++;

          state = "failed";

          message = imported.error.message;

          pageComplete = false;

          break;
        }

        const result = imported.data;

        if (result?.status === "imported") {

          stats.imported++;

        } else if (
          result?.status === "duplicate"
        ) {

          stats.duplicates++;

        } else {

          stats.errors++;

          state = "failed";

          message =
            result?.message ||
            "Resultat importation inattendu.";

          pageComplete = false;

          break;
        }
      }

      if (!pageComplete) break;

      const next = page.after;

      if (
        events.length === 0 ||
        !validCursor(next)
      ) {

        state = "completed";

        cursor = null;

        break;
      }

      const fingerprint =
        JSON.stringify(next);

      if (seen.has(fingerprint)) {

        state = "failed";

        stats.errors++;

        message =
          "Curseur repete : pagination interrompue.";

        break;
      }

      seen.add(fingerprint);

      cursor = next;
    }

  } catch (error) {

    state = "failed";

    stats.errors++;

    message = error instanceof Error
      ? error.message
      : String(error);
  }

  if (state === "partial" && !message) {
    message = stats.detected >= maxEvents
      ? "Limite d'evenements atteinte : reprise au prochain passage."
      : "Limite de pages atteinte : reprise au prochain passage.";
  }

  console.log(JSON.stringify({

    version: VERSION,

    source: source.title,

    status: state,

    stats,

    rejection_reasons: rejectionReasons,

    category_stats: categoryStats

  }));

  try {

    if (runId) {

      const saved = await db.rpc(

        "record_auto_sync",

        {

          p_source_id: source.id,

          p_lock_token: token,

          p_run_id: runId,

          p_stats: { ...stats, rejection_reasons: rejectionReasons, total_available: totalAvailable, cursor_saved: validCursor(cursor) },

          p_status: state,

          p_cursor: cursor,

          p_error: message
        }
      );

      if (
        saved.error ||
        saved.data !== true
      ) {

        throw new Error(

          saved.error?.message ||
          "Historique non enregistre."
        );
      }

    } else {

      const released = await db.rpc(

        "release_sync_source",

        {

          p_source_id: source.id,

          p_lock_token: token,

          p_status: "failed",

          p_cursor: cursor,

          p_error: message
        }
      );

      if (
        released.error ||
        released.data !== true
      ) {

        throw new Error(

          released.error?.message ||
          "Verrou non libere."
        );
      }
    }

  } catch (error) {

    return response({

      success: false,

      version: VERSION,

      source: source.title,

      stats,

      rejection_reasons: rejectionReasons,

      message:
        "Erreur finalisation : " +
        String(error)

    }, 500);
  }

  return response({

    success: state !== "failed",

    version: VERSION,

    source: source.title,

    status: state,

    future_only: true,

    total_available: totalAvailable,

    resumed_from_cursor: resumed,

    cursor_saved: validCursor(cursor),

    stats,

    rejection_reasons: rejectionReasons,

    category_stats: categoryStats,

    message,

    duration_ms: Date.now() - started

  }, state === "failed" ? 500 : 200);

});
