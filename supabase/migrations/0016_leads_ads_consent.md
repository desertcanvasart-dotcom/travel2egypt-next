# 0016 — leads.ads_consent

**What:** one nullable boolean column on `concierge.leads`, `ads_consent`:
the answer to the enquiry form's optional box "tell Google this enquiry came
from its ad". `true` = ticked, `false` = shown and left unticked, `NULL` = not
shown (the visitor did not come from a Google ad) and all old rows.

**Why:** the Google Ads upload file (`/api/admin/ads-conversions`) sends only
enquiries whose visitor ticked the box, so a click code is shared with Google
only with that visitor's consent.

**Apply:** Supabase Dashboard → SQL Editor → paste `0016_leads_ads_consent.sql`
→ Run. Apply after 0015. Safe to re-run.
