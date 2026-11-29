-- Applied to Supabase as ravemap_v237_robot_genre_permissions.
-- Keep RLS and public role grants unchanged.
GRANT SELECT ON public.genres TO service_role;
GRANT SELECT, INSERT, DELETE ON public.event_genres TO service_role;
