import type { LandingFaqItem } from '@/components/tour-system/LandingFaq';

/**
 * Standard FAQs shown on every tour page and every day-tour hub, after any
 * page-specific FAQs (owner-locked copy 2026-11-14,
 * review/content/tour-faq-and-reviews-2026-11-14-en.md; facts: owner
 * 2026-11-14 + the /terms page). One source, so 228 pages can't drift.
 * ES/JA approved 2026-11-14.
 */
const TERMS = '/terms#cancellation-by-the-traveller';

let k = 0;
const span = (text: string, marks: string[] = []) => ({ _key: `sfs${k++}`, _type: 'span', text, marks });
const block = (children: unknown[], markDefs: unknown[] = []) => ({ _key: `sfb${k++}`, _type: 'block', style: 'normal', markDefs, children });

const EN: LandingFaqItem[] = [
  {
    _key: 'std-faq-included',
    question: 'What’s included in the tour?',
    answer: [block([span('Every tour includes transport in a modern air-conditioned car, a guide, the entrance fees for the sites on the itinerary, and one bottle of mineral water per person. Meals are included where the tour description says so.')])],
  },
  {
    _key: 'std-faq-order',
    question: 'Can we change the order of the sites?',
    answer: [block([span('Sometimes, and it should be for a reason, but we’re very open to requests. Tell us what you’d like and we’ll do our best to accommodate it.')])],
  },
  {
    _key: 'std-faq-cancellation',
    question: 'What is your cancellation policy?',
    answer: [
      block(
        [
          span('Cancellation follows our '),
          span('Terms and Conditions', ['sfterms1']),
          span('. The fees depend on how close to departure you cancel, and the full schedule is in the '),
          span('Terms and Conditions', ['sfterms2']),
          span('.'),
        ],
        [
          { _key: 'sfterms1', _type: 'externalLink', href: TERMS },
          { _key: 'sfterms2', _type: 'externalLink', href: TERMS },
        ],
      ),
    ],
  },
];

function locFaq(
  q: [string, string, string],
  a1: string,
  a2: string,
  c: { before: string; link: string; mid: string; after: string; href: string },
  prefix: string,
): LandingFaqItem[] {
  return [
    { _key: `std-faq-included-${prefix}`, question: q[0], answer: [block([span(a1)])] },
    { _key: `std-faq-order-${prefix}`, question: q[1], answer: [block([span(a2)])] },
    {
      _key: `std-faq-cancellation-${prefix}`,
      question: q[2],
      answer: [
        block(
          [span(c.before), span(c.link, [`${prefix}t1`]), span(c.mid), span(c.link, [`${prefix}t2`]), span(c.after)],
          [
            { _key: `${prefix}t1`, _type: 'externalLink', href: c.href },
            { _key: `${prefix}t2`, _type: 'externalLink', href: c.href },
          ],
        ),
      ],
    },
  ];
}

// ES/JA: owner-approved 2026-11-14, review/content/duration-hubs-and-faq-2026-11-14-es-ja.md
const ES = locFaq(
  ['¿Qué incluye el tour?', '¿Podemos cambiar el orden de las visitas?', '¿Cuál es la política de cancelación?'],
  'Todos los tours incluyen transporte en un coche moderno con aire acondicionado, guía, las entradas a los lugares del itinerario y una botella de agua mineral por persona. Las comidas están incluidas cuando la descripción del tour lo indica.',
  'A veces, y debe haber un motivo, pero estamos muy abiertos a tus peticiones. Dinos qué te gustaría y haremos lo posible por adaptarnos.',
  {
    before: 'La cancelación se rige por nuestros ',
    link: 'Términos y condiciones',
    mid: '. Los gastos dependen de la antelación con la que canceles, y el calendario completo está en los ',
    after: '.',
    href: '/es/terms#cancelacion-por-parte-del-viajero',
  },
  'es',
);

const JA = locFaq(
  ['ツアーには何が含まれていますか？', '見学の順番を変えられますか？', 'キャンセル規定を教えてください。'],
  'すべてのツアーに、エアコン付きの新しい車での送迎、ガイド、旅程に含まれる見どころの入場料、お一人様1本のミネラルウォーターが含まれます。食事は、ツアーの説明に記載がある場合に含まれます。',
  '変更することもあり、その場合は理由があるのが前提ですが、ご要望には積極的にお応えしています。ご希望をお知らせいただければ、できる限り対応します。',
  {
    before: 'キャンセルは当社の',
    link: '利用規約',
    mid: 'に従います。料金は出発日までの日数によって異なり、詳しくは',
    after: 'に記載しています。',
    href: '/ja/terms#section-6',
  },
  'ja',
);

