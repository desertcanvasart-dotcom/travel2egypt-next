/**
 * Prices by group size from Autoura → Travel2Egypt tours (owner, 1 Dec 2026): "make this number change with the
 * number of people … with the right numbers … ship what's already fine in Autoura" so the tours that don't price
 * show up as needing attention.
 *
 * Input: the JSON from scripts/autoura/compute-template-prices.mjs (Autoura's own pricing engine, read-only:
 * per person, at Autoura's house markup, lowest season, higher of EU/other passport, for 1–8 travellers, per guide
 * language). This script rounds each price UP to the euro and writes, on the mapped tour:
 *   - groupPrices[]: { lang, bands: [{minPax:n, maxPax:n, perPerson}] } for every language Autoura prices fully
 *   - groupPricesSource: "<template code> · synced <date>"
 *   - priceFrom (EN) and guideLanguagePrices.es/.ja = the lowest of those 1–8 prices (owner rule 15 Nov: "From" is
 *     the 8-traveller rate), so cards and hubs match the page.
 * A language Autoura cannot price is left as it is (that page keeps its old price and note) and is listed.
 *
 *   node --env-file=<.env> scripts/autoura/sync-group-prices.mjs --in <prices.json>            # dry run + report
 *   node --env-file=<.env> scripts/autoura/sync-group-prices.mjs --in <prices.json> --apply    # write production
 *   ... --report <file.md>   # also write the "needs attention in Autoura" list
 */
import fs from 'node:fs';
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

