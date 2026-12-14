import assert from 'node:assert/strict';

import { adsCsv, adsRows, adsTime, type AdsLeadRow } from '../admin/adsConversions';

const now = new Date('2026-12-14T12:00:00Z');
const lead = (o: Partial<AdsLeadRow>): AdsLeadRow => ({ created_at: '2026-12-10T08:30:00.123456+00:00', source: 'x', locale: 'en', reference: 'T2E-1', utm: { gclid: 'Cj0KCQiA_abc-123XYZ' }, ads_consent: true, ...o });

assert.equal(adsTime('2026-12-13T09:58:35.030908+00:00'), '2026-12-13T09:58:35+00:00');
assert.equal(adsTime('nonsense'), null);

const rows = adsRows(
  [
    lead({}),
    lead({ reference: 'T2E-2', created_at: '2026-12-11T10:00:00Z' }), // same click again → one conversion
    lead({ reference: 'T2E-3', utm: { gclid: 'Other_Click_ID_99' }, created_at: '2026-12-09T23:59:59Z' }),
    lead({ reference: 'T2E-4', is_test: true, utm: { gclid: 'Test_Click_ID_000' } }), // test → out
    lead({ reference: 'T2E-5', utm: { utm_source: 'chatgpt.com' } }), // no click ID → out
    lead({ reference: 'T2E-6', utm: { gclid: 'bad id with spaces' } }), // malformed → out
    lead({ reference: 'T2E-7', utm: { gclid: 'Old_Click_ID_0000' }, created_at: '2026-08-01T00:00:00Z' }), // > 90 days → out
    lead({ reference: 'T2E-8', utm: { gclid: 'No_Consent_Click_1' }, ads_consent: false }), // box left unticked → out
    lead({ reference: 'T2E-9', utm: { gclid: 'No_Column_Click_22' }, ads_consent: undefined }), // before 0016 → out
  ],
  'Enquiry',
  now,
);
assert.deepEqual(rows, [
  ['Other_Click_ID_99', 'Enquiry', '2026-12-09T23:59:59+00:00', 'T2E-3'],
  ['Cj0KCQiA_abc-123XYZ', 'Enquiry', '2026-12-10T08:30:00+00:00', 'T2E-1'],
]);

const csv = adsCsv([lead({})], 'Enquiry, website', now);
assert.equal(csv, 'Google Click ID,Conversion Name,Conversion Time,Order ID\r\nCj0KCQiA_abc-123XYZ,"Enquiry, website",2026-12-10T08:30:00+00:00,T2E-1\r\n');
assert.equal(adsCsv([], 'Enquiry', now), 'Google Click ID,Conversion Name,Conversion Time,Order ID\r\n');

console.log('ads-conversions: ok');
