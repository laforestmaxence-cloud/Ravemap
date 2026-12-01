-- Offline rollback: remove only the additive RPC, never historical rows/functions.
DO $$ BEGIN IF current_database()<>'ravemap_v582_contract_test' THEN RAISE EXCEPTION 'V582 disposable database required'; END IF; END $$;
DROP FUNCTION public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text);
