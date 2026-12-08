-- 0014_leads_route.sql — the route a traveller built on /design-your-trip
-- (2026-12-06): { text, days, cruise, stops: [{ id, nights }] }. NULL for
-- every other lead and for old rows.
--
-- Applied MANUALLY by Islam via the Supabase Dashboard SQL Editor — never run
-- programmatically against the shared production database. Apply AFTER 0013.
-- Safe to re-run.
--
-- TIMING: fail-soft. Until this runs, a planner lead is stored without its
-- route (the insert retries at the 0012 tier, logged); the team email and
-- Autoura still carry it.

alter table concierge.leads add column if not exists route jsonb null;
