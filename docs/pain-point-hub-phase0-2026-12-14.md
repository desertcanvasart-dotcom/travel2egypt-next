# Pain-point hub — Phase 0 findings (read-only), 14 Dec 2026

Status: **investigation only.** Nothing was written to code, Sanity or Supabase. This file is the only output and is not committed.
Inputs: `~/Desktop/Pain-point hub structure.md` (the plan; "the plan §x" below) and the coder prompt.
Production Sanity (`ufallvd2` / `production`) was read with the token, `perspective: raw`, so drafts and dot-id docs are visible.

No editorial copy is proposed here. Where a passage is quoted, it is the live text, quoted so the founder can lock replacements.

---

## 0. What binds this work (from the required reading)

| # | File | Exists | What binds us |
|---|---|---|---|
| 1 | `docs/content-canon.md` | yes | Prevails. Reality-first, no softening (I.1, II.4); no invention (II.6); facts rendered from a manifest with a "Checked <Month Year>" stamp (II.7); numeric gate across ES/JA (III.2); headings are a reused, founder-approved set (III.5); Gate A (Phase 1 read-only → locked .md → staging script with verbatim pre-flight → hold → publish → verify); Gate B (live verification, 3 locales × 2 viewports, **every field** incl. `summary`, `seo.metaDescription`, `heroImage.alt`); Gate D (slug change ships its 301 in the same change; zero cycles); Gate E (concierge prompt locked); VI.3 (all three locales ship together); VII.3 (rollback file + script + PR for every content operation). |
| 2 | `docs/DEVELOPMENT-HANDOVER.md` | yes (dated 2026-07-03; partly stale) | Field-level i18n via internationalized arrays; GROQ `coalesce(... en)` fallback; token required for reads; redirect source of truth is `migration/redirect-map.csv` → `redirect-map.generated.ts`; tests are `tsx` files run by `npm run test:*`; Sanity writes are deliberate owner-run steps. |
| 3 | `docs/environments-and-datasets.md` | yes | Local dev reads `migration-staging`; prod reads `production`; `npx tsx` without env falls back to `production` **without a token**; don't `source .env`; don't `cd` inside Bash calls (zsh chpwd hook). |
| 4 | `docs/specs/team-operating-principles.md` | yes | **Already promises a response time**: "briefs received before 1 p.m. Cairo time are answered the same day by 8 p.m." (see §7, conflict C1). Also a "When something goes wrong on a trip" protocol (acknowledge → explain → concrete remedy → follow through → follow up) — useful as the operating reality behind pain-point page 1, but it is a team doc, not locked site copy. |
| 5 | `docs/established-superlatives.md` | yes, **but empty** (header row only: `claim \| ES \| JA \| source \| approved`) | Canon II.3 Tier 1 has no approved entries, so content-lint will FLAG every watch-word superlative ("only", "first", "most …") for founder approval. |
| 6 | `docs/copy-fixes-draft-2026-11-10.md` | yes | The pattern for a locked copy file: `Status: LOCKED — approved by the owner <date>`, per item: page + Sanity id + field, "What's wrong", "The fix", then the new text per locale (Now / New). |
| 7 | `scripts/copy-fixes-2026-11-10-apply.mjs` | yes | The pattern for the staging script: refuses unless the copy file says LOCKED; byte-matches every string against it; patches **both** published and `drafts.` ids; writes rollback before patching; `--apply` flag, dry-run by default; `commit({ autoGenerateArrayKeys: false })`. Note it saves rollback to `$TMPDIR`; the repo convention since then is `migration/rollback/*.before.<ts>.json` (many such files exist untracked in the working tree). |

Nothing on the required list is missing. One related path differs from the brief: the concierge prompt is at `docs/specs/travel-to-egypt-agent-system-prompt-v4.2.md`, not the repo root. It was not opened beyond confirming its location.

---

## 1. Travel tips today

### Schema — `src/sanity/schemas/travelTip.ts`
- **`travelTipCategory`**: `name` (i18n string, required), `slug` (localized slug field), `description` (i18n text), `orderRank` (number, default 100). No page of its own; it is an anchor (`/travel-tips#category-<slug>`).
- **`travelTip`**: `title` (i18n, required), `slug` (localized), `category` (ref → `travelTipCategory`), `summary` (i18n text, **required**; it is the standfirst on the page and the card line on the index), `body` (`localizedPortableTextField` + `definitionList`), `relatedTips` (refs; queried but **not rendered** by the detail page), `heroImage` (`localizedImage`), `featured` (bool; queried by `featuredTravelTipsQuery`, not used by the current index), `seo`.
- **Block set allowed in a tip body** (`_helpers.ts` `localizedPortableTextField` + `extraBlocks`): `block` (with internal/external link annotations), `image`, `pullQuote`, `sideImage`, `definitionList`. **`operatorNote` and `conciergeNote` are not declared on travelTip bodies** (see §3).

### Live data (production, 14 Dec)
- 31 published tips, 15 tip drafts.
- 7 categories:

