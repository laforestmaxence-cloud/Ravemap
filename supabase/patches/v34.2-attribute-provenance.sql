alter table public.events add column if not exists attribute_provenance jsonb not null default '{}'::jsonb check(jsonb_typeof(attribute_provenance)='object');
comment on column public.events.attribute_provenance is 'Per-attribute source evidence; unknown values remain null. Do not infer from category.';