// Autoura template code → Travel2Egypt EN slug (matched by title and sites, 1 Dec 2026).
export const MAP = {
  'T2E-DT-ALX-01': 'private-tour-alexandria-day-tour',
  'T2E-DT-ALX-02': 'alexandria-to-cairo-private-day-tour-of-giza-pyramids-sphinx-egyptian-museum-khan-el-khalili',
  'T2E-DT-ALX-03': 'private-day-trip-to-memphis-saqqara-and-dahshur-from-alexandria',
  'T2E-DT-ASW-01': 'aswan-full-day-city-tour',
  // ASW-02: owner, 1 Dec — the Town Tour car card, named on the template day (Autoura transport_card).
  'T2E-DT-ASW-02': 'aswan-private-car-and-guide',
  'T2E-DT-ASW-03': 'nubian-life-private-nubian-village-and-nile-tour-with-motor-boat',
  'T2E-DT-ASW-04': 'edfu-el-kab-and-gebel-silsila-from-aswan',
  'T2E-DT-ASW-05': 'private-tour-transfer-from-aswan-to-luxor-by-bus',
  'T2E-DT-ASW-06': 'private-tour-sound-light-show-at-philae-temple',
  'T2E-DT-ASW-07': 'nubian-museum-local-market-tour-in-aswan',
  'T2E-DT-CAI-01': 'pyramids-of-giza-and-grand-egyptian-museum',
  'T2E-DT-CAI-02': 'egyptian-museum-coptic-cairo-al-muizz-and-khan-el-khalili',
  'T2E-DT-CAI-03': 'private-tour-memphis-saqqara-and-dahshur',
  'T2E-DT-CAI-04': 'private-tour-memphis-and-saqqara',
  'T2E-DT-CAI-05': 'memphis-saqqara-citadel-khan-tour',
  'T2E-DT-CAI-06': 'pyramids-of-giza-and-sphinx',
  'T2E-DT-CAI-07': 'cairo-private-car-and-guide',
  'T2E-DT-CAI-08': 'private-tour-the-grand-old-cairo-tour',
  'T2E-DT-CAI-10': 'the-grand-islamic-day-tour',
  'T2E-DT-CAI-11': 'egyptian-museum-citadel-and-khan-el-khalili-bazaar',
  'T2E-DT-CAI-12': 'private-tour-pyramids-of-giza-sphinx-egyptian-museum-and-khan-el-khalili-bazaar',
  'T2E-DT-CAI-13': 'meidum-and-hawara-pyramids-from-cairo',
  'T2E-DT-CAI-14': 'the-giza-sound-and-light-show-experience',
  'T2E-DT-CAI-15': 'nmec-royal-mummies-old-cairo',
  'T2E-DT-CAI-16': 'full-day-trip-to-cairo-by-plane-from-luxor',
  // Created in Autoura 1 Dec 2026 for this page (owner: "add a Giza, Memphis & Saqqara template").
  'T2E-DT-CAI-17': 'private-tour-pyramids-of-giza-sphinx-memphis-and-saqqara',
  'T2E-DT-LXR-02': 'private-tour-karnak-temple-luxor-temple',
  'T2E-DT-LXR-03': 'luxor-private-car-and-guide',
  'T2E-DT-LXR-05': 'dendera-and-abydos-temples-from-luxor',
  'T2E-DT-LXR-06': 'day-tour-to-esna-edfu-kom-ombo-from-luxor',
  'T2E-DT-LXR-07': 'day-tour-to-karnak-luxor-temples-luxor-museum',
  'T2E-DT-LXR-08': 'sound-light-show-at-karnak-temple-in-luxor',
  'T2E-DT-LXR-09': 'full-day-trip-to-luxor-by-plane-from-cairo',
  'T2E-DT-LXR-10': 'private-tour-full-day-to-grand-west-bank',
  'T2E-DT-LXR-11': 'the-ultimate-luxor-day-tour',
  'T2E-DT-LXR-12': 'esna-el-kab-and-gebel-silsila-from-luxor',
  // Mapped 1 Dec 2026 (owner: "map the 4 Autoura tours to pages"): same sites, same day plan.
  'T2E-DT-CAI-09': 'giza-pyramids-sultan-hassan-and-khan-el-khalili',
  // Group A day tours (owner, 6 Dec 2026: "go with group A"): drafts made on 5 Dec, fixed to the page's own inclusions.
  'T2E-DT-ASW-12': 'abu-simbel-by-car-from-aswan',
  'T2E-DT-CAI-26': 'minya-day-tour',
  'T2E-DT-CAI-29': 'private-tour-day-tour-to-alexandria-from-cairo',
  // Priced on the After Sunrise flight (owner, 6 Dec): the page's From; the sunrise flight costs a little more.
  'T2E-DT-LXR-18': 'skyward-solitude-private-luxor-sunrise-hot-air-balloon-experience',
  // Experiences (owner, 6 Dec): no guide; Sound & Light assistant / driver tip / water rows where the page includes them.
  'T2E-DT-LXR-20': 'private-tour-local-market-with-horse-carriage',
  'T2E-DT-ASW-13': 'aswan-felucca-adventure',
  'T2E-DT-ASW-14': 'private-tour-aswan-bird-watching-tour',
  // Tanoura (owner, 6 Dec): ticket EGP 100 pp, OUTSIDE-DINNER car, S&L assistant/tip/water, no guide
  'T2E-DT-CAI-24': 'sufi-dance-tanoura-show-in-the-wikala-of-el-ghoury',
  // Marsa Alam to the Nile by road (owner, 6 Dec): day city = sightseeing city (Luxor/Aswan guide), Marsa Alam day-trip car
  'T2E-DT-RMF-01': 'aswan-city-tour-from-marsa-alam',
  'T2E-DT-RMF-08': 'luxor-full-day-excursion-from-marsa-alam',
  // Cairo by plane from Marsa Alam (owner, 6 Dec): engine Cairo side + North Hotels return car added by hand (see JSON handAdded); flights excluded
  'T2E-DT-RMF-03': 'marsa-alam-to-cairo-full-day-tour-by-plane',
  // Safaga and El Gouna by road (owner, 6 Dec: "Apply all four"). Priced on corrected copies, the Autoura drafts are unchanged:
  // day city = Luxor / Abydos (Luxor guide), both temples' tickets, transport_lines intercity_day_trip from the resort.
  'T2E-DT-SGA-01': 'dendera-and-abydos-temples-day-tour',
  'T2E-DT-SGA-03': 'safaga-to-luxor-full-day-ancient-city-exploration',
  'T2E-DT-GOU-01': 'dendera-and-abydos-temples-from-al-gouna',
  'T2E-DT-GOU-02': 'luxor-day-tour-from-al-gouna',
  // 7 days, sleeper train, 3-night cruise, flight Luxor → Cairo. Not priceable yet: Autoura has no Luxor car card for
  // both banks in one day, and its figure includes the flight (never in a website price). Synced once both are fixed.
  'T2E-PKG-07-SLP': 'epic-egyptian-escape-a-7-day-adventure-from-pyramids-to-pharaohs',
  // Never map LXR-04 (owner, 1 Dec; deactivated in Autoura the same day): it is the Grand West Bank (LXR-10) with Tutankhamun's and Nefertari's tomb
  // tickets inside the price. Both tombs are extras, bought at the site, so the Grand West Bank page stays on LXR-10.
  // Not mapped (no page, owner to decide in Autoura): LXR-01 "six monuments" is an older copy of LXR-11 (the live
  // Ultimate Luxor page).
};
const LANGS = ['en', 'es', 'ja'];

