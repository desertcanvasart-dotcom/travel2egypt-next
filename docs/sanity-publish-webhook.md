# Fewer Sanity requests: set-up

Pages refresh once a day. When something is published in Sanity, Sanity calls the website and the affected pages refresh on their next visit. **Do steps 1 and 2 before merging the pull request**: without them a change in Sanity can take up to a day to show.

## 1. Railway: the secret
Website service → Variables → add `SANITY_REVALIDATE_SECRET`, a long random value. Make one with:

```bash
openssl rand -hex 32
```

Adding a variable may redeploy the website. Only do this while Sanity is working.

## 2. Sanity: the webhook
sanity.io/manage → project → API → Webhooks → Create webhook.

| Field | Value |
|---|---|
| Name | Website refresh |
| URL | `https://travel2egypt.org/api/revalidate` |
| Dataset | `production` |
| Trigger on | Create, Update, Delete |
| Filter | `_type in ["siteSettings","homePage","tour","tourLanding","tourCategory","theme","nileCruise","nileCruisesArchive","dayToursArchive","article","editorialCategory","editorialPage","city","guideArticle","travelTip","travelTipCategory","travelTipsArchive","hotel","hotelsArchive","foodArticle","foodHub","fieldGuide","faqEntry","faqCategory","legalPage","wikiMonument","wikiPerson","wikiDeity","wikiDynasty"]` |
| HTTP method | POST |
| Drafts, versions | off |
| Secret | the same value as step 1 |

Projection:

```groq
{
  _id, _type,
  "before": before(){ "slugs": slug[]{ _key, "current": value.current }, "slug": slug.current, language },
  "after": after(){ "slugs": slug[]{ _key, "current": value.current }, "slug": slug.current, language },
  "citySlugs": parentCity->slug[]{ _key, "current": value.current }
}
```

Until the pull request is live the calls fail with 404. That is harmless.

## 3. Railway: deploy only when the website changes
Website service → Settings → Watch Paths, one per line:

```
**
!/review/**
!/docs/**
!/scripts/**
!/reports/**
!/e2e/**
!/supabase/**
!/.github/**
!/migration/rollback/**
```

This is set in Railway, not in a `railway.json`: Railway is retiring those files on 1 Jan 2027.

## 4. Check
- Publish a small change to one tour. Wait a few seconds, then open its page: the change is there.
- The webhook's log in Sanity shows status 200.
- After a week, compare API CDN requests per day. Before: about 150,000 on a day with no deployment, plus about 29,000 per deployment. A full build now makes about 6,800 (8 Dec 2026).