/**
 * "What's included" for day tours and day-tour hubs (owner rule 14 Dec 2026;
 * locked copy docs/pain-point-faq-included-copy-2026-12-15.md, approved 15 Dec).
 * Day-tour hubs get B (owner, 15 Dec: hubs list mixed products).
 * A = guided sightseeing day (private or group), H = half-day sightseeing (no lunch),
 * C = car-and-guide day (no entrance fees, no lunch), B = every other day
 * experience (transfers, shows, flights, sea and desert trips). Packages keep the
 * November answer above.
 */
type DayAnswer = 'A' | 'H' | 'C' | 'B';
const DAY_ANSWERS: Record<DayAnswer, Record<'en' | 'es' | 'ja', string>> = {
  A: { en: "Every day tour includes an air-conditioned car with a driver, the driver’s tip, an Egyptologist guide who speaks your language, the entrance fees for the sites on the itinerary, lunch, and mineral water throughout the day. Anything that costs extra, such as an optional ticket inside a site, is listed on this page as not included.", es: "Todos los tours de un día incluyen un coche con aire acondicionado y conductor, la propina del conductor, un guía egiptólogo que habla tu idioma, las entradas a los lugares del itinerario, el almuerzo y agua mineral durante todo el día. Lo que tiene coste adicional, como una entrada opcional dentro de un recinto, aparece en esta página como no incluido.", ja: "すべての日帰りツアーに、エアコン付きの車とドライバー、ドライバーへのチップ、お客様の言語を話すエジプト学者のガイド、旅程に含まれる見どころの入場料、昼食、一日を通してのミネラルウォーターが含まれます。遺跡内のオプションのチケットなど、追加料金がかかるものは、このページに「含まれないもの」として記載しています。" },
  H: { en: "Every half-day tour includes an air-conditioned car with a driver, the driver’s tip, an Egyptologist guide who speaks your language, the entrance fees for the sites on the itinerary, and mineral water throughout. Lunch is not included on half-day tours. Anything that costs extra, such as an optional ticket inside a site, is listed on this page as not included.", es: "Todos los tours de medio día incluyen un coche con aire acondicionado y conductor, la propina del conductor, un guía egiptólogo que habla tu idioma, las entradas a los lugares del itinerario y agua mineral durante todo el recorrido. El almuerzo no está incluido en los tours de medio día. Lo que tiene coste adicional, como una entrada opcional dentro de un recinto, aparece en esta página como no incluido.", ja: "すべての半日ツアーに、エアコン付きの車とドライバー、ドライバーへのチップ、お客様の言語を話すエジプト学者のガイド、旅程に含まれる見どころの入場料、ツアー中のミネラルウォーターが含まれます。半日ツアーには昼食は含まれません。遺跡内のオプションのチケットなど、追加料金がかかるものは、このページに「含まれないもの」として記載しています。" },
  C: { en: "This day includes an air-conditioned car with a driver, an Egyptologist guide who speaks your language, and mineral water throughout. Entrance fees and lunch are not included: you pay for them on the day, at the sites you choose.", es: "Este día incluye un coche con aire acondicionado y conductor, un guía egiptólogo que habla tu idioma y agua mineral durante todo el día. Las entradas y el almuerzo no están incluidos: se pagan ese mismo día, en los lugares que elijas.", ja: "この1日には、エアコン付きの車とドライバー、お客様の言語を話すエジプト学者のガイド、一日を通してのミネラルウォーターが含まれます。入場料と昼食は含まれません。当日、選んだ見どころでお支払いください。" },
  B: { en: "What’s included depends on the experience. The full list is on this page, under what’s included and what’s not included.", es: "Lo que incluye depende de la experiencia. La lista completa está en esta página, en qué incluye y qué no incluye.", ja: "含まれるものは体験の内容によって異なります。すべての内容は、このページの「含まれるもの」と「含まれないもの」に記載しています。" },
};

