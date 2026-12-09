# 0015 — tour_prices

**What:** a new table, `concierge.tour_prices`: each tour's public price per
language (EUR per adult, for 1 to 8 adults), with the day it was first seen.
A new row only when the price changes.

**Why:** a sale on the website shows the regular price crossed out. That
"was" price is only fair if the tour was not cheaper at any time in the 30
days before the sale. Sanity keeps no reliable price history, so the site
keeps its own.

**Apply:** Supabase Dashboard → SQL Editor → paste `0015_tour_prices.sql` →
Run. Apply after 0014. Safe to re-run.

**After applying:** the first record is written by the next daily run of
`.github/workflows/price-record.yml` (or run it by hand from the Actions
tab). A tour can show a sale 30 days after its first record.

**Before it is applied:** nothing breaks. No tour shows a sale price.

**Check after applying:**

```sql
select slug_en, locale, since, per_adult
from concierge.tour_prices
order by since desc, slug_en
limit 20;
```
