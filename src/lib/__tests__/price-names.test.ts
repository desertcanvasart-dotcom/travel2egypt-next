/** Every ticket table row must read in Spanish and Japanese, and the old bullet tables must be found in all languages. */
import assert from 'node:assert/strict';
import { priceData } from '../../data/prices';
import { localizedKicker, localizedSite, localizedText } from '../../data/prices/localized';
import { splitPriceRegion } from '../../components/prices/splitPriceRegion';

const SAME_IN_SPANISH = new Set(['Zawyet Sultan', 'Amarna', 'Tuna el-Gebel', 'Medinet Habu', 'Ramesseum', 'El Hawawish']);
const japanese = /[ぁ-んァ-ヶ一-龠]/;
let rows = 0;
for (const page of Object.values(priceData)) {
  for (const s of page.sections) {
    assert.notEqual(localizedKicker(s.kicker, 'es'), s.kicker, s.kicker);
    assert.match(localizedKicker(s.kicker, 'ja'), japanese, s.kicker);
    for (const r of s.rows) {
      rows++;
      if (!SAME_IN_SPANISH.has(r.site)) assert.notEqual(localizedSite(r.site, 'es'), r.site, r.site);
      assert.match(localizedSite(r.site, 'ja'), japanese, r.site);
      assert.equal(localizedSite(r.site, 'en'), r.site);
      for (const text of [r.note, r.hours]) {
        if (!text || !/[A-Za-z]/.test(text)) continue;
        assert.notEqual(localizedText(text, 'es'), text, text);
        assert.match(localizedText(text, 'ja'), japanese, text);
      }
    }
  }
}

const li = (text: string) => ({ _type: 'block', listItem: 'bullet', children: [{ text }] });
const h2 = { _type: 'block', style: 'h2', children: [{ text: 'x' }] };
for (const [header, row, link] of [
  ['Giza Governorate · Adult · Student · Open · Last Close', 'Giza pyramids area · EGP700 · EGP350 · 7:00 AM · 4:00 PM', 'Price Table for Attractions in Aswan'],
  ['GIZA · Adulto · Estudiante · Abierto · Último Cierre', 'Cementerio de Ramosa · 150 € · EGP75 · 6:00 AM · 17:00 H', 'Tabla de precios de las atracciones en Asuán'],
  ['ルクソール県 · 大人 · 学生 · 開館時間 · 最終閉館時間', 'カルナック神殿 · 600EGP · 300EGP · 午前6:00 · 午後5:00', 'アスワンの観光地料金表'],
]) {
  const split = splitPriceRegion([h2, li(header), li(row), h2, li(link)]);
  assert.equal(split.found, true, header);
  assert.equal(split.before.length, 1, header);
  assert.deepEqual(split.after, [h2, li(link)], header);
}
console.log(`price names: ${rows} rows read in three languages; old tables found in all three`);
