/**
 * Runs Autoura's own pricing engine (lib/auto-pricing-service.ts → calculateMultiTierPricing, the
 * same call lib/publish/public-rate.ts runEngine makes) for T2E templates. READ-ONLY.
 * Spawned by compute-template-prices.mjs with Autoura's tsx + tsconfig (cwd = autoura-saas);
 * not meant to be run on its own.
 *
 * Read-only guard: the engine reads through Supabase's REST API (service role). Before the engine
 * is loaded, global fetch is wrapped so any request to the Supabase host that is not GET/HEAD
 * (insert/update/upsert/delete/rpc) throws instead of being sent.
 *
 * Optional "as of" overlay (calibration only): the caller passes rate_audit_log entries newer than
 * a moment and the EUR/EGP snapshot of that moment; the wrapper rewrites the GET responses so the
 * engine sees rate rows (and the exchange rate) as they stood then. Nothing is written anywhere.
 *
 * stdin:  JSON { tenantId, templateIds, languages: {en:'English',…}, pax: number[], asOf?: { audit: [...], fx: [...] } }
 * output: one JSON line per template, appended to outPath (stdout gets one dot per template).
 */
import { createRequire } from 'node:module'
import { appendFileSync } from 'node:fs'

let raw = ''
for await (const chunk of process.stdin) raw += chunk
const { tenantId, templateIds, languages, pax, asOf, outPath } = JSON.parse(raw)

// ---------- the as-of overlay (built from what the caller read, read-only, from Postgres) ----------
type Audit = { table_name: string; record_id: string; action: string; old_data: any; changed_at: string }
const revert = new Map<string, Map<string, any>>()      // table → id → row as it stood (UPDATE/DELETE after asOf)
const bornLater = new Map<string, Set<string>>()        // table → ids INSERTed after asOf
const goneLater = new Map<string, any[]>()              // table → rows DELETEd after asOf
if (asOf) {
  const first = new Map<string, Audit>()                // earliest change after asOf, per record
  for (const a of asOf.audit as Audit[]) {
    const k = `${a.table_name}|${a.record_id}`
    const f = first.get(k)
    if (!f || a.changed_at < f.changed_at) first.set(k, a)
  }
  for (const a of first.values()) {
    const t = a.table_name
    if (a.action === 'INSERT') { if (!bornLater.has(t)) bornLater.set(t, new Set()); bornLater.get(t)!.add(a.record_id) }
    else {
      if (!revert.has(t)) revert.set(t, new Map()); revert.get(t)!.set(a.record_id, a.old_data)
      if (a.action === 'DELETE') { if (!goneLater.has(t)) goneLater.set(t, []); goneLater.get(t)!.push(a.old_data) }
    }
  }
}
const fxThen = new Map<string, number>((asOf?.fx ?? []).map((r: any) => [`${r.base_currency}>${r.target_currency}`, Number(r.rate)]))

/** Does an old row satisfy the request's simple filters (col=eq.x, col=is.null, or=(tenant_id.eq.x))? */
function matches(row: any, params: URLSearchParams): boolean {
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset'].includes(k)) continue
    if (k === 'or') {
      const parts = v.replace(/^\(|\)$/g, '').split(',')
      if (!parts.some((p) => { const [c, op, ...rest] = p.split('.'); const val = rest.join('.'); return op === 'eq' ? String(row[c]) === val : op === 'is' ? row[c] === null : false })) return false
      continue
    }
    const [op, ...rest] = v.split('.'); const val = rest.join('.')
    if (op === 'eq' && String(row[k]) !== val) return false
    if (op === 'is' && val === 'null' && row[k] !== null) return false
    if (op === 'in') { const set = val.replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, '')); if (!set.includes(String(row[k]))) return false }
    if (op === 'ilike' && !new RegExp(`^${val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*')}$`, 'i').test(String(row[k] ?? ''))) return false
  }
  return true
}

