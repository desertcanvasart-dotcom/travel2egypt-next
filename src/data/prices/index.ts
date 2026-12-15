/* ============================================================================
 * prices/index.ts — verified attraction ticket data for the price-manifest.
 *
 * PRICES: corrected 16 Dec 2026 to the official ticket office prices (owner's
 * decision). The July 2026 sheet ("Entrance Fees.csv") was EGP 50 too high on
 * almost every line. Source: the Ministry's booking site, egymonuments.com.
 * Exceptions:
 *  - GEM: the museum's prices from 1 Nov 2026, as reported in the press.
 *  - NMEC: egymonuments.gov.eg. Bibliotheca Alexandrina: bibalex.org.
 *  - Deir El Madina and Tombs of the Nobles: the booking site shows no price
 *    per tomb, so these are the sheet's prices less the same EGP 50.
 *  - High Dam: no official price found; still the July sheet.
 * NAMES: from the owner's sheet. Update `checked` whenever prices change.
 *
 * HOURS: carried over from the pages' LEGACY bullet tables by name-match —
 * NOT covered by the verification stamp (owner's explicit call, 2026-07-07).
 * Rows with no confident legacy match have no hours and render an em-dash.
 *
 * NOTES: owner-authored, verbatim from the sheet's notes column.
 *
 * Keyed by guideArticle doc id. A page absent from this map keeps its
 * current bullet rendering (the rollout gate).
 * ==========================================================================*/

export interface PriceRow {
  site: string;
  adult: string;   // EGP, as written on the owner sheet (e.g. '1,640')
  student: string;
  hours?: string;  // '08:00 – 17:00' — legacy-sourced, unverified
  note?: string;   // owner-authored italic site note
}

export interface PricePage {
  /** The verification stamp value — owner-supplied. */
  checked: string;
  sections: Array<{ kicker: string; rows: PriceRow[] }>;
  /**
   * 'en' (default): manifest renders on EN only — legacy pages keep their
   * ES/JA bullet rendering until the localized editorial batch.
   * 'all': pages CREATED for the manifest (no legacy body in any locale) —
   * an EN-chrome table beats a blank page; chrome localizes with the batch.
   */
  localeGate?: 'en' | 'all';
}

