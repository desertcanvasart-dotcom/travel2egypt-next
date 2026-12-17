/* ============================================================================
 * commitments/index.ts — what we promise guests, kept as data (canon II.7:
 * commercial facts live in one place and are rendered, never retyped).
 *
 * SOURCE: owner decisions, 14–15 Dec 2026.
 * The text is locked copy, word for word: docs/pain-point-promises-copy-2026-12-15.md,
 * Part 2. A test checks it. CHECKED: December 2026.
 *
 * WHERE IT SHOWS: a `commitments` block in a travel tip (or the travel-tips essay)
 * stores only the keys below. Body.tsx renders the text for the page's language.
 * Tour pages show the ones that apply to the tour (tourPromiseKeys, TourPromises.tsx).
 *
 * TO CHANGE A PROMISE: lock the new wording first, then change it here. The price
 * promise must also match /terms ("Our price promise").
 * An entry set to `needs_confirmation` never renders.
 * ==========================================================================*/

import type { Locale } from '@/i18n/routing';

export interface Commitment {
  status: 'confirmed' | 'needs_confirmation';
  text: Record<Locale, string>;
}

/** The verification stamp: the month the owner confirmed these promises. */
export const COMMITMENTS_CHECKED: Record<Locale, string> = {
  en: 'Checked December 2026',
  es: 'Comprobado en diciembre de 2026',
  ja: '2026年12月に確認',
};

export const COMMITMENTS = {
  price_promise: {
    status: 'confirmed',
    text: {
      en: "The price in your written quote is the price you pay. The quote is valid for 14 days. Once you book, the price does not go up: if our costs rise, we absorb it. It changes only if you ask us to change the trip.",
      es: "El precio de tu presupuesto por escrito es el precio que pagas. El presupuesto es válido durante 14 días. Una vez que reservas, el precio no sube: si nuestros costes aumentan, los asumimos nosotros. Solo cambia si nos pides que cambiemos el viaje.",
      ja: "書面のお見積りに記載された料金が、お支払いいただく料金です。お見積りの有効期間は14日間です。ご予約後に料金が上がることはありません。当社の費用が上がった場合は、当社が負担します。料金が変わるのは、お客様が旅行内容の変更を希望された場合だけです。",
    },
  },
  shopping_stops: {
    status: 'confirmed',
    text: {
      en: "We do not schedule shopping stops. Your guide may offer a short one, for example at a papyrus or perfume shop, and it happens only if you agree. We earn a commission on these optional stops, so you should know that when you decide. You can say no, and the rest of your day stays the same.",
      es: "No programamos paradas de compras. Tu guía puede proponerte una breve, por ejemplo en una tienda de papiros o de perfumes, y solo se hace si tú aceptas. Recibimos una comisión por estas paradas opcionales, y conviene que lo sepas al decidir. Puedes decir que no, y el resto del día sigue igual.",
      ja: "お土産店への立ち寄りを、あらかじめ日程に組み込むことはありません。パピルスや香水の店などへの短い立ち寄りをガイドがご提案することはありますが、お客様が同意された場合にのみ立ち寄ります。こうした任意の立ち寄りでは、当社が手数料を受け取ります。ご判断の際の参考になさってください。お断りいただいても、その日の残りの予定は変わりません。",
    },
  },
  escalation_contact: {
    status: 'confirmed',
    text: {
      en: "When you book, we send you the name and direct number of a manager in Egypt. You can call at any time during your trip. If the call is missed, you hear back within 1 hour, and a WhatsApp message is the quickest way to follow up. The manager can replace your guide or driver.",
      es: "Cuando reservas, te enviamos el nombre y el número directo de un responsable en Egipto. Puedes llamar a cualquier hora durante el viaje. Si no contesta la llamada, recibes respuesta en un plazo de 1 hora, y un mensaje de WhatsApp es la forma más rápida de insistir. Esa persona puede cambiar a tu guía o a tu conductor.",
      ja: "ご予約時に、エジプトにいる責任者の氏名と直通番号をお送りします。ご旅行中は、いつでもお電話いただけます。電話に出られなかった場合は、1時間以内に折り返しご連絡します。WhatsAppでメッセージをお送りいただくと、より早く対応できます。責任者は、ガイドやドライバーを交代させることができます。",
    },
  },
  cruise_vessel_substitution: {
    status: 'confirmed',
    text: {
      en: "Your booking confirmation names your ship. If the ship has to change, we tell you before departure, and the new one is in the same category and of the same level. Ships in one category can differ, so we compare the ships themselves as well as the star rating.",
      es: "La confirmación de tu reserva indica el nombre de tu barco. Si hay que cambiarlo, te avisamos antes de la salida, y el nuevo es de la misma categoría y del mismo nivel. Dentro de una categoría puede haber diferencias, así que comparamos los propios barcos además de las estrellas.",
      ja: "ご予約確認書に、ご乗船いただく船の名前を記載します。船を変更する必要が生じた場合は、ご出発前にお知らせし、同じカテゴリー、同じ水準の船をご用意します。同じカテゴリーでも船によって違いがあるため、星の数だけでなく、船そのものを比較して選びます。",
    },
  },
} satisfies Record<string, Commitment>;