function overlay(table: string, url: URL, body: any): any {
  const one = !Array.isArray(body)
  let rows: any[] = one ? (body ? [body] : []) : body
  const rv = revert.get(table), born = bornLater.get(table)
  rows = rows.map((r) => {
    if (!r || typeof r !== 'object' || !r.id) return r
    if (born?.has(r.id)) {
      // Did not exist then. Neutralised rather than dropped so paged reads keep their page size.
      const n = { ...r }
      for (const c of ['city', 'origin_city', 'destination_city', 'guide_language', 'attraction_name', 'name', 'route_name']) if (c in n) n[c] = '__not_yet_created__'
      if ('is_active' in n) n.is_active = false
      return n
    }
    const old = rv?.get(r.id)
    if (!old) return r
    const n = { ...r }
    for (const c of Object.keys(n)) if (c in old && (typeof old[c] !== 'object' || old[c] === null || Array.isArray(old[c]))) n[c] = old[c]
    return n
  })
  const offset = Number(url.searchParams.get('offset') ?? 0)
  if (!one && offset === 0) {
    for (const old of goneLater.get(table) ?? []) {
      if (!matches(old, url.searchParams)) continue
      if (rows.some((r) => r?.id === old.id)) continue
      const sel = url.searchParams.get('select')
      rows.push(sel && sel !== '*' && !sel.includes('*') ? Object.fromEntries(sel.split(',').map((c) => [c.trim(), old[c.trim()] ?? null])) : { ...old })
    }
  }
  if (table === 'exchange_rates' && fxThen.size) {
    rows = rows.map((r) => {
      const v = fxThen.get(`${r.base_currency}>${r.target_currency}`)
      return v === undefined || !('rate' in r) ? r : { ...r, rate: v }
    })
  }
  return one ? rows[0] ?? null : rows
}

// ---------- the read-only guard (and the overlay hook) ----------
const SUPA = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host
const realFetch = globalThis.fetch
globalThis.fetch = (async (input: any, init?: any) => {
  const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url
  const method = String(init?.method ?? (typeof input === 'object' && input?.method) ?? 'GET').toUpperCase()
  const url = href ? new URL(href) : null
  if (url && url.host === SUPA && method !== 'GET' && method !== 'HEAD') {
    throw new Error(`READ-ONLY GUARD: blocked ${method} ${url.pathname}`)
  }
  const res0 = await realFetch(input, init)
  let res = res0
  if (lunchCity && url && url.host === SUPA && method === 'GET' && res0.ok && url.pathname === '/rest/v1/meal_rates') {
    const body = await res0.json()
    const city = LUNCH_NEAR[lunchCity] ?? lunchCity
    const pick = (await lunchRows()).find((r) => String(r.city).toLowerCase() === city && r.restaurant_name === LUNCH_PICK[city])
    if (!pick) throw new Error(`no standard lunch for ${lunchCity}`)
    const tier = url.searchParams.get('tier')?.replace(/^eq\./, '') ?? 'budget'
    const rows = Array.isArray(body) ? body.filter((r: any) => !isLunch(r)).concat([{ ...pick, tier, is_preferred: true }]) : body
    lunchLog[lunchCity] = `${pick.restaurant_name} ${pick.base_rate_eur} ${pick.rate_currency}`
    res = new Response(JSON.stringify(rows), { status: res0.status, statusText: res0.statusText, headers: res0.headers })
  }
  if (!asOf || !url || url.host !== SUPA || method !== 'GET' || !res.ok) return res
  const m = url.pathname.match(/^\/rest\/v1\/([^/]+)$/)
  if (!m) return res
  const table = m[1]
  if (!revert.has(table) && !bornLater.has(table) && !(table === 'exchange_rates' && fxThen.size)) return res
  const text = await res.text()
  let body: any
  try { body = JSON.parse(text) } catch { return new Response(text, { status: res.status, headers: res.headers }) }
  return new Response(JSON.stringify(overlay(table, url, body)), { status: res.status, statusText: res.statusText, headers: res.headers })
}) as typeof fetch


