# RaveMap V42.7 — strict economy review (2026-11-30)
Read-only database inspection; no worker execution, index build, activation or subscription change.
## Observed
At 12:51:19 UTC: pg_stat_database blks_read 155674, blks_hit 2137175626, temp_files 2385, temp_bytes 7315286560, reset 2026-11-19 16:32:01 UTC. Prior sample: 155038, 2136103574, 2376, 7292627524. Counters are cumulative, not the platform Disk IO balance. Actual balance must be verified in Supabase dashboard before activation.
Legacy OpenAgenda/Nantes enrichment cron jobs inactive; V426 cursor rows enabled=false and last_run=null. Legacy pg_stat_statements calls unchanged at 37 and 56 respectively.
## Index candidates — NOT applied
- openagenda_raw_v351(event_uid, agenda_uid, id DESC): existing history index starts with agenda_uid; Nantes can use that existing index, general event_uid lookup may benefit from reversed leading key.
- nantes_rows_v366 expression composite ((payload->>'lien_agenda'),(payload->>'nom'),(payload->>'date'),(payload->>'heure_debut')): currently only occurrence_id PK. Verify plain EXPLAIN after recovery, then build individually in maintenance window, outside a transaction if CONCURRENTLY is used. Do not blindly create both.
- Existing events PK and event_sources event_id index support cursor and per-event lookup. No duplicate indexes now.
## Redundancy confirmed from function definitions
- V405 and V410 classification share the same eligibility join and manual assignment checks; combine rule sets preserving V405 precedence and version/evidence; queue by changed source/version, not full scan.
- V411 free and general price functions both update price_v411; legacy free lacks method/parsed expected by V412 refresh. Consolidate after checking parser coverage; migrate provenance only with verified source evidence. Avoid automatic changes to manual prices.
- V409 tags includes observed_at in equality comparison, causing potential rewrites when content is unchanged. Compare meaningful values and source version; keep last-seen telemetry separate.
## Future design, not deployed
One orchestrator, staggered jobs, persistent dirty-event queue keyed by event and source fingerprint, bounded batches, no-op detection, incremental per-source cursors, retry/backoff, fair rotation, private metrics. Keep lifecycle and license revocation checks prioritized. Use existing economy cron settings until dashboard confirms recovery. Do not run EXPLAIN ANALYZE on production mutations. V426 scans 5 IDs per invocation but still needs targeted indexes and runtime verification; cursor alone is not a change-driven queue. Before activation verify exact-match ambiguity, manual overrides, stale-license cleanup, and nonblocking locks. Start one worker at a time; measure lightweight counter deltas and actual Disk IO balance. No cost increase authorized.