export const priceData: Record<string, PricePage> = {
  // ── Alexandria ──
  'wp-page-72292': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Alexandria Governorate', rows: [
        { site: 'Serapeum of Alexandria', adult: '200', student: '100', hours: '09:00 – 16:00' },
        { site: 'Catacombs', adult: '200', student: '100', hours: '09:00 – 16:00' },
        { site: 'Alexandria National Museum', adult: '220', student: '110', hours: '09:00 – 16:00' },
        { site: 'Qaitbay Citadel', adult: '200', student: '100', hours: '09:00 – 16:00' },
        { site: 'Ancient Roman Theatre', adult: '200', student: '100', hours: '09:00 – 16:00' },
        { site: 'Royal Jewellery Museum', adult: '220', student: '110', hours: '09:00 – 16:00' },
        { site: 'Graeco-Roman Museum', adult: '400', student: '200', hours: '09:00 – 16:00' },
        { site: 'Bibliotheca Alexandrina', adult: '300', student: '120', hours: 'Sat & Sun 10:00 – 13:30 · Mon–Thu 10:00 – 17:00', note: 'Closed Fridays.' },
      ] },
    ],
  },
  // ── Al Minya & Asyut ──
  'wp-page-72364': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Minya Governorate', rows: [
        { site: 'Fraser Tombs', adult: '100', student: '50', hours: '08:00 – 16:00' },
        { site: 'Zawyet Sultan', adult: '100', student: '50', hours: '08:00 – 16:00' },
        { site: 'Amarna', adult: '200', student: '100', hours: '08:00 – 16:00' },
        { site: 'Malawy Museum', adult: '120', student: '60', hours: '08:00 – 16:00' },
        { site: 'Beni Hassan Tomb', adult: '200', student: '100', hours: '08:00 – 16:00' },
        { site: 'Tuna el-Gebel', adult: '200', student: '100', hours: '08:00 – 16:00' },
      ] },
      { kicker: 'Asyut Governorate', rows: [
        { site: 'Meir Monumental Tombs', adult: '100', student: '50', hours: '08:00 – 16:00' },
        { site: 'Alhammamya Tombs', adult: '100', student: '50', hours: '08:00 – 16:00' },
      ] },
    ],
  },
  // ── Aswan ──
  'wp-page-72314': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Aswan Governorate', rows: [
        { site: 'Abu Simbel Temple', adult: '822', student: '445.50', hours: '05:00 – 17:00' },
        { site: 'Philae Temple', adult: '550', student: '275', hours: '07:00 – 16:00' },
        { site: 'Kom Ombo Temple', adult: '450', student: '225', hours: '07:00 – 16:00' },
        { site: 'Unfinished Obelisk', adult: '220', student: '110', hours: '07:00 – 16:00' },
        { site: 'Nubia Museum', adult: '400', student: '200', hours: '09:00 – 16:00 (Tue & Fri to 17:00)' },
        { site: 'Temple Of Amada', adult: '150', student: '75', hours: '07:00 – 16:00' },
        { site: 'Temple Of Wadi El-Sebua', adult: '150', student: '75', hours: '07:00 – 16:00' },
        { site: 'Temple of Kalabsha', adult: '200', student: '100', hours: '07:00 – 16:00' },
        { site: 'Elkab Tombs', adult: '200', student: '100', hours: '07:00 – 16:00' },
        { site: 'Samaan Monastery', adult: '100', student: '50', hours: '07:00 – 16:00' },
        { site: 'Air Dome', adult: '200', student: '100', hours: '07:00 – 16:00' },
        { site: 'High Dam', adult: '200', student: '100', hours: '07:00 – 17:00' },
        { site: 'Elephantine Island', adult: '200', student: '100', hours: '07:00 – 16:00' },
        { site: 'Sehel Island', adult: '100', student: '50', hours: '07:00 – 16:00' },
        { site: 'Gebel al-Silsila', adult: '100', student: '50', hours: '07:00 – 16:00' },
      ] },
    ],
  },
  // ── Beni Suef ──
  'wp-page-72323': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Beni Suef Governorate', rows: [
        { site: 'The Pyramids of Meidum', adult: '150', student: '75', hours: '08:30 – 16:00' },
      ] },
    ],
  },
  // ── Cairo ──
  'wp-page-72325': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Cairo Governorate', rows: [
        { site: 'Egyptian Museum', adult: '550', student: '275', hours: '09:00 – 17:00' },
        { site: 'Coptic Museum', adult: '280', student: '140', hours: '09:00 – 17:00' },
        { site: 'Salah Eldin Citadel', adult: '550', student: '275', hours: '09:00 – 17:00' },
        { site: 'Islamic art museum', adult: '340', student: '170', hours: '09:00 – 17:00' },
        { site: 'Baron Empain Palace', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'Prince Mohamed Aly Palace', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'National Museum of Egyptian Civilization', adult: '550', student: '300', hours: '09:00 – 17:00' },
        { site: 'Royal Chariots Museum', adult: '300', student: '150', hours: '09:00 – 17:00' },
        { site: 'Elmoez street', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'Bab Zuwaila', adult: '100', student: '50', hours: '09:00 – 17:00' },
        { site: 'House of suhaym', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'Wasila Historical House', adult: '100', student: '50', hours: '09:00 – 17:00' },
        { site: 'House of al-Harawy', adult: '100', student: '50', hours: '09:00 – 17:00' },
        { site: 'Sabiel Nafesa Al-Bayda', adult: '60', student: '30', hours: '09:00 – 17:00' },
        { site: 'Gamal El-Din El-Zahabi house', adult: '30', student: '15', hours: '09:00 – 17:00' },
        { site: 'Al Ghuri Dome', adult: '150', student: '75', hours: '09:00 – 17:00' },
        { site: 'Wikala Of Al-Guri', adult: '100', student: '50', hours: '09:00 – 17:00' },
        { site: 'Gayer Anderson Museum', adult: '100', student: '50', hours: '09:00 – 17:00' },
        { site: 'Mosque- Madrassa Sultan Hassan & Refai Mosque', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'Mary\'s Tree', adult: '120', student: '60', hours: '09:00 – 17:00' },
        { site: 'Al Matariyyah Obelisk', adult: '200', student: '100', hours: '09:00 – 17:00' },
        { site: 'Rawda Island Nilometer', adult: '120', student: '60', hours: '09:00 – 17:00' },
      ] },
    ],
  },
  // ── Giza ──
  'wp-page-72327': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Giza Governorate', rows: [
        { site: 'Giza plateau', adult: '700', student: '350', hours: '08:00 – 17:00' },
        { site: 'Saqqara Monuments', adult: '600', student: '300', hours: '08:00 – 17:00' },
        { site: 'Dahshur', adult: '200', student: '100', hours: '08:00 – 17:00' },
        { site: 'grand egyptian museum (GEM)', adult: '1,830', student: '920', hours: '09:00 – 17:00' },
        { site: 'Memphis', adult: '200', student: '100', hours: '08:00 – 17:00' },
      ] },
    ],
  },
  // ── Luxor ──
  'wp-page-72343': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Luxor Governorate', rows: [
        { site: 'Luxor Temple', adult: '500', student: '250', hours: '06:00 – 21:00' },
        { site: 'Karnak Temple', adult: '600', student: '300', hours: '06:00 – 17:00' },
        { site: 'Hatshepsut Temple', adult: '440', student: '220', hours: '06:00 – 17:00' },
        { site: 'Deir El Madina – Tomb of Pashdo', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Deir El Madina — sold per tomb on booking page.' },
        { site: 'Deir El Madina – Deir El Medina', adult: '220', student: '110', hours: '06:00 – 17:00', note: 'Sub-ticket of Deir El Madina — sold per tomb on booking page.' },
        { site: 'Valley Of Kings', adult: '750', student: '375', hours: '06:00 – 17:00' },
        { site: 'Luxor Museum', adult: '400', student: '200', hours: '09:00 – 14:00, 17:00 – 21:00' },
        { site: 'Medinet Habu', adult: '220', student: '110', hours: '06:00 – 17:00' },
        { site: 'Mummification museum', adult: '220', student: '110', hours: '09:00 – 17:00' },
        { site: 'Ramesseum', adult: '220', student: '110', hours: '06:00 – 17:00' },
        { site: 'Tombs Of The Nobles – Rekhmire & Senn', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Nakht & Menna', adult: '200', student: '100', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Khonsu', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Gurnet Murai', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Ramose', adult: '200', student: '100', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – El Khokha', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Abo Naga Arm North', adult: '120', student: '60', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Abo Naga Arm South', adult: '50', student: '25', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Tombs Of The Nobles – Seti The First Temple', adult: '200', student: '100', hours: '06:00 – 17:00', note: 'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.' },
        { site: 'Valley Of The Queens', adult: '220', student: '110', hours: '06:00 – 17:00' },
        { site: 'Carter House', adult: '220', student: '110', hours: '06:00 – 17:00' },
        { site: 'Mernpetah', adult: '100', student: '50', hours: '06:00 – 17:00' },
        { site: 'Deir El-shelwit', adult: '100', student: '50', hours: '06:00 – 17:00' },
        { site: 'El Assasif', adult: '200', student: '100', hours: '06:00 – 17:00' },
        { site: 'Tomb of pabasa', adult: '100', student: '50', hours: '06:00 – 17:00' },
        { site: 'El-Tod Temple', adult: '100', student: '50', hours: '06:00 – 17:00' },
        { site: 'Al-Mualla Tombs', adult: '100', student: '50', hours: '06:00 – 17:00' },
        { site: 'Mut Temple', adult: '200', student: '100', hours: '06:00 – 17:00' },
      ] },
    ],
  },
  // ── Qena ──
  'wp-page-72338': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Qena Governorate', rows: [
        { site: 'Dandarah Temple', adult: '300', student: '150', hours: '07:00 – 17:00' },
        { site: 'Prince Youssef Palace', adult: '100', student: '50', hours: '07:00 – 17:00' },
      ] },
    ],
  },
  // ── Sohag ──
  'wp-page-72336': {
    checked: 'December 2026',
    sections: [
      { kicker: 'Sohag Governorate', rows: [
        { site: 'El Hawawish', adult: '150', student: '75', hours: '09:00 – 17:00' },
        { site: 'Merit Amun Temple', adult: '120', student: '60' },
        { site: 'Sohag National Museum', adult: '150', student: '75', hours: '09:00 – 17:00' },
        { site: 'Sheikh Hamad Area', adult: '150', student: '75', hours: '09:00 – 17:00' },
        { site: 'Abydos Temple', adult: '260', student: '130' },
        { site: 'Shunet El Zebib', adult: '100', student: '50' },
      ] },
    ],
  },
  // ── Pages created FOR the manifest 2026-07-07 (no legacy body; owner
  //    instruction "let's add Esna, Edfu & Siwa only"). Kickers name the
  //    sites' actual governorates. localeGate 'all' — see PricePage docs. ──
  'guideArticle.esna.ticket-prices-for-attractions-in-esna': {
    checked: 'December 2026',
    localeGate: 'all',
    sections: [
      { kicker: 'Luxor Governorate', rows: [
        { site: 'Esna Temple', adult: '200', student: '100', hours: '07:00 – 17:00' },
      ] },
    ],
  },
  'guideArticle.edfu.ticket-prices-for-attractions-in-edfu': {
    checked: 'December 2026',
    localeGate: 'all',
    sections: [
      { kicker: 'Aswan Governorate', rows: [
        { site: 'The Temple Of Horus', adult: '550', student: '275', hours: '07:00 – 17:00' },
      ] },
    ],
  },
  'guideArticle.siwa-oasis.ticket-prices-for-attractions-in-siwa': {
    checked: 'December 2026',
    localeGate: 'all',
    sections: [
      { kicker: 'Matrouh Governorate', rows: [
        { site: 'Temple of Aghurmi in Siwa', adult: '120', student: '60', hours: '09:00 – 16:00' },
        { site: 'Tombs of Gabal al-Mawta', adult: '120', student: '60', hours: '09:00 – 16:00' },
      ] },
    ],
  },
};

/* Verified rows for cities with NO price page yet (kept for the record —
 * nothing renders these until such pages exist): sharm-el-sheikh, hurghada,
 * esna, edfu, ismailia, rossetta, kafr el-shiekh, al-sharqia (Tanis), siwa. */
export const unplacedRows: Array<PriceRow & { city: string }> = [
  { site: 'Sharm El Sheikh Museum', adult: '200', student: '100', city: 'sharm-el-sheikh' },
  { site: 'Hurghada Museum', adult: '300', student: '150', city: 'hurghada' },
  { site: 'Suez canal Museum', adult: '400', student: '200', city: 'ismailia' },
  { site: 'Rosetta City Monuments', adult: '120', student: '60', city: 'rossetta' },
  { site: 'Kafr al-Sheikh Museum', adult: '220', student: '110', city: 'kafr el-shiekh' },
  { site: 'Tanis (San al-Hagar)', adult: '120', student: '60', city: 'al-sharqia' },
];