// ---------- day-tour lunch = the city's STANDARD restaurant (owner, 6 Dec 2026: "Use standard restaurants";
// Cairo = El Dar Darak). Read-only: rewrites the engine's GET of meal_rates so its lunch rows are the one
// standard row for the tour's lunch city, whatever tier it asks for. Cities without one use the nearest.
const LUNCH_PICK: Record<string, string> = { cairo: 'El Dar Darak', luxor: 'Sofra Restaurant', aswan: 'Duka', alexandria: 'Fish Market Restaurant', giza: 'Saqqara Restaurant' }
const LUNCH_NEAR: Record<string, string> = { 'abu simbel': 'aswan', edfu: 'aswan', 'kom ombo': 'aswan', elkab: 'aswan', abydos: 'luxor', dendera: 'luxor', minya: 'cairo', fayoum: 'cairo' }
let lunchCity: string | null = null
const lunchLog: Record<string, string> = {}
const isLunch = (r: any) => r && (r.meal_type === 'lunch' || (Array.isArray(r.other_meal_types) && r.other_meal_types.includes('lunch')))
let standardLunch: any[] | null = null
async function lunchRows(): Promise<any[]> {
  if (standardLunch) return standardLunch
  const u = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/meal_rates?select=*&tenant_id=eq.${tenantId}&tier=eq.standard&is_active=eq.true`
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY!
  standardLunch = (await (await realFetch(u, { headers: { apikey: k, Authorization: `Bearer ${k}` } })).json()).filter(isLunch)
  return standardLunch!
}

const req = createRequire(`${process.cwd()}/package.json`)
const { createClient } = req('@supabase/supabase-js')
const { calculateMultiTierPricing } = await import('@/lib/auto-pricing-service')
const { tierLadderForTenant, vehicleBandsForTenant } = await import('@/lib/vocabulary-server')
const { houseMarkup } = await import('@/lib/pricing/house-markup')

// Keep stdout to one JSON line per template: the engine's own logging goes to stderr.
// Results go to a file (outPath): a large stdout pipe write can be cut off by process.exit on macOS.
const out = (s: string) => { appendFileSync(outPath, s + '\n'); process.stdout.write('.') }
console.log = (...a: unknown[]) => process.stderr.write(a.map(String).join(' ') + '\n')
console.info = console.log
console.warn = console.log

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
// The general markup, and the types of service with their own (Autoura: Settings › Pricing defaults).
const { marginPercent, markupByType } = await houseMarkup(db, tenantId)
const tiers: string[] = await tierLadderForTenant(db as never, tenantId)
const vehicleBands = await vehicleBandsForTenant(db as never, tenantId)

const slim = (r: any) => r && ({
  success: r.success,
  complete: r.complete,
  pricePerPerson: r.pricePerPerson,
  seasonName: r.seasonName,
  seasonUplift: r.seasonUplift,
  perPax: Object.fromEntries((r.paxPricingTable ?? []).filter((p: any) => pax.includes(p.numPax))
    .map((p: any) => [p.numPax, { pricePerPerson: p.withoutLeader.pricePerPerson, totalCost: p.withoutLeader.totalCost, sellingPrice: p.withoutLeader.sellingPrice }])),
  holes: r.holes ?? [],
  warnings: r.warnings ?? [],
  services: (r.services ?? []).map((s: any) => ({ day: s.dayNumber, type: s.serviceType, name: s.serviceName, qty: s.quantity, unit: s.unitCost, line: s.lineTotal, perPax: s.isPerPax, unpriced: !!s.unpriced, issue: s.issue })),
})

for (const templateId of templateIds) {
  const byLanguage: Record<string, any> = {}
  {
    const { data } = await db.from('tour_templates').select('itinerary').eq('id', templateId).single()
    const d = (data?.itinerary ?? []).find((x: any) => x?.meals?.lunch === 'external')
    lunchCity = d ? String(d.city ?? '').trim().toLowerCase() : null
  }
  try {
    for (const [code, language] of Object.entries(languages) as [string, string][]) {
      // As public-rate runEngine: house markup (general and by type), guide by language name, HEADLINE_PAX = 2 (the engine
      // prices the whole 1..40 sheet in the same run), no travel date (= lowest season), both bases.
      const options = { marginPercent, markupByType, language }
      const [eu, other] = await Promise.all([true, false].map((isEu) => calculateMultiTierPricing(templateId, tenantId, tiers as never, 2, isEu, options)))
      byLanguage[code] = {
        eu: Object.fromEntries(tiers.map((t) => [t, slim(eu.get(t as never))])),
        other: Object.fromEntries(tiers.map((t) => [t, slim(other.get(t as never))])),
      }
    }
    out(JSON.stringify({ templateId, marginPercent, markupByType, tiers, vehicleBands, byLanguage, lunch: lunchCity ? `${lunchCity}: ${lunchLog[lunchCity] ?? '?'}` : null }))
  } catch (e: any) {
    out(JSON.stringify({ templateId, marginPercent, tiers, vehicleBands, error: String(e?.message ?? e) }))
  }
}
process.exit(0)
