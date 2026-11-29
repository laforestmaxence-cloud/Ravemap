alter table public.events add column if not exists pets_allowed boolean, add column if not exists wheelchair_accessible boolean, add column if not exists setting text check(setting in ('indoor','outdoor','mixed'));
comment on column public.events.pets_allowed is 'Explicit source evidence only; null unknown';
comment on column public.events.wheelchair_accessible is 'Explicit source evidence only; null unknown';
comment on column public.events.setting is 'Explicit source evidence only; null unknown';