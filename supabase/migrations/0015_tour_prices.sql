-- 0015_tour_prices.sql — each tour's public price, kept as it changes
-- (2026-12-09, tour sales stage 2). A sale may show a "was" price only when
-- the tour's price was not lower at any time in the 30 days before the sale
-- (owner: "go fair"). The site records each tour's price per language, once
-- a day and when it changes (/api/admin/price-record), so it can tell.
--
-- Applied MANUALLY by Islam via the Supabase Dashboard SQL Editor — never run
-- programmatically against the shared production database. Apply AFTER 0014.
-- Safe to re-run.
--
-- TIMING: fail-safe. Until this runs, and for 30 days after the first
-- record, no tour shows a sale price: every price stays as it is.

create table if not exists concierge.tour_prices (
  id bigserial primary key,
  -- The tour's English slug (stable across languages) and the page language.
  slug_en text not null,
  locale text not null check (locale in ('en', 'es', 'ja')),
  -- EUR per adult for 1 to 8 adults; null where that size has no price.
  per_adult jsonb not null,
  -- The day this price was first seen (Cairo time).
  since date not null,
  created_at timestamptz not null default now(),
  unique (slug_en, locale, since)
);
create index if not exists tour_prices_lookup_idx on concierge.tour_prices (slug_en, locale, since);

-- Server only (service role), like every concierge table.
alter table concierge.tour_prices enable row level security;
