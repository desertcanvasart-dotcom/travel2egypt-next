/**
 * Owner, 30 Nov 2026: on DAY TOURS, children under 6 go free and children aged 6–11 pay 50% (was: under 12, 50%).
 * Packages keep their own rule (flights: infant under 2, child 2+). This rewrites the standard panel row
 * ("Children under 12: 50% off", and its "flights are quoted separately / separate" variants) on every live day
 * tour, EN/ES/JA, in Sanity AND in review/locked/*.md, so a later re-import cannot bring the old rule back.
 * Rows that state a venue's own rule (dinner cruise 5–11, Sound & Light "not recommended", GEM "children and
 * students") are left as they are and listed.
 *   node --env-file=<.env> scripts/day-tour-format/children-under-6-free-2026-11-30.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { writeRollback } from '../lib/content-gates.mjs';

const ROWS = {
  en: { from: 'Children under 12', to: 'Children', text: {
    '50% off': 'under 6 free · 6 to 11: 50% off',
    '50% off the tour price (flights are quoted separately)': 'under 6 free · 6 to 11: 50% off the tour price (flights are quoted separately)',
    '50% off the tour price (flights are separate)': 'under 6 free · 6 to 11: 50% off the tour price (flights are separate)' } },
  es: { from: 'Niños menores de 12 años', to: 'Niños', text: {
    '50 % de descuento': 'menores de 6 años, gratis · de 6 a 11 años, 50 % de descuento',
    '50 % de descuento en el precio de la excursión (los vuelos se cotizan aparte)': 'menores de 6 años, gratis · de 6 a 11 años, 50 % de descuento en el precio de la excursión (los vuelos se cotizan aparte)',
    '50 % de descuento sobre el precio de la excursión (los vuelos van aparte)': 'menores de 6 años, gratis · de 6 a 11 años, 50 % de descuento sobre el precio de la excursión (los vuelos van aparte)' } },
  ja: { from: '12歳未満のお子様', to: 'お子様', text: {
    '50%割引': '6歳未満は無料・6〜11歳は50%割引', '50％割引': '6歳未満は無料・6〜11歳は50％割引',
    'ツアー料金の50%割引（航空券は別途お見積もり）': '6歳未満は無料・6〜11歳はツアー料金の50%割引（航空券は別途お見積もり）',
    'ツアー料金の50%割引（航空券は別）': '6歳未満は無料・6〜11歳はツアー料金の50%割引（航空券は別）' } },
};
const WK = { 'Children under 12 pay half price.': 'Children under 6 go free; from 6 to 11 they pay half price.' };
const apply = process.argv.includes('--apply');
const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-01-01', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const docs = await c.fetch('*[_type == "tour" && type == "dayTour" && !(_id in path("drafts.**")) && hidden != true && defined(dayTourIntro)]{_id, "s": slug[_key=="en"][0].value.current, dayTourIntro}');
const plan = [], left = [];
for (const d of docs) {
  let changed = false;
  const intro = d.dayTourIntro.map((it) => {
    const R = ROWS[it.lang];
    const panelRows = (it.panelRows ?? []).map((r) => {
      if (R && r.label === R.from) {
        const t = R.text[r.text];
        if (!t) { left.push(`${d.s} ${it.lang}: "${r.label}: ${r.text}"`); return r; }
        changed = true; return { ...r, label: R.to, text: t };
      }
      if (/child|niñ|お子様|12歳/i.test(r.label ?? '')) left.push(`${d.s} ${it.lang}: "${r.label}: ${r.text}" (own rule, kept)`);
      return r;
    });
    const worthKnowing = (it.worthKnowing ?? []).map((w) => (WK[w] ? ((changed = true), WK[w]) : w));
    return { ...it, panelRows, worthKnowing };
  });
  if (changed) plan.push({ id: d._id, s: d.s, intro });
}
if (await c.fetch('count(*[_id in $ids])', { ids: plan.map((p) => `drafts.${p.id}`) })) throw new Error('a draft exists for one of these tours');
console.log(`day tours to update: ${plan.length} / ${docs.length} checked`); if (process.argv.includes("--list")) console.log(plan.map((p) => p.s).join(" ")); for (const l of left) console.log('  kept/unknown', l);
// Locked copy: the same rows in review/locked day-tour files.
const dir = new URL('../../review/locked/', import.meta.url);
let files = 0;
// Day-tour files only (packages keep their own rule): an EN file with the day-tour "## Your day" section, and its
// .es.md / .ja.md siblings.
const all = readdirSync(dir).filter((f) => f.endsWith('.md'));
const dayBases = new Set(all.filter((f) => !/\.(es|ja)\.md$/.test(f) && /\n## Your day\n/.test(readFileSync(new URL(f, dir), 'utf8'))).map((f) => f.replace(/\.md$/, '')));
for (const f of all) {
  if (!dayBases.has(f.replace(/\.(es|ja)\.md$|\.md$/, ''))) continue;
  let s = readFileSync(new URL(f, dir), 'utf8'); const o = s;
  for (const R of Object.values(ROWS)) for (const [a, b] of Object.entries(R.text)) s = s.split(`**${R.from}:** ${a}\n`).join(`**${R.to}:** ${b}\n`).split(`**${R.from}：** ${a}\n`).join(`**${R.to}：** ${b}\n`);
  for (const [a, b] of Object.entries(WK)) s = s.split(`- ${a}\n`).join(`- ${b}\n`);
  if (s !== o) { files++; if (apply) writeFileSync(new URL(f, dir), s); }
}
console.log(`locked files to update: ${files}`);
if (!apply) { console.log('dry run'); process.exit(0); }
await writeRollback(c, plan.map((p) => p.id), 'before-children-under-6-free');
for (const p of plan) await c.patch(p.id).set({ dayTourIntro: p.intro }).commit();
console.log(`APPLIED ${plan.length} tours`);