| `_id` | EN / ES / JA | orderRank | slugs en/es/ja |
|---|---|---|---|
| travelTipCategory-getting-around | Getting around / Cómo desplazarse / 移動と交通 | 10 | getting-around / como-desplazarse / getting-around |
| travelTipCategory-practical-essentials | Practical essentials / Lo práctico / 実用情報 | 20 | practical-essentials / lo-practico / practical-essentials |
| travelTipCategory-culture-and-money | Culture and custom / Cultura y costumbre / 文化と慣習 | 30 | culture-and-money / cultura-y-costumbre / culture-and-money |
| travelTipCategory-when-to-go | When to go / Cuándo viajar / いつ訪れるか | 40 | when-to-go / cuando-viajar / when-to-go |
| travelTipCategory-food | Food / Gastronomía / 食 | 50 | food / gastronomia / food |
| travelTipCategory-introducing-egypt | Introducing Egypt / **— / —** | 50 | introducing-egypt (EN only) |
| travelTipCategory-traveler-segments | For specific travelers / Para viajeros específicos / 旅行者別の覚書 | 60 | traveler-segments / viajeros-especificos / traveler-segments |

  `introducing-egypt` has no ES/JA name or slug and is not a department (it holds the cornerstone tip).

### `/travel-tips` — `src/app/(site)/[locale]/travel-tips/page.tsx`
Bespoke page (not `ArchiveTemplate`). Order: breadcrumb → type-led header (kicker / title / tagline from `travelTipsArchive`, falling back to `messages.travelTips.landingTitle/landingDeck`) with three stats (answer count, department count, archive `_updatedAt` month) → optional essay (`essayHeading` + `essay` via `Body`) → cornerstone "Start here" (one tip, dek falls back to the tip summary) → **departments** (in `travelTipsArchive.departments` order; each lists the tips whose `category` matches, cornerstone excluded; empty departments hidden) → "Every tip" contents index (orphan categories appended) → `ConciergeCTA` → `ArticleFootBand` → `FloatingConcierge`. Metadata via `buildStaticMetadata` from `messages`.

### `travelTipsArchive` (singleton `_id: travelTipsArchive`)
Fields: `kicker`, `mastTitle` (EN required), `tagline`, `essayHeading`, `essay` (PT + `ARCHIVE_ESSAY_EXTRA_BLOCKS` = definitionList + conciergeNote), `cornerstone { tip, dek }`, `departments[] { category (ref, required), intro }`, `seo`, migration field.
Live: kicker "Before you go · Edition №7" (ES/JA present), title "Travel Tips", essay 3 blocks in each locale, cornerstone `about-egypt`, six departments in the order Practical essentials → Getting around → Culture and custom → When to go → Food → For specific travelers.

**What the plan's §3.3 entry links need:** there is no field for a "question links" strip. Options for Phase 1 to choose from (founder decision, not mine): (a) a new `questionLinks[]` field on `travelTipsArchive` (question i18n + ref to `travelTip`), rendered above the departments; (b) reuse `essay` with internal links (no structure, harder to keep in step across locales). (a) keeps the six links as data and lets the link targets survive slug changes.

### `/travel-tips/[slug]` — `.../travel-tips/[slug]/page.tsx`
`travelTipBySlugQuery` matches the locale slug, or the EN slug when the locale slug is null. Wrong-language slug → `redirectForeignSlug` 308, else 404. `generateStaticParams` builds every locale for every tip with an EN slug. Page: breadcrumb (Home › Travel Tips › category anchor › title) → header (category kicker, H1 title, italic `summary`, reading time) → optional hero → sticky `ArticleSidebar` (TOC from H2s) + `Body` → "More in {category}" weave (4 siblings) → `ConciergeCTA` → foot band. JSON-LD: `Article` + `BreadcrumbList`. Metadata from `seo` → title/summary.

A new "What goes wrong" category therefore needs: the category doc (ES/JA names + slugs, founder-approved), a `departments[]` entry with intro ×3, and tips referencing it. Breadcrumb, anchor, sibling weave and the contents index then work with no code change.

---

## 2. The five articles to correct (live text, production)

### State of the five documents

| EN slug | Published id | Last published edit | ES slug | JA slug | Body blocks en/es/ja | **Pending draft?** |
|---|---|---|---|---|---|---|
| touts-in-egypt | `wp-page-60950` | 2026-07-01 | los-buscavidas-en-egipto-como-manejarlos-y-donde-se-concentran | ejiputo-no-kyakuhiki-touts-e-no-taisho-ho | 42 / 43 / 62 | no |
| solo-woman-traveler-in-egypt | `wp-page-60931` | 2026-06-12 | viajar-sola-a-egipto-el-panorama-real | josei-no-tame-no-ejiputo-ryoko-gaido | 46 / 47 / 158 | **yes — stale WP import** |
| tipping-in-egypt | `wp-page-60933` | 2026-07-01 | propinas-en-egipto-como-funciona-de-verdad-el-baksheesh | ejiputo-no-chippu-bunka-bakushishi-kanzen-gaido | 41 / 42 / 159 | no |
| health-and-safety | `wp-page-60908` | 2026-07-01 | salud-y-seguridad-en-egipto-la-realidad-practica-para-el-viajero | ejiputo-no-kenko-to-anzen | 64 / 59 / 104 | **yes — unfinished edit** |
| cultural-etiquette-in-egypt | `wp-page-73387` | 2026-09-26 | etiqueta-cultural-en-egipto-como-desenvolverse-en-la-vida-diaria | ejiputo-no-bunka-mana | 74 / 77 / 109 | no |

