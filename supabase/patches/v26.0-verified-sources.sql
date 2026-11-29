insert into public.source_agendas(provider,external_id,title,country,enabled,automatic_sync,priority,sync_interval_hours,max_pages_per_run,page_size,next_sync_at) values
('openagenda','9969608','Shotgun','FR',true,true,10,24,2,50,now()),
('openagenda','889555','Festival Culture Bar-Bars','FR',true,true,10,24,2,50,now()),
('openagenda','90134339','Combo95','FR',true,true,10,24,2,50,now()),
('openagenda','69319016','Agenda Culturel Scène des Mondes','FR',true,true,10,24,2,50,now()),
('openagenda','82432474','Canal 93','FR',true,true,10,24,1,20,now()),
('openagenda','82470621','Nantes Métropole','FR',true,true,10,24,2,50,now()),
('openagenda','64168411','Ville de Limoges','FR',true,true,10,24,2,50,now()),
('openagenda','78167052','Dijon Métropole','FR',true,true,10,24,2,50,now()),
('openagenda','58283825','Banzaï Lab','FR',true,false,10,24,1,20,now())
on conflict(provider,external_id) do nothing;