-- 0016_leads_ads_consent.sql — the enquiry form's optional "tell Google this
-- enquiry came from its ad" box (2026-12-14). true = ticked, false = shown
-- and left unticked, NULL = not shown (the visitor did not arrive from a
-- Google ad) and every old row.
--
-- Applied MANUALLY by Islam via the Supabase Dashboard SQL Editor — never run
-- programmatically against the shared production database. Apply AFTER 0015.
-- Safe to re-run.
--
-- TIMING: fail-soft. Until this runs, an enquiry from an ad is stored without
-- the answer (the insert retries at the next tier, logged), and so it never
-- goes into the Google Ads upload file.

alter table concierge.leads add column if not exists ads_consent boolean null;