Facts that shape Phase 1 for all five:
- **Block `_key`s are per locale, not shared.** The same paragraph has a different key in EN, ES and JA (e.g. touts EN `000000000003` = ES `000000000001` = JA `000000000001`). A staging script must address each locale's block by its own key; it cannot patch "block X in all locales".
- **JA is not a rendering of EN in three of five.** JA solo-woman (158 blocks), JA tipping (159 blocks) and, partly, JA etiquette are different articles (legacy Japanese pieces with their own structure, tables and figures). Canon III.1 says ES/JA rework the EN; these do not. A JA correction is therefore a rewrite of a passage that may not exist, or exists with different figures.
- **No `seo.metaDescription` on any of the five** (all `seo: null`). The description shown to Google is the `summary`. Gate B6 requires sweeping `summary` with every fix.
- **ES and JA bodies end with a hand-typed stamp** ("Última actualización: mayo de 2026" / "最終更新：2026年5月"); EN has none. After a correction these will be wrong unless updated or removed (founder's call; canon II.7 prefers rendered stamps).
- **Pending drafts.** Patching only the published id would leave a draft that, if anyone presses Publish, overwrites the correction:
  - `drafts.wp-page-60931` (solo woman, edited 2026-10-31) is a **stale WordPress import**: title "Solo Woman Traveler In Egypt", summary begins "Women Travelers in Egypt Updated Guide for Women Travelers in Egypt (2025)…", 22/22/39 blocks, **different ES/JA slugs** (`mujer-viajera-sola-en-egipto`, `ejiputo-o-tabi-suru-josei-hitori-tabi-gaido`). Publishing it would revert the article and break the ES/JA redirect rows that point at the current slugs. Recommendation for the founder: discard this draft (with a rollback file) before Phase 1 corrections.
  - `drafts.wp-page-60908` (health, edited 2026-09-26) carries a **new "Hospitals and What to Expect" section** (11 EN blocks) and inline `[VERIFY: …]` markers (consultation cost, recompression chambers, whether 112 routes). It is unfinished work. The founder must decide: finish and publish it with the corrections, or discard it. The malaria block is identical in draft and published.

### 2.1 `touts-in-egypt` (`wp-page-60950`)

**(a) "back down predictably from a confident refusal"** — appears in the lede, the close and the JA summary.

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `000000000003` (lede) | "Touts are one of those features of Egyptian tourism that produce more anxious blog posts than the underlying reality deserves. They exist. They concentrate at predictable places. They use predictable tactics. **They back down predictably from a confident refusal.** None of this makes them pleasant, and none of this makes them representative of the broader country. The traveller who learns to handle touts in the first hours of a trip mostly stops noticing them. …" |
| EN | `body.en` `000000000051` (close) | "Touts are a feature of Egyptian tourism, not the character of Egypt. They cluster in predictable places, use predictable tactics, **and back down predictably from a confident refusal.** …" |
| ES | `body.es` `000000000001` (lede) | "… Usan tácticas predecibles. **Y ceden de forma predecible ante una negativa firme.** Nada de esto los hace agradables, …" |
| ES | `body.es` `00000000005b` (close) | "Se agrupan en lugares predecibles, usan tácticas predecibles **y ceden de forma predecible ante una negativa firme.**" |
| JA | `summary.ja` | 「客引きの数」は不安なブログ記事が示すほど多くなく、**彼らの引き下がり方は驚くほど予測可能です** |
| JA | `body.ja` `000000000001` (lede) | 「…予測可能な手口を使います。**そして、自信のある拒絶に対しては、これも予測可能なかたちで引き下がります。**…」 |
| JA | `body.ja` `0000000000a0` (close) | 「…予測可能な手口を使い、**そして自信のある拒絶に対しては、予測可能なかたちで引き下がります。**」 |

Related blocks that carry the same promise in softer form (the founder may want them in scope): EN section "The Practical Refusal" (ES `00000000003f` h2 / `000000000041`: "…responde a las negativas breves, claras y sin disculpas…"; JA `000000000061`: 「…拒絶には反応します」). There is no "what to do when refusal does not work" passage in any locale, and no "what we do for guests" passage.

**(b) "None of these are scams in the criminal sense"**

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `00000000000b` | "Between those two ends sit most of the touts a traveller actually encounters: a young man at the Pyramids offering to take your photo; a shop owner inviting you in for tea who will then expect a purchase; a horse-and-carriage driver in Luxor quoting a price that includes "extras" mentioned only afterwards; a felucca captain at Aswan who promises a one-hour sail and finds reasons it should extend. **None of these are scams in the criminal sense. They are commercial transactions in which the foreign visitor and the local operator have different starting assumptions about what is being sold and at what price.**" |
| ES | `body.es` `00000000000b` | "… **Ninguno de estos es un engaño en el sentido delictivo. Son transacciones comerciales en las que el visitante extranjero y el operador local parten de supuestos distintos sobre qué se vende y a qué precio.**" |
| JA | `body.ja` `00000000000b` | 「… **これらは、犯罪的な意味での詐欺ではありません。**外国人来訪者と現地オペレーターとが、「何を、いくらで売っているのか」について、異なる初期前提を持っている商業的取引です。」 |

Same minimising frame elsewhere: EN `000000000047` ("A useful additional distinction. Most touts are not con artists. They are persistent vendors operating in an informal labour market… Treating every approach as fraud is not."), ES `00000000004f` ("La mayoría de los buscavidas no son estafadores… Tratar cada aproximación como un fraude no lo es."), JA `000000000072` (「ほとんどの客引きは、詐欺師ではありません。…」).

Adjacent (not in §3.4, flagged for the founder): the hero image alt is "A pile of octagonal stop-sign graphics each reading the word LYING." It fails the canon's claims test (Gate C8) and frames touts as liars, which the corrected text may no longer do.

### 2.2 `solo-woman-traveler-in-egypt` (`wp-page-60931`)

**"statistically rare for tourists in Egypt"**

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `00000000000b` | "For foreign solo female travellers, the lived experience is usually more moderate than the statistics imply. Most reported issues are verbal: catcalling, staring, persistent "where are you from?" offers from would-be guides and sellers at tourist sites, occasional propositions from taxi drivers or shop owners. **Serious incidents — physical assault, robbery, predatory situations — are statistically rare for tourists in Egypt and rarer still for solo women who follow basic practical precautions. The country sees tens of thousands of solo female visitors each year; the overwhelming majority describe their trips positively, sometimes with friction, almost never with regret.**" |
| ES | `body.es` `00000000000b` | "… **Los incidentes graves —agresión física, robo, situaciones de acecho— son estadísticamente raros para las turistas en Egipto y más raros aún para las mujeres que viajan solas y siguen unas precauciones prácticas básicas. El país recibe cada año a decenas de miles de viajeras solas; la inmensa mayoría describe sus viajes en términos positivos…**" |
| JA | — | **No equivalent passage.** The JA body is a different article (「女性のためのエジプト旅行ガイド」, 158 blocks, summary 「ひとり旅も、友人との旅も。自信を持ってエジプトを楽しむために」). It makes its own unsourced safety claims, e.g. `000000000079` 「都市間の移動には国内線が最も安全で快適です…ルクソール〜アスワン間はナイルクルーズが安全かつ優雅な選択肢です。」, quotes travellers in `00000000012f` (「思っていたより安全だった…」 — the plan forbids quoted strangers on hub pages), and sells in `000000000111`/`00000000014f` (「…空港送迎も含まれる」, 「あなたの旅を、私たちがお手伝いします。」). |

Note the second unsourced figure in the same block: "tens of thousands of solo female visitors each year" / "decenas de miles" (canon II.6). The "what to do and who to call" material that exists: EN `000000000041` / ES `000000000049` ("Persistent following… The non-emergency tourism police number in Cairo is 126."). The 126 number is not sourced or stamped.

The published doc has **no hero image** (`heroImage: null`); the stale draft has one.

### 2.3 `tipping-in-egypt` (`wp-page-60933`)

**Paying a guard to open a closed area**

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `000000000045` | "Public-restroom attendants in tourist areas expect 5 to 10 EGP. … A monument guard who points out a hieroglyphic detail or briefly explains a chamber's significance expects 25 to 50 EGP; **a guard who unlocks a closed area or offers access to something off the standard route is asking for a larger bakshish — 50 to 100 EGP at minimum, and the negotiation should happen before the access, not after.**" |
| EN | `body.en` `00000000004f` (close) | "Bakshish is the system Egypt uses to recognise the small human services that markets price at zero. … **A monument guard nudges open a chamber that is technically closed.** …" |
| ES | `body.es` `00000000004f` | "… **un guarda que abre una zona cerrada u ofrece acceso a algo fuera de la ruta habitual pide un baksheesh mayor —de 50 a 100 EGP como mínimo—, y la negociación debe producirse antes del acceso, no después.**" |
| ES | `body.es` `00000000005b` (close) | "… **Un guarda de monumento entreabre una cámara que, en teoría, está cerrada.**" |
| JA | `body.ja` `00000000008a` (table row) | 「遺跡の警備員・管理人 · **10〜20 EGP** · **特別な場所を見せてくれたり**、写真を撮ってくれた場合。「勝手にサービスを始めた人」には渡す義務なし」 |

The JA tipping article is a separate piece with **different figures** from EN (guards 10–20 EGP in JA against 25–50 / 50–100 EGP in EN). This is a live numeric-gate (canon III.2) defect independent of the hub. Other EN/JA figure drift is likely in the same table (159 blocks) and should be censused in Phase 1.

Adjacent: hero alt "Spread of US dollar banknotes…" (the article is about EGP); ES alt "billetes de dolar" lacks the accent.

### 2.4 `health-and-safety` (`wp-page-60908`)

**Malaria line** (identical in the published doc and the pending draft)

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `000000000031` | "Mosquito-borne illness is generally minimal in Egypt. **Malaria has been effectively eliminated from most of the country, with the Fayoum oasis area historically the only intermittent concern during summer months.** West Nile virus has been reported rarely in the Nile Valley and Delta. Standard mosquito-bite prevention — repellent containing DEET or picaridin, … — covers the practical risk." |
| ES | `body.es` `000000000035` | "… **La malaria se ha eliminado de forma efectiva de casi todo el país; la zona del oasis de El Fayum ha sido históricamente la única preocupación intermitente durante los meses de verano.** …" |
| JA | `body.ja` `00000000007c` | 「… **マラリアは国内のほとんどの地域から事実上撲滅されており、ファイユーム・オアシス地域が歴史的には夏季の断続的な懸念だった唯一の地域です。** …」 |

No health authority is named and there is no date. The replacement needs a named authority and a "Checked <Month Year>" stamp (plan §3.4, canon II.7); the source text itself has to come from the founder or from sourced research, not from me. The pending draft (see above) also changes blocks near this one (`000000000045` diving chambers, consultation cost) and carries `[VERIFY]` markers.

### 2.5 `cultural-etiquette-in-egypt` (`wp-page-73387`)

**Hospitality-pressure wording**

| Locale | Field / `_key` | Live text |
|---|---|---|
| EN | `body.en` `00000000002b` | "**Accept what is offered, at least to taste.** Egyptian hosts will press food and tea on guests with substantial enthusiasm. The first offer is genuinely offered; **refusing it is acceptable but should be followed by acceptance of a later offer.** The polite-refusal-then-accept pattern is widely understood — "no, no, I couldn't" said twice followed by acceptance on the third offer is the standard rhythm. **Refusing food entirely can be read as insulting**; tasting a small amount of everything served is the standard polite response." |
| EN | `body.en` `00000000000d` | "The other side of generosity is the expectation that visitors will reciprocate small social gestures. Returning a greeting, **accepting a glass of tea when offered**, … these matter less because of explicit rules and more because they read as the standard signals of someone who has paid attention. …" |
| EN | `body.en` `000000000033` | "Tea or coffee after the meal. Almost always offered. **Accepting at least one cup is standard hospitality.**" |
| ES | `body.es` `00000000002f` | "**Conviene aceptar lo que se ofrece, al menos para probarlo.** … **rechazarlo es aceptable, pero debería seguirse de la aceptación de un ofrecimiento posterior.** … **Rechazar la comida por completo puede leerse como un insulto**; …" |
| ES | `body.es` `00000000000d` | "… Devolver un saludo, **aceptar un vaso de té cuando se ofrece**, …" |
| ES | `body.es` `000000000037` | "Té o café después de la comida. Casi siempre se ofrece. **Aceptar al menos una taza es hospitalidad estándar.**" |
| JA | `body.ja` `00000000004f` | 「エジプトのホストは、相当の熱意で食べ物とお茶を勧めてきます。最初のオファーは本気で勧められたものです——**断っても問題ありませんが、その後のオファーは受けるべきです。**…**食事を完全に断ることは、無礼として読まれることがあります**——…」 |
| JA | `body.ja` `000000000011` | 「…挨拶を返す。**お茶を勧められたら受ける。**…」 |
| JA | `body.ja` `000000000063` | 「ほぼ必ず勧められます。**少なくとも一杯を受けるのが、標準的なもてなしです。**」 |
| JA | `body.ja` `0000000000e0` (JA-only) | 「…「お茶を出されたら少なくとも一口は飲む」…「無理にすべて受け入れず、丁寧に三回断ってから受ける」…」 |

The JA-only block `0000000000e0` repeats the pressure in a Japan-specific framing. Not in scope but related: business meetings `000000000069` ("accepting is part of the standard interaction"), and Iftar `00000000006b` ("worth accepting if offered"). The touts article's "a shop owner inviting you in for tea who will then expect a purchase" (§2.1) sits awkwardly next to "accept a glass of tea when offered"; Phase 1 should note the overlap.

---

## 3. Custom blocks: can an existing block render "What we do about it" from a manifest?

**How blocks work today.** `Body.tsx` → `getBodyComponents(locale)` maps PT `types` to React: `conciergeNote` (gold-ruled aside, localized eyebrow), `definitionList` (term/description/note rows; values are i18n arrays read with `readLocalized`), `image`, `pullQuote`, `sideImage`, `gallery`, `operatorNote` (tone eyebrow: Honest take / Caution / Insider tip / Context, localized ×3; body is PT; optional `attribution`). Every renderer reads **content stored in the block itself**. None looks anything up.

**Schema gap.** `operatorNote` and `conciergeNote` are declared only in `portableText.ts` (`portableTextBlocks`, used by wiki/editorial/tour bodies) and the archive-essay extras. **The travelTip body (`localizedPortableTextField`) does not declare them**, so Studio cannot insert or edit them in a tip. `Body.tsx` would still render one if a script wrote it, but it would be schema-invalid in Studio.

**Can an existing block render manifest text?** No. `operatorNote` would hold a retyped copy of the commitment in each tip and each locale, which is exactly what canon II.7 and plan §4 forbid ("rendered, not retyped").

**What would work (for Phase 1 to design and the founder to approve):** a small new block type, e.g. `commitments` with only `keys: string[]` (enum of manifest keys), declared via `extraBlocks` on `travelTip.body` (and on `travelTipsArchive.essay` for the hub landing), rendered in `Body.tsx` by looking up `src/data/commitments.ts` for the page locale, hiding any entry whose `status` is `needs_confirmation`, and printing the entry's "Checked" stamp. Precedent for "data rendered in place of a marker": `src/data/monastery-hours` (token `{{saint-catherine-monastery-hours}}` in a Worth-knowing line, replaced at render, locked wording guarded by `test:monastery-hours`) and `src/components/prices/PriceManifest.tsx` (render-time swap, nothing written to Sanity). A token-in-text approach like monastery-hours is lighter but is invisible in Studio; a typed block is clearer for editors. Either way the heading "What we do about it" itself is a new reused heading (canon III.5) needing founder approval ×3.

---

## 4. Tour pages

### "Included and extra"
- `src/components/product/ProductSections.tsx` → `IncludedAndExtra({ locale, included: string[], excluded: ExclusionRow[], seeLink? })`. Renders `<section class="pdp-factsblock pdp-incl-extra">` with H2 `productPanel.includedExtra`, H3 `included` (ul.yes) and `notIncluded` (ul.no); a Not-included row can carry a "see Day N" / "see Make it yours" link. Returns null when both lists are empty.
- Called from `DayTourFormat.tsx:179` (day tours: after "Your day", before "Is this day for you?" / `ForYou`, then `beforeMakeItYours` slot, then `MakeItYours`) and `ItineraryFormat.tsx:253` (packages, with the day links).
- `ForYou` "Worth knowing" lines already support a data token (`MONASTERY_HOURS_TOKEN`) — the existing pattern for data inside product sections.
- `DayTourFormat` exposes a `beforeMakeItYours` ReactNode slot — a natural place for a "What we commit to on every tour" block without touching the Included section itself.

### The review gate
- `inclusions` / `exclusions` on `tour` are arrays of `productFact` (`src/sanity/schemas/productFacts.ts`): `lang`, `text`, `source` (exact sentence it was extracted from), `seeSection`, `linkRef`, `needsReview` (default **true**).
- Queries (`src/sanity/lib/queries.ts:350-352`) take only `[lang == locale && needsReview == false]`. An unreviewed item is invisible. The whole day-tour/itinerary layout is gated the same way (`dayTourIntro`, `dayTimeline`, `itineraryIntro`, `itineraryDays`, `routeLegs`: the new layout shows only when **every** item for that locale is approved).
- Consequence for the plan: a commitments block rendered from code is **not** behind this per-tour gate. If the founder wants it only on products whose facts are approved, the block must check the same condition.

### FAQ
- `landingFaqItem` (`src/sanity/schemas/faq.ts`): `question` (i18n string, required) + `answer` (localized PT). Used by `tour.faq`, `tourLanding.faq` (and `tourCategory`).
- `src/components/tour-system/LandingFaq.tsx`: renders H2 `landingFaq.heading` and a `<dl>`; builds `FAQPage` JSON-LD from **exactly the items rendered** (`buildFAQSchema`), so visible text and markup cannot drift. Used by `SingleTourView`, `PackageView`, `SubcategoryView`, `PackageSubcategoryView`, `ThemeHubView`, the catch-all.
- `src/components/FaqPage.tsx` is the **/faq page** component (faqEntry docs, categories); its FAQPage JSON-LD is built in `src/app/(site)/[locale]/faq/page.tsx`. It is not the product-page FAQ path.
- **Already in code: `src/lib/standardFaq.ts`.** Three owner-locked standard FAQs (included / change order / cancellation; EN 14 Nov, ES/JA approved 14 Nov) appended by `withStandardFaq()` to every tour page and day-tour hub ("228 pages"), after page FAQs, skipping same-question duplicates; `NO_ENTRANCE_FEES` suppresses the "included" answer on two tours. **This is the existing, tested home for manifest-driven FAQs** (plan §5.2): code-defined, three locales, no per-product Sanity writes. Adding 6–8 Sanity `faq` items per product family would duplicate this mechanism and would have to be kept in step by hand.

---

## 5. Verified facts and where `commitments.ts` goes

- `src/data/` holds: `prices/index.ts` (ticket prices keyed by guideArticle id; `checked: 'July 2026'`; header comment states source, date, what the stamp covers and what it doesn't), `monastery-hours/index.ts` (`checked: { en: 'Checked November 2026', es: 'Comprobado en noviembre de 2026', ja: '2026年11月に確認' }`, `source` URL, locked sentence, CI test), `climate/index.ts`, `food-glossary.ts`, `city-distances.json`, `hieroglyph-phonetics.ts`.
- **Stamp convention is not uniform.** Prices: stored as an EN month string, chrome label "Checked / Verificado / 確認日" + a lookup map (`CHECKED_DATE` in `PriceManifest.tsx`, only `'July 2026'` mapped). Monastery: a full per-locale sentence stored in the data. For commitments the monastery shape (per-locale stamp in the data, plus `source`) fits better, but ES "Verificado" vs "Comprobado" should be settled once (canon III.5 reused set).
- **Proposed location: `src/data/commitments/index.ts`** (directory + `index.ts`, matching `prices/` and `monastery-hours/`), with a header comment in the same style (source = founder decision + date; what `checked` covers), and a `src/lib/__tests__/commitments.test.ts` that (a) byte-matches every rendered string against the locked copy file, (b) asserts no `needs_confirmation` entry is reachable from a render helper, (c) runs the numeric gate EN↔ES/JA, wired into `ci.yml` like `test:monastery-hours`.

---

## 6. What new routes and strings will touch

**Redirects.** `migration/redirect-map.csv` (6,206 rows) already has, for each of the five articles: the WP root path → `/travel-tips/<slug>` (en/es/ja), `/es|ja/travel-tips/<en-slug>` → localized slug, and several legacy blog/hospital paths into health-and-safety and etiquette. Consequences:
- Corrections that keep the slugs need no redirect work.
- **Any slug change** (e.g. if the solo-woman stale draft were published, its ES/JA slugs differ) needs new rows in the same change and must pass `test:redirect-map-integrity` (no chains, duplicates, self-loops). The JA row `/ja/travel-tips/solo-woman-traveler-in-egypt → /ja/travel-tips/josei-no-tame-no-ejiputo-ryoko-gaido` would become a chain.
- Memory trap: `npm run redirect-map:regenerate` has reverted hand-fixed rows before; Phase 1 must not run the regenerator blind.
- No existing rows use `what-goes-wrong` or similar, so new slugs are free (check per locale before choosing).

**Routes.** `/travel-tips/[slug]` is dynamic. A hub landing at `/travel-tips/<something>` as a **static route** would shadow a tip slug and need localized pathnames in `src/i18n/routing.ts` (`pathnames`). Lighter options: make the hub a `travelTip` (it gets slugs ×3, sitemap, hreflang and breadcrumb for free) or a section of `/travel-tips`. Also note **`/responsible-travel` already exists** (editorialPage kind `responsible-travel`; meta "Where your money goes when you travel with us… No greenwashing.") — an overlap boundary to write down (canon VI.1) before the hub's "What we commit to" panel.

**Sitemap policy.** `src/app/sitemap.ts` (revalidate 3600) includes every published `travelTip` automatically (`sitemapDocsQuery`: not a draft, `seo.noIndex != true`) with per-locale alternates. A new static route must be added to `STATIC_PATHS`. `test:migration-routing` includes `sitemap-policy.test.ts`.

**`messages/`.** 48 namespaces in each of en/es/ja (key parity holds). Relevant: `travelTips` (27 keys: landing chrome, `cornerstoneKicker`, `contentsTitle`, `moreInCategory`, foot band), `productPanel` (111 keys incl. `includedExtra`, `included`, `notIncluded`, `worthKnowing`), `landingFaq` (1 key: `heading` = "FAQ"). New UI strings (question-links kicker, commitments block heading, stamp label) go in these namespaces ×3; missing keys are build failures (canon V.4).
**Existing live response-time copy** (see C1): `messages/en.json` `…journey3Desc` "Specific recommendations and pricing by 8 PM Cairo time or 10 AM next day.", `escapeForwardDesc` "…who reply by 8 PM Cairo time or 10 AM next day", and the contact page `metaDescription` "We reply by 8 PM Cairo time the same day, or by 10 AM the next morning, 7 days a week."

**`scripts/seed-travel-tip-categories.ts`.** Writes with `createOrReplace` and **refuses any dataset but `migration-staging`** (uses `SANITY_STAGING_API_WRITE_TOKEN`). It cannot create the new category in production as it stands, and re-running it would overwrite the six seeded categories with EN-only descriptions (production may have edits since). Phase 1 needs either a new production script in the copy-fixes pattern (dry-run, rollback, `createIfNotExists` for the new category only, plus a `departments[]` append on `travelTipsArchive`) or an explicit founder decision to change this script.

**`scripts/content-lint`.** `index.mjs` (banned vocabulary ABORT; superlative tiers — Tier 1 reads the empty `established-superlatives.md`, so every watch word FLAGs and `--apply` is refused until approved; typography: EN straight quotes normalised, °F/JA italics/unaccented ES ABORT) and `numeric-gate.mjs` (`numericGate(enStrings, locStrings, lang)`: every figure in ES/JA must equal the EN figures; handles number words, 万/千, kanji counters, Roman numerals). Staging scripts call `lintLocked([...files])` and `numericGate` (e.g. `scripts/blog/import-hawara-fayoum-articles-2026-11-21.mjs`). Gaps relevant here: no rule enforces "never say 'never' about shopping stops" (canon VII.2 says rules should be scripts — candidate for a per-project lint rule); the numeric gate pairs strings by key, which fails where JA is a different article (§2).

**Tests in CI.** `.github/workflows/ci.yml` runs: `typecheck`, `test:retired-content`, `test:no-streaming-boundary`, `test:redirect-map-integrity`, `test:migration-routing` (+ sitemap-policy, monument-locale, …), `test:concierge`, `test:linkmap`, `test:analytics`, `test:monastery-hours`. **Not in CI:** `test:content-lint`, `test:journeys`, `test:nights`, `test:redirect-map-regenerate`, `test:import-md` and the WP-import suites. `page-health.yml` runs Playwright `test:pages` after deploy; `e2e/pages.ts` contains **no travel-tips URLs**, so new hub pages are not health-checked unless added.

---

## 7. Conflicts found between the plan and the system of record

- **C1 — response time is already promised on the site.** The plan (§2 item 6, and the coder prompt) says "no response-time promise yet". Live UI strings and the contact meta description already promise "by 8 PM Cairo time the same day, or by 10 AM the next morning, 7 days a week", and the team principles call it "the most important commitment". The plan's concern is WhatsApp's "within 3 minutes" (not in the repo). The founder needs to say whether the 8 PM / 10 AM promise stands (and can go in the manifest as `confirmed`) or is also on hold (in which case existing copy and the concierge prompt are affected — the prompt is out of scope here).
- **C2 — "included on day tours" differs from the owner's 14 Nov facts.** The plan says entrance fees, **lunch**, transport, **driver tip** and a language-matched Egyptologist are included. The live, owner-locked standard FAQ says: air-conditioned car, a guide, entrance fees on the itinerary, one bottle of water per person; "Meals are included where the tour description says so." Two tours do not include entrance fees (`NO_ENTRANCE_FEES`). `included_day_tours` and `extra_day_tours` cannot be marked `confirmed (existing policy)` until the founder reconciles lunch, driver tip and "Egyptologist" vs "guide".
- **C3 — "6–8 FAQ entries per product family" vs `standardFaq.ts`.** The existing code-side standard FAQ is the single-source mechanism; Sanity `faq` arrays per product would be retyping.
- **C4 — the seed script cannot write production** (see §6).

---

## 8. What blocks Phase 1

1. **Founder-locked copy files** for the five corrections (EN/ES/JA), in the `copy-fixes-draft` format, including `summary` where it repeats the problem (touts JA). JA solo-woman and JA tipping need a decision: correct the JA-only article as it stands, or rework JA from EN (larger job; canon III.1).
2. **Decisions on the two pending drafts** (`drafts.wp-page-60931` stale import — discard?; `drafts.wp-page-60908` unfinished hospitals section with `[VERIFY]` markers — finish or discard?).
3. **A named health authority and date** for the malaria line (sourced fact, not generated).
4. **Founder approvals**: category name ×3 and slugs ×3 for "What goes wrong"; the four skeleton headings ×3; the hub title ×3; whether ES/JA in-body "Last updated" stamps stay.
5. **C1 and C2 resolved** before any manifest entry is `confirmed`.
6. The open questions below (they block the pain-point pages and the manifest entries that depend on them, not the five corrections).

The five corrections themselves (plan §7 step 1) are unblocked once items 1–3 are in hand.

---

## 9. Open founder questions (listed, not answered)

1. Do subcontracted guides (Luxor, Aswan) follow the shopping-stop rule, and who checks?
2. Do we receive commission from optional stops?
3. What are the cruise refund conditions, and what counts as "same category"?
4. What are the escalation contact's name (or role), number, hours and response time?
5. What are the price-promise terms (quote validity; can the price change after the deposit)?
6. *(raised by this investigation)* Does the live "by 8 PM / 10 AM next day" reply promise stand? (C1)
7. *(raised by this investigation)* What exactly is included on day tours — lunch? driver tip? "Egyptologist" or "guide"? (C2)
