/**
 * Per-person prices for 1..8 travellers for every Travel2Egypt tour template in Autoura, per guide
 * language (en / es / ja), computed by Autoura's OWN pricing engine — READ-ONLY.
 *
 *   node scripts/autoura/compute-template-prices.mjs [--code T2E-DT-ASW-02[,…]] --out <file.json>
 *        [--as-of 2026-11-19T13:00:00Z]   # calibration: price with the rates + EUR/EGP rate of that moment
 *   AUTOURA_DIR=<checkout> … — price with another Autoura checkout (default /Users/islamhussein/autoura-saas)
 *
 * Method (the website's rule = Autoura's publish rule, lib/publish/public-rate.ts):
 *   · engine: lib/auto-pricing-service.ts calculateMultiTierPricing(template, tenant, tiers, 2, isEu,
 *     { marginPercent: house margin, language: 'English' | 'Spanish' | 'Japanese' }) — exactly what
 *     public-rate runEngine() calls. One run prices the whole per-traveller sheet (1..40):
 *       cost(pax)  = groupFixed (guide, car-less fixed lines) + transport(pax) (vehicle re-chosen by
 *                    group size: sedan / hiace / coaster / bus bands) + perPerson × pax (tickets,
 *                    meals, water, activities)
 *       selling    = cost + cost × 30 %;  per person = selling / pax
 *     No travel date → lowest season; T2E has no operator season premium (pricing_seasons empty).
 *   · both passport bases (EU, other); each count takes the HIGHER of the two;
 *   · one tier per language: the cheapest whose every count 1..8 is complete on both bases.
 *   · a language is null when the chosen tier has a hole that touches 1..8 travellers; each hole is
 *     listed in `missing` in the engine's own words (prefixed with the guide language when only that
 *     language is affected). Holes for vehicles that only carry > 8 people (coaster, bus) do not
 *     block 1..8, but are kept in `notes` — Autoura's own Publish panel would still refuse them.
 *
 * Read-only: Postgres is read inside BEGIN TRANSACTION READ ONLY (+ session read-only); the engine
 * runs in a child process (scripts/autoura/engine-runner.mts, Autoura's tsx + tsconfig) whose
 * fetch is wrapped so any non-GET request to Supabase throws.
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// AUTOURA_DIR: another checkout (a worktree) of Autoura, e.g. to price with a branch before it is merged.
const AUTOURA = process.env.AUTOURA_DIR || '/Users/islamhussein/autoura-saas'
const TENANT = '11271ceb-709a-40ef-ba14-81cac60953a9'
const LANGS = { en: 'English', es: 'Spanish', ja: 'Japanese' }
const PAX = [1, 2, 3, 4, 5, 6, 7, 8]
const HERE = dirname(fileURLToPath(import.meta.url))

const args = process.argv.slice(2)
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const codes = (arg('--code') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
const outFile = arg('--out')
const asOf = arg('--as-of')
if (!outFile) { console.error('usage: node scripts/autoura/compute-template-prices.mjs [--code CODE[,CODE]] [--as-of ISO] --out <file.json>'); process.exit(2) }

const env = Object.fromEntries(readFileSync(join(AUTOURA, '.env.local'), 'utf8').split('\n')
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]))
const { Client } = createRequire(join(AUTOURA, 'package.json'))('pg')

// ---------- 1. Postgres, read-only ----------
const pg = new Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
await pg.connect()
await pg.query('SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY')
await pg.query('SET default_transaction_read_only = on')
await pg.query('BEGIN TRANSACTION READ ONLY')
const ro = (await pg.query('SHOW transaction_read_only')).rows[0].transaction_read_only
if (ro !== 'on') throw new Error('could not make the connection read-only — stopping')

const templates = (await pg.query(
  `SELECT id, template_code AS code, template_name AS name, tour_type AS type, is_active
     FROM tour_templates WHERE tenant_id = $1 ${codes.length ? 'AND template_code = ANY($2)' : ''} ORDER BY template_code`,
  codes.length ? [TENANT, codes] : [TENANT])).rows
if (codes.length && templates.length !== codes.length) {
  const found = new Set(templates.map((t) => t.code))
  console.error(`not found: ${codes.filter((c) => !found.has(c)).join(', ')}`)
}
const seasons = (await pg.query(
  `SELECT s.name, s.uplift_percent, s.is_active, d.start_date, d.end_date, d.label
     FROM pricing_seasons s LEFT JOIN pricing_season_dates d ON d.season_id = s.id
    WHERE s.tenant_id = $1 ORDER BY d.start_date`, [TENANT])).rows
const seasonDates = (await pg.query('SELECT count(*)::int AS n FROM pricing_season_dates WHERE tenant_id = $1', [TENANT])).rows[0].n
const supplierSeasons = {}
for (const t of ['guide_rates', 'entrance_fees', 'activity_rates', 'meal_rates']) {
  supplierSeasons[t] = (await pg.query(`SELECT coalesce(season::text, '(none)') AS season, count(*)::int AS n FROM ${t} WHERE tenant_id = $1 AND coalesce(is_active, true) GROUP BY 1 ORDER BY 2 DESC`, [TENANT])).rows
}

let overlay = null
if (asOf) {
  const audit = (await pg.query(
    `SELECT table_name, record_id, action, old_data, changed_at FROM rate_audit_log
      WHERE changed_at > $1 AND (tenant_id = $2 OR tenant_id IS NULL)`, [asOf, TENANT])).rows
    .map((r) => ({ ...r, changed_at: new Date(r.changed_at).toISOString() }))
  const fx = (await pg.query(
    `SELECT DISTINCT ON (base_currency, target_currency) base_currency, target_currency, rate::float8 AS rate, captured_at
       FROM exchange_rate_snapshots WHERE captured_at <= $1 ORDER BY base_currency, target_currency, captured_at DESC`, [asOf])).rows
  overlay = { audit, fx }
  console.error(`as of ${asOf}: ${audit.length} later rate changes undone; EUR→EGP ${fx.find((r) => r.base_currency === 'EUR' && r.target_currency === 'EGP')?.rate} (snapshot ${fx.find((r) => r.base_currency === 'EUR' && r.target_currency === 'EGP')?.captured_at?.toISOString?.()})`)
}
await pg.query('ROLLBACK')
await pg.end()

// ---------- 2. Autoura's engine, in a child process ----------
const tmp = mkdtempSync(join(tmpdir(), 't2e-prices-'))
const outPath = join(tmp, 'runs.jsonl')
const runnerInput = JSON.stringify({ outPath, tenantId: TENANT, templateIds: templates.map((t) => t.id), languages: LANGS, pax: PAX, ...(overlay ? { asOf: overlay } : {}) })
const tsx = join(AUTOURA, 'node_modules/.bin/tsx')
const lines = await new Promise((resolve, reject) => {
  const child = spawn(tsx, ['--env-file=.env.local', '--tsconfig', 'tsconfig.json', join(HERE, 'engine-runner.mts')], { cwd: AUTOURA, stdio: ['pipe', 'pipe', 'pipe'] })
  let out = '', err = ''
  child.stdout.on('data', (d) => {
    out += d
    process.stderr.write(`\r  priced ${(out.match(/\./g) ?? []).length}/${templates.length}`)
  })
  child.stderr.on('data', (d) => { err += d })
  child.on('close', (code) => {
    process.stderr.write('\n')
    if (code !== 0) return reject(new Error(`engine runner exited ${code}\n${err.slice(-3000)}`))
    let text = ''
    try { text = readFileSync(outPath, 'utf8') } catch {}
    rmSync(tmp, { recursive: true, force: true })
    resolve(text.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)))
  })
  child.stdin.end(runnerInput)
})
const byId = new Map(lines.map((l) => [l.templateId, l]))

// ---------- 3. The public-rate rule, for 1..8 ----------
const LANG_WORD = { en: 'English', es: 'Spanish', ja: 'Japanese' }
const usable = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0

function holeTouches1to8(h, bands) {
  if (h.kind !== 'transport' || !h.vehicleType) return true
  const band = bands.find((b) => b.key.toLowerCase() === String(h.vehicleType).toLowerCase())
  return !band || band.min_pax <= PAX[PAX.length - 1]
}
const bandText = (vt, bands) => {
  const b = bands.find((x) => x.key.toLowerCase() === String(vt).toLowerCase())
  return b ? ` (${b.min_pax}–${b.max_pax} travellers)` : ''
}
const holeWords = (h, bands) => `${h.message}${h.kind === 'transport' && h.vehicleType && !h.message.includes('travellers') ? bandText(h.vehicleType, bands) : ''}`

function priceLanguage(run, lang) {
  const { eu, other } = run.byLanguage[lang]
  const bands = run.vehicleBands ?? []
  const cands = run.tiers.map((tier) => {
    const a = eu[tier], b = other[tier]
    const holes = [...(a?.holes ?? []), ...(b?.holes ?? [])]
    const blocking = holes.filter((h) => holeTouches1to8(h, bands))
    const ok = a?.success && b?.success && blocking.length === 0
    const prices = {}
    let missingCounts = 0
    for (const n of PAX) {
      const x = a?.perPax?.[n]?.pricePerPerson, y = b?.perPax?.[n]?.pricePerPerson
      if (ok && usable(x) && usable(y)) prices[n] = Math.max(x, y)
      else missingCounts++
    }
    return { tier, ok: ok && missingCounts === 0, prices, holes, blocking, autouraComplete: !!(a?.complete && b?.complete), services: (b ?? a)?.services ?? [] }
  })
  const complete = cands.filter((c) => c.ok)
  if (complete.length) {
    const best = complete.reduce((p, c) => (c.prices[PAX[0]] < p.prices[PAX[0]] ? c : p))
    return { prices: best.prices, tier: best.tier, best, missing: [], notes: [...new Set(best.holes.filter((h) => !holeTouches1to8(h, bands)).map((h) => holeWords(h, bands)))] }
  }
  // None complete: report the tier missing the fewest things (as Autoura's tour card does).
  const best = cands.reduce((p, c) => (new Set(c.blocking.map((h) => h.message)).size < new Set(p.blocking.map((h) => h.message)).size ? c : p))
  return { prices: null, tier: best.tier, best, missing: [...new Set(best.blocking.map((h) => holeWords(h, bands)))], notes: [] }
}

const result = []
for (const t of templates) {
  const run = byId.get(t.id)
  const row = { code: t.code, templateId: t.id, name: t.name, type: t.type, prices: {}, missing: [] }
  if (!run || run.error) {
    for (const l of Object.keys(LANGS)) row.prices[l] = null
    row.missing.push(`The engine could not price this template: ${run?.error ?? 'no answer'}`)
    result.push(row)
    continue
  }
  const per = Object.fromEntries(Object.keys(LANGS).map((l) => [l, priceLanguage(run, l)]))
  for (const l of Object.keys(LANGS)) row.prices[l] = per[l].prices
  // A hole every language shares is listed once, plainly; one only some languages have is prefixed.
  const all = new Map()
  for (const l of Object.keys(LANGS)) for (const m of per[l].missing) { if (!all.has(m)) all.set(m, new Set()); all.get(m).add(l) }
  for (const [m, ls] of all) row.missing.push(ls.size === Object.keys(LANGS).length ? m : `[${[...ls].map((l) => `${LANG_WORD[l]} guide`).join(', ')}] ${m}`)
  row.tier = Object.fromEntries(Object.keys(LANGS).map((l) => [l, per[l].tier]))
  row.autouraPublishComplete = Object.fromEntries(Object.keys(LANGS).map((l) => [l, per[l].best.autouraComplete]))
  const notes = [...new Set(Object.values(per).flatMap((p) => p.notes))]
  if (notes.length) row.notes = notes.map((n) => `Does not affect 1–8 travellers, but Autoura's Publish panel needs it: ${n}`)
  // Website rule: flights are never in the price. Autoura leaves them out itself when the company's public price
  // is land-only (Settings → Pricing → Flights in the public price: Not included; migration 482) — the flight
  // stays in the programme, its airport assistance stays in the price. A fare still IN the price means the
  // setting is off: say so, never subtract it here.
  const flights = [...new Set(Object.values(per).flatMap((p) => p.best.services.filter((s) => s.type === 'flight' && !s.excluded && s.line > 0).map((s) => `${s.name} (cost €${s.line.toFixed(2)}${s.perPax ? ' per person' : ''})`)))]
  if (flights.length) (row.notes ??= []).push(`The engine's figure INCLUDES a flight, which the website never sells in the price: ${flights.join('; ')}. In Autoura, set Settings → Pricing → Flights in the public price to Not included.`)
  if (flights.length) { for (const l of Object.keys(LANGS)) row.prices[l] = null; row.missing.push('A flight fare is in the price (see notes); not synced until the public price is land-only.') }
  // What the 2-traveller price is made of (other-passport basis, chosen/closest tier), per language.
  row.lines = Object.fromEntries(Object.keys(LANGS).map((l) => [l, per[l].best.services.map((s) => ({ day: s.day, type: s.type, name: s.name, qty: s.qty, costEur: Math.round(s.line * 10000) / 10000, perPerson: s.perPax, ...(s.excluded ? { excluded: true } : {}), ...(s.unpriced ? { unpriced: true, issue: s.issue } : {}) }))]))
  result.push(row)
}

writeFileSync(outFile, JSON.stringify(result, null, 1))
const seasonOut = {
  operatorSeasonPremium: seasons.length ? seasons : 'none — pricing_seasons and pricing_season_dates are empty for T2E (no peak uplift is applied)',
  seasonDates,
  supplierRateSeasonColumns: supplierSeasons,
}
writeFileSync(outFile.replace(/\.json$/, '') + '.seasons.json', JSON.stringify(seasonOut, null, 1))

// ---------- 4. Summary ----------
const count = (l) => result.filter((r) => r.prices[l]).length
console.log(`${result.length} templates${asOf ? ` (as of ${asOf})` : ''} → ${outFile}`)
for (const l of Object.keys(LANGS)) console.log(`  ${l}: ${count(l)} fully priced for 1–8`)
for (const r of result) {
  const p = (l) => (r.prices[l] ? `${r.prices[l][2].toFixed(2)}` : '—')
  console.log(`  ${r.code.padEnd(15)} 2 pax  en ${p('en').padStart(7)}  es ${p('es').padStart(7)}  ja ${p('ja').padStart(7)}${r.missing.length ? `   (${r.missing.length} missing)` : ''}`)
}
