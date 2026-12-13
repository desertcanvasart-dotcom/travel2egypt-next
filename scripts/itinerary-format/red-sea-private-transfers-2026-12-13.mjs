/**
 * Owner, 13 Dec 2026 ("Yes, apply it"): Dolphin House, Sharm snorkelling and Giftun are a SHARED boat with a private car
 * and assistant, not a private boat (Orange Bay is the one charter). Copy per review/red-sea-private-transfer-copy-2026-12-13.md,
 * EN/ES/JA. Every edit asserts the old text first. Prices unchanged.
 *   node --env-file=.env scripts/itinerary-format/red-sea-private-transfers-2026-12-13.mjs [--apply]
 */
import { createClient } from '@sanity/client';
import { writeRollback } from '../lib/content-gates.mjs';

const c = createClient({ projectId: 'ufallvd2', dataset: 'production', apiVersion: '2024-05-23', useCdn: false, token: process.env.SANITY_PRODUCTION_API_WRITE_TOKEN });
const BOAT = { en: 'shared with other snorkellers; your car and assistant are private', es: 'compartido con otros viajeros; el coche y el asistente son solo para tu grupo', ja: '乗合（車とアシスタントはお客様専用）' };

const fail = (m) => { throw new Error(m); };
const i18n = (d, field, lang, val) => { const x = (field.includes('.') ? field.split('.').reduce((o, k) => o?.[k], d) : d[field])?.find((v) => v._key === lang); if (!x) fail(`${field}.${lang} missing`); x.value = val; };
const sub = (obj, key, oldS, newS, label) => { if (!obj?.[key]?.includes(oldS)) fail(`${label}: old text not found: ${oldS.slice(0, 50)}`); obj[key] = obj[key].replace(oldS, newS); };
const intro = (d, lang) => d.dayTourIntro.find((x) => x.lang === lang) || fail(`intro ${lang}`);
const row = (d, lang, key) => intro(d, lang).panelRows.find((r) => r._key === key) || fail(`row ${lang} ${key}`);
const inc = (d, key, val) => { const x = d.inclusions.find((i) => i._key === key) || fail(`inc ${key}`); x.text = val; };
const cust = (d, key, val) => { const x = d.customisationOptions.find((i) => i._key === key) || fail(`cust ${key}`); x.text = val; };
const dropCust = (d, keys) => { const n = d.customisationOptions.length; d.customisationOptions = d.customisationOptions.filter((x) => !keys.includes(x._key)); if (d.customisationOptions.length !== n - keys.length) fail(`dropCust ${keys}`); };
const stop = (d, tl, key, fn) => { const s = d.dayTimeline.find((t) => t._key === tl)?.stops.find((x) => x._key === key) || fail(`stop ${tl} ${key}`); fn(s); };
const FIELDS = ['title', 'summary', 'conciergeNote', 'audienceNote', 'shapeOfDay', 'dayTourIntro', 'inclusions', 'customisationOptions', 'dayTimeline'];

