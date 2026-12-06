# 0014 — leads.route

**What:** one nullable jsonb column on `concierge.leads`, `route`: the trip a
traveller built on `/design-your-trip`, as
`{ text, days, cruise, stops: [{ id, nights }] }`. NULL for every other lead.

**Why:** planner enquiries (`source = 'planner'`,
`enquiry_type = 'custom_route'`) need the places and nights kept as data, so
we can see which routes people ask for.

**Apply:** Supabase Dashboard → SQL Editor → paste `0014_leads_route.sql` →
Run. Apply after 0013. Safe to re-run.

**Before it is applied:** nothing breaks. A planner lead is stored without the
route (logged as "insert failed at 0014"), and the team email and Autoura
still show it. Other leads never touch this column.

**Check after applying:**

```sql
select reference, created_at, route->>'text' as route
from concierge.leads
where route is not null
order by created_at desc
limit 20;
```