export type CommitmentKey = keyof typeof COMMITMENTS;

/** The confirmed promises for these keys, in the order given. Unknown, repeated and unconfirmed keys are dropped. */
export function commitmentsFor(
  keys: unknown,
  locale: Locale,
  source: Record<string, Commitment> = COMMITMENTS,
): Array<{ key: string; text: string }> {
  if (!Array.isArray(keys)) return [];
  return [...new Set(keys)].flatMap((key) => {
    const entry = typeof key === 'string' && Object.hasOwn(source, key) ? source[key] : undefined;
    return entry?.status === 'confirmed' ? [{ key: key as string, text: entry.text[locale] }] : [];
  });
}

/** The travel tip that explains each promise (published titles and addresses, 15 Dec 2026). */
export const COMMITMENT_GUIDE: Record<CommitmentKey, Record<Locale, { slug: string; title: string }>> = {
  price_promise: {
    en: { slug: 'what-a-trip-to-egypt-really-costs', title: "What a Trip to Egypt Really Costs: Beyond the “From” Price" },
    es: { slug: 'cuanto-cuesta-de-verdad-un-viaje-a-egipto', title: "Cuánto cuesta de verdad un viaje a Egipto: más allá del precio «desde»" },
    ja: { slug: 'ejiputo-ryoko-no-honto-no-hiyo', title: "エジプト旅行の本当の費用：「〜から」の料金に含まれないもの" },
  },
  shopping_stops: {
    en: { slug: 'choosing-a-guide-or-tour-operator-in-egypt', title: "Choosing a Guide or Tour Operator in Egypt: What to Check" },
    es: { slug: 'como-elegir-guia-o-agencia-en-egipto', title: "Cómo elegir guía o agencia en Egipto: qué comprobar" },
    ja: { slug: 'ejiputo-no-gaido-to-ryoko-gaisha-no-erabikata', title: "エジプトのガイド・旅行会社の選び方：予約前の確認事項" },
  },
  escalation_contact: {
    en: { slug: 'when-something-goes-wrong-in-egypt', title: "When Something Goes Wrong in Egypt: Who to Call and What to Do" },
    es: { slug: 'si-algo-sale-mal-en-egipto', title: "Si algo sale mal en Egipto: a quién llamar y qué hacer" },
    ja: { slug: 'ejiputo-de-komatta-toki', title: "エジプトで困ったとき：連絡先と対処法" },
  },
  cruise_vessel_substitution: {
    en: { slug: 'booking-a-nile-cruise-without-surprises', title: "Booking a Nile Cruise Without Surprises: The Ship, the Cabin, the Small Print" },
    es: { slug: 'reservar-un-crucero-por-el-nilo-sin-sorpresas', title: "Reservar un crucero por el Nilo sin sorpresas: el barco, la cabina y la letra pequeña" },
    ja: { slug: 'nairu-kuruzu-yoyaku-no-chuiten', title: "ナイル川クルーズの予約で後悔しないために：船、客室、契約条件の確認" },
  },
};

/** A night on a Nile or Lake Nasser ship, or a dahabiya, in the page's language. */
const SHIP_NIGHT = /cruise|crucero|クルーズ|dahabiya|dahabeya|ダハベイヤ|ダハビーヤ|ダハビヤ/i;

/**
 * The promises that apply to a tour (owner, 17 Dec 2026: promises on tour pages).
 * Shopping stops: trips with a sightseeing guide. Change of ship: packages with a
 * night on a ship. Group trips booked on Sawa show none: the booking is Sawa's.
 */
export function tourPromiseKeys(tour: {
  bookedOnSawa: boolean;
  guidedSightseeing: boolean;
  overnights?: Array<string | null | undefined>;
}): CommitmentKey[] {
  if (tour.bookedOnSawa) return [];
  return [
    'price_promise',
    ...(tour.guidedSightseeing ? (['shopping_stops'] as const) : []),
    ...((tour.overnights ?? []).some((o) => o && SHIP_NIGHT.test(o)) ? (['cruise_vessel_substitution'] as const) : []),
    'escalation_contact',
  ];
}