const args = process.argv.slice(2);
const arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const apply = args.includes('--apply');
const input = JSON.parse(fs.readFileSync(arg('--in'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const token = process.env.SANITY_PRODUCTION_API_WRITE_TOKEN ?? process.env.SANITY_API_WRITE_TOKEN;
const client = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', token, useCdn: false });

const byCode = new Map(input.map((t) => [t.code, t]));
const plan = [];
const attention = []; // { what, why[] }

const HELD = {};
for (const t of input) if (HELD[t.code]) attention.push({ what: `${t.code} ${t.name}`, why: [HELD[t.code]] });
for (const t of input) if (!MAP[t.code] && !HELD[t.code]) attention.push({ what: `${t.code} ${t.name}`, why: ['No Travel2Egypt page matches this Autoura template.'] });

for (const [code, slug] of Object.entries(MAP)) {
  const t = byCode.get(code);
  const doc = await client.fetch(
    '*[_type == "tour" && !(_id in path("drafts.**")) && slug[_key == "en"][0].value.current == $slug][0]{_id, tourMode, priceBasis, priceFrom, guideLanguagePrices, "title": title[_key == "en"][0].value}',
    { slug },
  );
  if (!doc) { attention.push({ what: `${code} → ${slug}`, why: ['The website page was not found.'] }); continue; }
  if (doc.tourMode === 'group' || doc.priceBasis === 'perCar') { attention.push({ what: `${code} → ${slug}`, why: ['Website page is a group or per-car tour: not priced by group size.'] }); continue; }
  if (!t) { attention.push({ what: `${code} ${doc.title}`, why: ['Not in the Autoura price output.'] }); continue; }
  const groupPrices = [];
  const lows = {};
  for (const lang of LANGS) {
    const p = t.prices?.[lang];
    const ok = p && [1, 2, 3, 4, 5, 6, 7, 8].every((n) => typeof p[n] === 'number' && p[n] > 0);
    if (!ok) continue;
    const bands = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ _key: `p${n}`, _type: 'groupPriceBand', minPax: n, maxPax: n, perPerson: Math.ceil(p[n] - 1e-9) }));
    groupPrices.push({ _key: lang, _type: 'groupPriceLang', lang, bands });
    lows[lang] = Math.min(...bands.map((b) => b.perPerson));
  }
  const missingLangs = LANGS.filter((l) => !lows[l]);
  if (missingLangs.length) attention.push({ what: `${code} ${doc.title} (/${slug})`, why: [`No complete price for: ${missingLangs.map((l) => ({ en: 'English', es: 'Spanish', ja: 'Japanese' })[l]).join(', ')} guide.`, ...(t.missing ?? [])] });
  if (!groupPrices.length) continue;
  const set = { groupPrices, groupPricesSource: `${code} · synced ${today}` };
  if (lows.en) set.priceFrom = lows.en;
  const glp = { ...(doc.guideLanguagePrices ?? { _type: 'object' }) };
  if (lows.es) glp.es = lows.es;
  if (lows.ja) glp.ja = lows.ja;
  if (lows.es || lows.ja) set.guideLanguagePrices = glp;
  plan.push({ doc, set });
  const row = (l) => (lows[l] ? groupPrices.find((g) => g.lang === l).bands.map((b) => b.perPerson).join('/') : '—');
  console.log(`${code} → ${slug}\n  EN ${row('en')}  ES ${row('es')}  JA ${row('ja')}\n  From: €${doc.priceFrom ?? '—'} → €${lows.en ?? '(unchanged)'} · ES ${doc.guideLanguagePrices?.es ?? '—'} → ${lows.es ?? '(unchanged)'} · JA ${doc.guideLanguagePrices?.ja ?? '—'} → ${lows.ja ?? '(unchanged)'}`);
}

const md = [`# Autoura prices: needs attention (${today})`, '', `Priced on the website: ${plan.length} tours. Needs attention: ${attention.length}.`, '',
  ...attention.flatMap((a) => [`- **${a.what}**`, ...a.why.map((w) => `  - ${w}`)])].join('\n');
if (arg('--report')) fs.writeFileSync(arg('--report'), md + '\n');
console.log(`\n${plan.length} tour(s) to price; ${attention.length} need attention.`);
if (!apply) { console.log('dry run. Pass --apply to write production.'); process.exit(0); }
await writeRollback(client, plan.map((p) => p.doc._id), 'before-group-prices');
for (const { doc, set } of plan) { await client.patch(doc._id).set(set).commit(); console.log(`APPLIED ${doc._id}`); }
