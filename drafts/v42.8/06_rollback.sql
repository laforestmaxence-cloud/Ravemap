-- DRAFT: safe stop, not destructive. Preserve queue for later inspection.
begin;
update ravemap_quality_private.economy_control_v428 set enabled=false where id;
commit;
-- No production cron changes or replacement of old functions in this draft.
-- If future integration adds triggers or cron jobs, disable only those new objects after inspection.
-- Existing event changes are NOT automatically reverted by disabling a worker.
-- Before activation create an audited per-event before-image journal with compare-and-swap
-- rollback; do not overwrite later manual edits. No data reversal is implemented here.