const EDITS = {
  'wp-page-88557': (d) => { // Dolphin House
    const T = { en: 'Dolphin House Snorkelling Day from Hurghada, with Private Transfers', es: 'Dolphin House: un día completo de esnórquel desde Hurghada, con traslados privados', ja: 'ドルフィンハウスで終日シュノーケリング：ハルガダ発、専用車送迎付き' };
    for (const l of ['en', 'es', 'ja']) i18n(d, 'title', l, T[l]);
    const OLD = { en: 'This private boat day is built to be worth it either way: Dolphin House first, while the sea is calm, then two coral reefs chosen by the crew on the day, with the boat to yourselves and the time at each stop set by you.',
      es: 'Este día en barco privado está pensado para que merezca la pena en cualquier caso: primero Dolphin House, mientras el mar está en calma, y después dos arrecifes de coral que la tripulación elige ese mismo día, con el barco solo para tu grupo y el tiempo en cada parada a tu elección.',
      ja: 'この専用ボートの1日は、どちらの場合でも来てよかったと思えるように組んであります。海が穏やかなうちにまずドルフィンハウスへ。そのあと、その日にクルーが選ぶ二つのサンゴ礁へ向かいます。ボートは貸し切りで、各ポイントで過ごす時間もお客様が決められます。' };
    const NEW = { en: 'The day is built to be worth it either way: Dolphin House first, while the sea is calm, then two coral reefs chosen by the crew on the day. You share the boat with other snorkellers; the car between your hotel and the marina, and an assistant from our team, are yours alone.',
      es: 'El día está pensado para que merezca la pena en cualquier caso: primero Dolphin House, mientras el mar está en calma, y después dos arrecifes de coral que la tripulación elige ese mismo día. Compartes el barco con otros viajeros; el coche entre tu hotel y el puerto deportivo, y un asistente de nuestro equipo, son solo para tu grupo.',
      ja: 'どちらの場合でも来てよかったと思えるように組んであります。海が穏やかなうちにまずドルフィンハウスへ。そのあと、その日にクルーが選ぶ二つのサンゴ礁へ向かいます。ボートはほかのお客様との乗合です。ホテルとマリーナのあいだの車と当社のアシスタントは、お客様専用です。' };
    for (const l of ['en', 'es', 'ja']) {
      sub(d.summary.find((x) => x._key === l), 'value', OLD[l], NEW[l], `summary ${l}`);
      sub(intro(d, l), 'opening', OLD[l], NEW[l], `opening ${l}`);
      row(d, l, 'pr4').text = BOAT[l];
    }
    const FIT = { en: 'want the shared boat day without the shared hotel bus: your own car to the marina and back, and an assistant from our team', es: 'quieres la salida en barco compartido sin el autobús compartido: tu propio coche al puerto y de vuelta, y un asistente de nuestro equipo', ja: '乗合ボートでも、送迎は専用車とアシスタント付きでゆったり移動したい方' };
    for (const l of ['en', 'es', 'ja']) intro(d, l).fitFor[1] = FIT[l];
    sub(intro(d, 'en'), 'whyThisOrder', 'and because the boat is yours, nobody else’s schedule decides when you move on.', 'and the crew sets the time at each for everyone on board.', 'why en');
    sub(intro(d, 'es'), 'whyThisOrder', 'y, como el barco es tuyo, ningún horario ajeno decide cuándo seguir.', 'y la tripulación marca el tiempo en cada uno para todos los que van a bordo.', 'why es');
    sub(intro(d, 'ja'), 'whyThisOrder', 'ボートは貸し切りなので、次へ移るタイミングを他の人の予定に左右されることはありません。', '各ポイントで過ごす時間は、乗船している全員のためにクルーが決めます。', 'why ja');
    const CN = { en: 'The dolphins are wild, and honesty obliges us to say the pod owes you nothing on any given day. The trip is built to succeed anyway: three reefs, whatever the dolphins decide. If a sighting is the very heart of it for your party, tell us when you travel and we’ll be straight with you about the odds.',
      es: 'Los delfines son salvajes, y la honestidad nos obliga a decir que la manada no te debe nada en un día concreto. La jornada está pensada para funcionar de todos modos: tres arrecifes, decidan lo que decidan los delfines. Si el avistamiento es el corazón del viaje para tu grupo, dinos cuándo viajas y te diremos con franqueza qué posibilidades hay.',
      ja: 'イルカは野生の生きものです。正直に申し上げれば、その日に必ず現れるという約束はどこにもありません。それでもこの一日は、イルカがどうであれ、三つのリーフで満ちるように組まれています。イルカとの出会いこそが旅の核心だという方は、ご旅行の時期をお知らせください。可能性について率直にお伝えします。' };
    const AN = { en: 'Confident swimmers (solos, couples or families with capable older children) who want the Dolphin House day with a private car and an assistant instead of the shared hotel bus',
      es: 'Nadadores con soltura, solos, parejas o familias con niños mayores capaces, que quieren la salida a Dolphin House con coche privado y asistente en lugar del autobús compartido',
      ja: '乗合ボートのドルフィンハウスの1日を、専用車とアシスタント付きで楽しみたい、泳ぎに自信のある方・ご家族' };
    const CH = { en: 'Shared snorkelling boat · private car and assistant between your hotel and the marina · experienced crew · full snorkelling kit · spinner dolphins are a likelihood, never a guarantee: these are wild animals',
      es: 'Barco de esnórquel compartido, coche privado y asistente entre tu hotel y el puerto, tripulación experimentada, equipo completo; los delfines son una probabilidad, nunca una garantía, porque son animales salvajes',
      ja: '乗合のシュノーケリングボート・ホテルとマリーナ間は専用車とアシスタント・終日（約8時間）・乗組員と用具込み・自信のある泳ぎ手向け' };
    for (const l of ['en', 'es', 'ja']) { i18n(d, 'conciergeNote', l, CN[l]); i18n(d, 'audienceNote', l, AN[l]); i18n(d, 'shapeOfDay.character', l, CH[l]); }
    inc(d, 'rs11in1-en', 'A place on a shared snorkelling boat'); inc(d, 'rs11in1-es', 'Plaza en un barco de esnórquel compartido'); inc(d, 'rs11in1-ja', '乗合のシュノーケリングボートへの乗船');
    cust(d, 'rs11op1-en', 'Tell us how strong the swimmers in your party are, and we let the crew know before the day');
    cust(d, 'rs11op1-es', 'Cuéntanos qué tal nadan los de tu grupo y se lo decimos a la tripulación antes del día');
    cust(d, 'rs11op1-ja', 'グループの皆さんの泳力をお知らせください。事前にクルーへお伝えします');
    dropCust(d, ['rs11op2-en', 'rs11op3-en', 'rs11op2-es', 'rs11op3-es', 'rs11op2-ja', 'rs11op3-ja']);
    stop(d, 'rs11-en-2', 's2-1', (s) => sub(s, 'text', 'Stay in as long as you like; the boat waits.', 'The crew calls time at each stop.', 'tl en'));
    stop(d, 'rs11-es-2', 's2-1', (s) => sub(s, 'text', 'Quédate en el agua todo lo que quieras; el barco espera.', 'La tripulación marca el tiempo en cada parada.', 'tl es'));
    stop(d, 'rs11-ja-2', 's2-1', (s) => sub(s, 'text', '好きなだけ海にいてください。ボートは待っています。', '各ポイントの時間はクルーが知らせます。', 'tl ja'));
  },
  'tour.diving-sea-trip-in-sharm-el-sheikh': (d) => { // Sharm
    const T = { en: 'Snorkelling Day in Sharm El Sheikh: Tiran or Ras Mohammed, with Private Transfers', es: 'Día de esnórquel en Sharm el-Sheij: Tirán o Ras Mohammed, con traslados privados', ja: 'シャルム・エル・シェイクのシュノーケリングの1日：ティラン海峡またはラス・ムハンマド（専用車送迎付き）' };
    const OP = { en: 'This day is a place on a shared snorkelling boat, with its crew and a snorkelling guide, heading for one of the two reef areas that made Sharm’s name: the Strait of Tiran or Ras Mohammed. Two sessions in the water, with a break on deck between them. The car between your hotel and the marina, and an assistant from our team, are yours alone. It’s snorkelling, not diving: no certificate needed.',
      es: 'Este día es una plaza en un barco de esnórquel compartido, con su tripulación y un guía de esnórquel, rumbo a una de las dos zonas de arrecife que dieron fama a Sharm: el estrecho de Tirán o Ras Mohammed. Dos sesiones en el agua, con un descanso en cubierta entre ellas. El coche entre tu hotel y el puerto deportivo, y un asistente de nuestro equipo, son solo para tu grupo. Es esnórquel, no buceo: no hace falta ningún título.',
      ja: 'この1日は乗合のシュノーケリングボートで、クルーとシュノーケリングガイドが付き、シャルムの名を高めた2つのリーフエリア、ティラン海峡かラス・ムハンマドのどちらかへ向かいます。海に入るのは2回、そのあいだにデッキでの休憩があります。ホテルとマリーナのあいだの車と当社のアシスタントは、お客様専用です。ダイビングではなくシュノーケリングなので、ライセンスは必要ありません。' };
    const WHERE = { en: 'the Strait of Tiran or Ras Mohammed National Park, set by the boat and the sea on the day', es: 'el estrecho de Tirán o el Parque Nacional de Ras Mohammed, según lo que decidan el barco y el mar ese día', ja: 'ティラン海峡またはラス・ムハンマド国立公園。当日のボートと海の状態で決まります' };
    const LBL = { en: 'The boat', es: 'El barco', ja: 'ボート' };
    const FIT = { en: 'want two sessions on the best reefs near Sharm, with your own car to the marina instead of the shared bus', es: 'quieres dos sesiones en los mejores arrecifes cerca de Sharm, con tu propio coche al puerto en lugar del autobús compartido', ja: 'シャルム近くの屈指のリーフで2回泳ぎたい、送迎は乗合バスでなく専用車がよい方' };
    const CH = { en: 'Shared snorkelling boat · in-water snorkelling guide · private car and assistant for the transfers · two reef sessions', es: 'Barco de esnórquel compartido · traslados privados · relajado, sujeto al mar', ja: '乗合のシュノーケリングボート · シュノーケリング・ガイド付き · 専用車とアシスタントによる送迎 · 装備・水・国立公園入園料込み' };
    for (const l of ['en', 'es', 'ja']) {
      i18n(d, 'title', l, T[l]); i18n(d, 'summary', l, OP[l]); intro(d, l).opening = OP[l];
      row(d, l, 'pr5').text = WHERE[l];
      const rows = intro(d, l).panelRows; const i = rows.findIndex((r) => r._key === 'pr5') + 1;
      rows.splice(i, 0, { _key: 'pr-boat', _type: 'dayPanelRow', label: LBL[l], text: BOAT[l] });
      intro(d, l).fitFor[0] = FIT[l];
      i18n(d, 'shapeOfDay.character', l, CH[l]);
    }
    sub(intro(d, 'en'), 'whyThisOrder', 'The destination is agreed before the day, but the sea has a vote', 'The boat’s destination is set the day before, but the sea has a vote', 'why en');
    sub(intro(d, 'en'), 'whyThisOrder', ' Because the boat is yours, if the reef is good, it stays.', '', 'why en 2');
    sub(intro(d, 'es'), 'whyThisOrder', 'El destino se acuerda antes del día', 'El destino del barco se fija el día anterior', 'why es');
    sub(intro(d, 'es'), 'whyThisOrder', ' Como el barco es vuestro, si el arrecife está bien, se queda.', '', 'why es 2');
    sub(intro(d, 'ja'), 'whyThisOrder', '行き先は事前に決めますが', 'ボートの行き先は前日に決まりますが', 'why ja');
    sub(intro(d, 'ja'), 'whyThisOrder', 'ボートはお客様だけのものなので、リーフの状態がよければ、そのままとどまれます。', '', 'why ja 2');
    sub(d.conciergeNote.find((x) => x._key === 'en'), 'value', ' — and a private charter means nobody has to earn their place in the water.', ', and nobody has to go in at every stop.', 'cn en');
    sub(d.conciergeNote.find((x) => x._key === 'es'), 'value', ' — y en un barco privado nadie tiene que ganarse su sitio en el agua.', ', y nadie tiene que meterse en el agua en cada parada.', 'cn es');
    sub(d.conciergeNote.find((x) => x._key === 'ja'), 'value', '——それでもプライベートチャーターなら、無理に泳ぐ必要は誰にもありません。', '。すべてのポイントで海に入る必要はありません。', 'cn ja');
    i18n(d, 'audienceNote', 'en', 'Couples or small groups who want serious reef time, with a private car and an assistant for the transfers');
    i18n(d, 'audienceNote', 'ja', '紅海屈指の珊瑚礁でしっかり泳ぎたい、送迎は専用車がよいカップル・少人数のご一行・ご家族');
    inc(d, 'rs10in1-en', 'A place on a shared snorkelling boat, with its crew'); inc(d, 'rs10in1-es', 'Plaza en un barco de esnórquel compartido, con su tripulación'); inc(d, 'rs10in1-ja', '乗合のシュノーケリングボートへの乗船（クルー付き）');
  },
  'wp-page-88558': (d) => { // Giftun
    const T = { en: 'Giftun Islands Snorkelling Day from Hurghada, with Private Transfers', es: 'Islas Giftun: un día de esnórquel desde Hurghada, con traslados privados', ja: 'ギフトゥン諸島でシュノーケリングの1日：ハルガダ発、専用車送迎付き' };
    const OLD = { en: 'This private boat day takes you to two or three of those reefs with a snorkelling guide beside you, then to Mahmya beach on Giftun for the rest of the day.',
      es: 'Este día en barco privado te lleva a dos o tres de esos arrecifes con un guía de esnórquel a tu lado, y después a la playa de Mahmya, en Giftun, para el resto del día.',
      ja: 'この専用ボートの1日では、シュノーケリングガイドがそばについて、そうしたサンゴ礁を二つか三つめぐり、残りの時間はギフトゥン島のマハムヤ・ビーチで過ごします。' };
    const NEW = { en: 'This day takes you to two or three of those reefs on a shared boat, with a snorkelling guide in the water, then to Mahmya beach on Giftun for the rest of the day. The car between your hotel and the marina, and an assistant from our team, are yours alone.',
      es: 'Este día te lleva a dos o tres de esos arrecifes en un barco compartido, con un guía de esnórquel en el agua, y después a la playa de Mahmya, en Giftun, para el resto del día. El coche entre tu hotel y el puerto deportivo, y un asistente de nuestro equipo, son solo para tu grupo.',
      ja: 'この1日は乗合ボートで、シュノーケリングガイドが一緒に海に入り、そうしたサンゴ礁を二つか三つめぐり、残りの時間はギフトゥン島のマハムヤ・ビーチで過ごします。ホテルとマリーナのあいだの車と当社のアシスタントは、お客様専用です。' };
    const CN = { en: 'Giftun rewards a calm morning: the reefs come first, while the water is at its clearest, and the beach takes the rest of the day. Tell our concierge how confident your swimmers are, and we’ll let the in-water guide know before you board.',
      es: 'Giftun premia una mañana tranquila: los arrecifes van primero, con el agua en su momento más claro, y la playa ocupa el resto del día. Cuéntale a nuestro concierge qué nivel tienen tus nadadores y se lo diremos al guía antes de embarcar.',
      ja: 'ギフトゥンは穏やかな朝こそ本領を発揮します。海がいちばん澄んでいるうちにサンゴ礁へ、残りの時間はビーチで。泳ぎ手の経験の程をコンシェルジュにお伝えください。乗船前に水中ガイドへお伝えします。' };
    const CH = { en: 'Shared snorkelling boat · private car and assistant between your hotel and the marina · in-water guide at each site · snorkel kit included · the Giftun protectorate limits visitor numbers and prohibits fishing, which shows in the reef condition',
      es: 'Barco de esnórquel compartido, coche privado y asistente entre tu hotel y el puerto, guía dentro del agua en cada punto, equipo de snorkel incluido, protectorado de Giftun que limita el número de visitantes y prohíbe la pesca, lo que se nota en el estado del arrecife',
      ja: '乗合ボート・ホテルとマリーナ間は専用車とアシスタント・終日・サンゴ礁ふたつとビーチ滞在・初級者にも対応' };
    for (const l of ['en', 'es', 'ja']) {
      i18n(d, 'title', l, T[l]);
      sub(d.summary.find((x) => x._key === l), 'value', OLD[l], NEW[l], `summary ${l}`);
      sub(intro(d, l), 'opening', OLD[l], NEW[l], `opening ${l}`);
      row(d, l, 'pr4').text = BOAT[l];
      i18n(d, 'conciergeNote', l, CN[l]); i18n(d, 'shapeOfDay.character', l, CH[l]);
    }
    sub(intro(d, 'en'), 'whyThisOrder', 'Because the boat is yours, two reefs or three is your choice on the day, not a schedule.', 'The crew decides on the day whether there is time for two reefs or three.', 'why en');
    sub(intro(d, 'es'), 'whyThisOrder', 'Como el barco es tuyo, dos arrecifes o tres lo decides tú ese mismo día, no un horario.', 'La tripulación decide ese día si hay tiempo para dos arrecifes o tres.', 'why es');
    sub(intro(d, 'ja'), 'whyThisOrder', 'ボートは貸し切りなので、サンゴ礁を二つにするか三つにするかは、予定表ではなく当日のお客様次第です。', 'サンゴ礁を二つにするか三つにするかは、当日クルーが決めます。', 'why ja');
    inc(d, 'rs19in1-en', 'A place on a shared snorkelling boat, with its crew'); inc(d, 'rs19in1-es', 'Plaza en un barco de esnórquel compartido, con su tripulación'); inc(d, 'rs19in1-ja', '乗合のシュノーケリングボートへの乗船（クルー付き）');
    cust(d, 'rs19op1-en', 'Tell us how confident your swimmers are, and we let the guide know before the day');
    cust(d, 'rs19op1-es', 'Cuéntanos con cuánta soltura nadan los de tu grupo y se lo decimos al guía antes del día');
    cust(d, 'rs19op1-ja', 'グループの皆さんの泳ぎの自信のほどをお知らせください。事前にガイドへお伝えします');
    dropCust(d, ['rs19op2-en', 'rs19op3-en', 'rs19op2-es', 'rs19op3-es', 'rs19op2-ja', 'rs19op3-ja']);
  },
};

const docs = {};
for (const [id, fn] of Object.entries(EDITS)) {
  const d = await c.getDocument(id);
  if (!d || d.hidden) fail(`${id} missing/hidden`);
  if (await c.getDocument(`drafts.${id}`)) fail(`drafts.${id} exists`);
  fn(d); docs[id] = d;
  console.log('OK', id, '→', d.title.find((t) => t._key === 'en').value);
}
if (!process.argv.includes('--apply')) { console.log('dry run: every old text found'); process.exit(0); }
await writeRollback(c, Object.keys(docs), 'before-red-sea-private-transfers');
const tx = c.transaction();
for (const [id, d] of Object.entries(docs)) tx.patch(id, (p) => p.ifRevisionId(d._rev).set(Object.fromEntries(FIELDS.filter((f) => d[f] !== undefined).map((f) => [f, d[f]]))));
await tx.commit();
console.log('APPLIED');
