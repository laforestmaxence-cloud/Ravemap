create table ravemap_quality_private.department_reference_v377(code text primary key,region text not null);
alter table ravemap_quality_private.department_reference_v377 enable row level security;
revoke all on ravemap_quality_private.department_reference_v377 from public,anon,authenticated;
insert into ravemap_quality_private.department_reference_v377 select unnest(codes),region from (values
('Auvergne-Rhône-Alpes',array['01','03','07','15','26','38','42','43','63','69','73','74']),
('Bourgogne-Franche-Comté',array['21','25','39','58','70','71','89','90']),
('Bretagne',array['22','29','35','56']),('Centre-Val de Loire',array['18','28','36','37','41','45']),('Corse',array['2A','2B']),
('Grand Est',array['08','10','51','52','54','55','57','67','68','88']),('Hauts-de-France',array['02','59','60','62','80']),
('Île-de-France',array['75','77','78','91','92','93','94','95']),('Normandie',array['14','27','50','61','76']),
('Nouvelle-Aquitaine',array['16','17','19','23','24','33','40','47','64','79','86','87']),
('Occitanie',array['09','11','12','30','31','32','34','46','48','65','66','81','82']),
('Pays de la Loire',array['44','49','53','72','85']),('Provence-Alpes-Côte d’Azur',array['04','05','06','13','83','84'])) r(region,codes);
create view ravemap_quality_private.department_coverage_v377 with (security_invoker=true) as
select d.code,d.region,count(a.id) filter(where a.enabled and a.automatic_sync) as active_agendas,count(a.id) filter(where a.enabled and a.automatic_sync and a.last_success_at is not null) as successful_agendas
from ravemap_quality_private.department_reference_v377 d left join public.source_agendas a on a.department=d.code and a.country='FR' group by d.code,d.region;
create view ravemap_quality_private.region_coverage_v377 with (security_invoker=true) as select region,count(*) as departments,count(*) filter(where active_agendas>0) as departments_with_agendas,sum(active_agendas) as active_agendas,sum(successful_agendas) as successful_agendas from ravemap_quality_private.department_coverage_v377 group by region;
create view ravemap_quality_private.source_identifier_audit_v377 with (security_invoker=true) as select source_id,external_id,count(*) as links,count(distinct event_id) as events from public.event_sources where nullif(trim(external_id),'') is not null group by source_id,external_id having count(*)>1;
revoke all on ravemap_quality_private.department_coverage_v377,ravemap_quality_private.region_coverage_v377,ravemap_quality_private.source_identifier_audit_v377 from public,anon,authenticated;