/** Published day tours by answer (read from Sanity 15 Dec 2026). A day tour not listed gets B, which is always true. */
const DAY_TOUR_ANSWER: Record<string, Exclude<DayAnswer, 'B'>> = {
  "tour.abu-simbel-temples-day-tour-from-aswan": 'A',
  "tour.alexandria-catacombs-pompeys-pillar-group-day-tour-from-cairo": 'A',
  "tour.alexandria-to-cairo-private-day-tour-of-giza-pyramids-sphinx-egyptian-museum-khan-el-khalili": 'A',
  "tour.aswan-city-tour-from-marsa-alam": 'A',
  "tour.cairo-by-bus-group-day-tour-from-hurghada": 'A',
  "tour.day-tour-to-karnak-luxor-temples-luxor-museum": 'A',
  "tour.dendera-and-abydos-temple-day-tour-from-hurghada": 'A',
  "tour.dendera-and-abydos-temples-day-tour": 'A',
  "tour.dendera-and-abydos-temples-from-al-gouna": 'A',
  "tour.egyptian-museum-citadel-and-khan-el-khalili-bazaar": 'A',
  "tour.esna-edfu-kom-ombo-temples-group-day-tour-from-luxor": 'A',
  "tour.fayoum-meidum-hawara-pyramids-group-day-tour": 'A',
  "tour.grand-west-bank-group-day-tour-luxor": 'A',
  "tour.islamic-cairo-day-tour": 'A',
  "tour.luxor-day-tour-from-hurghadafull-day": 'A',
  "tour.luxor-highlights-group-day-tour-from-hurghada": 'A',
  "tour.marsa-alam-to-cairo-full-day-tour-by-plane": 'A',
  "tour.memphis-saqqara-and-dahshur-group-day-tour": 'A',
  "tour.nmec-royal-mummies-old-cairo": 'A',
  "tour.nubian-temples-day-tour-from-aswan": 'A',
  "tour.private-day-trip-to-memphis-saqqara-and-dahshur-from-alexandria": 'A',
  "tour.private-tour-abu-simble-by-bus-from-aswan": 'A',
  "tour.private-tour-pyramids-of-giza-sphinx-egyptian-museum-and-khan-el-khalili-bazaar": 'A',
  "tour.private-tour-pyramids-of-giza-sphinx-memphis-and-saqqara": 'A',
  "tour.private-tour-transfer-from-aswan-to-luxor-by-bus": 'A',
  "wp-page-113193": 'A',
  "wp-page-115614": 'A',
  "wp-page-116301": 'A',
  "wp-page-121250": 'A',
  "wp-page-135878": 'A',
  "wp-page-145910": 'A',
  "wp-page-239597": 'A',
  "wp-page-87273": 'A',
  "wp-page-87309": 'A',
  "wp-page-87634": 'A',
  "wp-page-87729": 'A',
  "wp-page-87756": 'A',
  "wp-page-87758": 'A',
  "wp-page-87760": 'A',
  "wp-page-87761": 'A',
  "wp-page-87828": 'A',
  "wp-page-87829": 'A',
  "wp-page-87835": 'A',
  "wp-page-87839": 'A',
  "wp-page-87840": 'A',
  "wp-page-88093": 'A',
  "wp-page-88167": 'A',
  "wp-page-88170": 'A',
  "wp-page-88173": 'A',
  "wp-page-88177": 'A',
  "wp-page-88178": 'A',
  "wp-page-88179": 'A',
  "wp-page-88427": 'A',
  "wp-page-88483": 'A',
  "wp-page-88565": 'A',
  "wp-page-88597": 'A',
  "wp-page-88609": 'A',
  "tour.abu-simble-by-plane-from-aswan": 'H',
  "tour.pyramids-of-giza-and-sphinx-group-day-tour": 'H',
  "wp-page-88397": 'H',
  "wp-page-88599": 'H',
  "wp-page-87438": 'C',
  "wp-page-87764": 'C',
  "wp-page-88169": 'C',
};

export function standardFaq(locale: string): LandingFaqItem[] {
  return locale === 'es' ? ES : locale === 'ja' ? JA : EN;
}

/** Which page the FAQ sits on: packages keep the November answer; day tours and day-tour hubs use DAY_ANSWERS. */
export type FaqContext = { kind: 'package' } | { kind: 'dayTour'; docId: string } | { kind: 'dayTourHub' };

/** The day-tour answer for a context, or null for packages. */
export function dayTourAnswer(ctx: FaqContext): DayAnswer | null {
  if (ctx.kind === 'package') return null;
  // Hubs list mixed products (half days, shows, balloon), so they get the neutral answer (owner, 15 Dec).
  if (ctx.kind === 'dayTourHub') return 'B';
  return DAY_TOUR_ANSWER[ctx.docId.replace(/^drafts\./, '')] ?? 'B';
}

/** Page FAQs first, then the standard set (skipping any same-question duplicate). */
export function withStandardFaq(
  items: LandingFaqItem[] | null | undefined,
  locale: string,
  ctx: FaqContext = { kind: 'package' },
): LandingFaqItem[] {
  const own = items ?? [];
  const seen = new Set(own.map((i) => (i.question ?? '').trim().toLowerCase()));
  const answer = dayTourAnswer(ctx);
  const lang = locale === 'es' || locale === 'ja' ? locale : 'en';
  return [
    ...own,
    ...standardFaq(locale)
      .filter((i) => !seen.has((i.question ?? '').trim().toLowerCase()))
      .map((i) =>
        answer && (i._key ?? '').startsWith('std-faq-included')
          ? { ...i, answer: [block([span(DAY_ANSWERS[answer][lang])])] }
          : i,
      ),
  ];
}
