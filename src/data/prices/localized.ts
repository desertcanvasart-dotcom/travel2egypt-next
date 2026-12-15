/**
 * Spanish and Japanese wording for the ticket price tables (names, governorates,
 * notes and hours). Prices live only in ./index.ts, so there is one list to update.
 * src/lib/__tests__/price-names.test.ts fails if a row has no translation.
 */
type Pair = { es: string; ja: string };

const SITES: Record<string, Pair> = {
  // Alexandria
  'Serapeum of Alexandria': { es: 'Serapeo de Alejandría', ja: 'アレクサンドリアのセラペウム' },
  Catacombs: { es: 'Catacumbas de Kom el-Shoqafa', ja: 'コム・エル・シュカファのカタコンベ' },
  'Alexandria National Museum': { es: 'Museo Nacional de Alejandría', ja: 'アレクサンドリア国立博物館' },
  'Qaitbay Citadel': { es: 'Ciudadela de Qaitbay', ja: 'カイトベイの要塞' },
  'Ancient Roman Theatre': { es: 'Teatro romano', ja: 'ローマ円形劇場' },
  'Royal Jewellery Museum': { es: 'Museo de las Joyas Reales', ja: '王室宝石博物館' },
  'Graeco-Roman Museum': { es: 'Museo Grecorromano', ja: 'グレコ・ローマン博物館' },
  'Bibliotheca Alexandrina': { es: 'Biblioteca de Alejandría', ja: 'アレクサンドリア図書館' },
  // Minya and Asyut
  'Fraser Tombs': { es: 'Tumbas de Fraser', ja: 'フレイザーの墓群' },
  'Zawyet Sultan': { es: 'Zawyet Sultan', ja: 'ザウィエト・スルタン' },
  Amarna: { es: 'Amarna', ja: 'アマルナ' },
  'Malawy Museum': { es: 'Museo de Mallawi', ja: 'マッラウィー博物館' },
  'Beni Hassan Tomb': { es: 'Tumbas de Beni Hasan', ja: 'ベニ・ハサンの岩窟墓群' },
  'Tuna el-Gebel': { es: 'Tuna el-Gebel', ja: 'トゥーナ・エル・ゲベル' },
  'Meir Monumental Tombs': { es: 'Tumbas de Meir', ja: 'メイルの墓群' },
  'Alhammamya Tombs': { es: 'Tumbas de El Hammamiya', ja: 'エル・ハンマミーヤの墓群' },
  // Aswan
  'Abu Simbel Temple': { es: 'Templos de Abu Simbel', ja: 'アブ・シンベル神殿' },
  'Philae Temple': { es: 'Templo de File', ja: 'フィラエ神殿' },
  'Kom Ombo Temple': { es: 'Templo de Kom Ombo', ja: 'コム・オンボ神殿' },
  'Unfinished Obelisk': { es: 'Obelisco Inacabado', ja: '切りかけのオベリスク' },
  'Nubia Museum': { es: 'Museo Nubio', ja: 'ヌビア博物館' },
  'Temple Of Amada': { es: 'Templo de Amada', ja: 'アマダ神殿' },
  'Temple Of Wadi El-Sebua': { es: 'Templo de Wadi es-Sebua', ja: 'ワディ・エル・セブア神殿' },
  'Temple of Kalabsha': { es: 'Templo de Kalabsha', ja: 'カラブシャ神殿' },
  'Elkab Tombs': { es: 'Tumbas de El-Kab', ja: 'エル・カブの墓群' },
  'Samaan Monastery': { es: 'Monasterio de San Simeón', ja: '聖シメオン修道院' },
  'Air Dome': { es: 'Qubbet el-Hawa', ja: 'クッバト・エル・ハワ' },
  'High Dam': { es: 'Presa Alta', ja: 'アスワン・ハイ・ダム' },
  'Elephantine Island': { es: 'Isla Elefantina', ja: 'エレファンティネ島' },
  'Sehel Island': { es: 'Isla de Sehel', ja: 'セヘル島' },
  'Gebel al-Silsila': { es: 'Gebel el-Silsila', ja: 'ゲベル・エル・シルシラ' },
  // Beni Suef
  'The Pyramids of Meidum': { es: 'Pirámide de Meidum', ja: 'メイドゥームのピラミッド' },
  // Cairo
  'Egyptian Museum': { es: 'Museo Egipcio (Tahrir)', ja: 'エジプト考古学博物館（タハリール）' },
  'Coptic Museum': { es: 'Museo Copto', ja: 'コプト博物館' },
  'Salah Eldin Citadel': { es: 'Ciudadela de El Cairo (Saladino)', ja: 'カイロ城塞（サラディン城塞）' },
  'Islamic art museum': { es: 'Museo de Arte Islámico', ja: 'イスラム美術館' },
  'Baron Empain Palace': { es: 'Palacio del Barón Empain', ja: 'バロン・エンパン宮殿' },
  'Prince Mohamed Aly Palace': { es: 'Palacio de Manial (príncipe Mohamed Alí)', ja: 'マニアル宮殿（モハメド・アリー王子）' },
  'National Museum of Egyptian Civilization': { es: 'Museo Nacional de la Civilización Egipcia (NMEC)', ja: '国立エジプト文明博物館（NMEC）' },
  'Royal Chariots Museum': { es: 'Museo de los Carruajes Reales', ja: '王室馬車博物館' },
  'Elmoez street': { es: 'Monumentos de la calle Al-Muizz', ja: 'ムイズ通りの建造物群' },
  'Bab Zuwaila': { es: 'Bab Zuweila', ja: 'ズウェイラ門' },
  'House of suhaym': { es: 'Casa de El-Suhaymi', ja: 'エル・スハイミ邸' },
  'Wasila Historical House': { es: 'Casa de Wasila', ja: 'ワシーラ邸' },
  'House of al-Harawy': { es: 'Casa de Al-Harawi', ja: 'アル・ハラウィー邸' },
  'Sabiel Nafesa Al-Bayda': { es: 'Sabil de Nafisa al-Bayda', ja: 'ナフィーサ・アル・バイダーのサビール（給水所）' },
  'Gamal El-Din El-Zahabi house': { es: 'Casa de Gamal el-Din el-Dahabi', ja: 'ガマール・エル・ディーン・エル・ダハビー邸' },
  'Al Ghuri Dome': { es: 'Cúpula de Al-Ghuri', ja: 'アル・グーリーのドーム' },
  'Wikala Of Al-Guri': { es: 'Wikala de Al-Ghuri', ja: 'アル・グーリーのウィカーラ（隊商宿）' },
  'Gayer Anderson Museum': { es: 'Museo Gayer-Anderson', ja: 'ガイヤー・アンダーソン博物館' },
  'Mosque- Madrassa Sultan Hassan & Refai Mosque': { es: 'Mezquitas del Sultán Hassan y Al-Rifa’i', ja: 'スルタン・ハサン＆アル・リファーイー・モスク' },
  "Mary's Tree": { es: 'Árbol de la Virgen María', ja: '聖母マリアの木' },
  'Al Matariyyah Obelisk': { es: 'Obelisco de Sesostris I (Matariya)', ja: 'センウセレト1世のオベリスク（マタリーヤ）' },
  'Rawda Island Nilometer': { es: 'Nilómetro (isla de Roda)', ja: 'ナイロメーター（ロダ島）' },
  // Giza
  'Giza plateau': { es: 'Recinto de las pirámides de Guiza', ja: 'ギザのピラミッド地区（台地入場）' },
  'Saqqara Monuments': { es: 'Recinto de Saqqara', ja: 'サッカラ地区' },
  Dahshur: { es: 'Recinto de Dahshur', ja: 'ダハシュール地区' },
  'grand egyptian museum (GEM)': { es: 'Gran Museo Egipcio (GEM)', ja: '大エジプト博物館（GEM）' },
  Memphis: { es: 'Menfis (Mit Rahina)', ja: 'メンフィス（ミト・ラヒーナ）' },
  // Luxor
  'Luxor Temple': { es: 'Templo de Luxor', ja: 'ルクソール神殿' },
  'Karnak Temple': { es: 'Templos de Karnak', ja: 'カルナック神殿' },
  'Hatshepsut Temple': { es: 'Templo de Hatshepsut (Deir el-Bahari)', ja: 'ハトシェプスト女王葬祭殿' },
  'Deir El Madina – Tomb of Pashdo': { es: 'Deir el-Medina: tumba de Pashedu', ja: 'デイル・エル・メディーナ：パシェドゥの墓' },
  'Deir El Madina – Deir El Medina': { es: 'Deir el-Medina', ja: 'デイル・エル・メディーナ' },
  'Valley Of Kings': { es: 'Valle de los Reyes', ja: '王家の谷' },
  'Luxor Museum': { es: 'Museo de Luxor', ja: 'ルクソール博物館' },
  'Medinet Habu': { es: 'Medinet Habu', ja: 'メディネト・ハブ' },
  'Mummification museum': { es: 'Museo de la Momificación', ja: 'ミイラ博物館' },
  Ramesseum: { es: 'Ramesseum', ja: 'ラメセウム' },
  'Tombs Of The Nobles – Rekhmire & Senn': { es: 'Tumbas de los Nobles: Rekhmire y Sennefer', ja: '貴族の墓：レクミラ＆センネフェル' },
  'Tombs Of The Nobles – Nakht & Menna': { es: 'Tumbas de los Nobles: Nakht y Menna', ja: '貴族の墓：ナクト＆メナ' },
  'Tombs Of The Nobles – Khonsu': { es: 'Tumbas de los Nobles: Khonsu', ja: '貴族の墓：コンス' },
  'Tombs Of The Nobles – Gurnet Murai': { es: 'Tumbas de los Nobles: Qurnet Murai', ja: '貴族の墓：クルネト・ムライ' },
  'Tombs Of The Nobles – Ramose': { es: 'Tumbas de los Nobles: Ramose', ja: '貴族の墓：ラモーズ' },
  'Tombs Of The Nobles – El Khokha': { es: 'Tumbas de los Nobles: El-Khokha', ja: '貴族の墓：エル・コーカ' },
  'Tombs Of The Nobles – Abo Naga Arm North': { es: 'Tumbas de los Nobles: Dra Abu el-Naga norte', ja: '貴族の墓：ドゥラ・アブ・エル・ナガ北' },
  'Tombs Of The Nobles – Abo Naga Arm South': { es: 'Tumbas de los Nobles: Dra Abu el-Naga sur', ja: '貴族の墓：ドゥラ・アブ・エル・ナガ南' },
  'Tombs Of The Nobles – Seti The First Temple': { es: 'Templo de Seti I (Qurna)', ja: 'セティ1世葬祭殿' },
  'Valley Of The Queens': { es: 'Valle de las Reinas', ja: '王妃の谷' },
  'Carter House': { es: 'Casa de Carter', ja: 'カーターの家' },
  Mernpetah: { es: 'Templo de Merenptah', ja: 'メルエンプタハ葬祭殿' },
  'Deir El-shelwit': { es: 'Deir el-Shelwit', ja: 'デイル・エル・シェルウィト' },
  'El Assasif': { es: 'Tumbas de Al-Asasif', ja: 'アル・アサシフの墓群' },
  'Tomb of pabasa': { es: 'Tumba de Pabasa', ja: 'パバサの墓' },
  'El-Tod Temple': { es: 'Templo de El-Tod', ja: 'エル・トード神殿' },
  'Al-Mualla Tombs': { es: 'Tumbas de El-Moalla', ja: 'エル・モアッラの墓群' },
  'Mut Temple': { es: 'Templo de Mut (Karnak)', ja: 'ムウト神殿（カルナック）' },
  // Qena
  'Dandarah Temple': { es: 'Templo de Dendera', ja: 'デンデラ神殿' },
  'Prince Youssef Palace': { es: 'Palacio del príncipe Yusuf Kamal', ja: 'ユーセフ・カマール王子の宮殿' },
  // Sohag
  'El Hawawish': { es: 'El Hawawish', ja: 'エル・ハワウィーシュ' },
  'Merit Amun Temple': { es: 'Templo de Meritamón (Akhmim)', ja: 'メリトアメン神殿（アクミーム）' },
  'Sohag National Museum': { es: 'Museo Nacional de Sohag', ja: 'ソハグ国立博物館' },
  'Sheikh Hamad Area': { es: 'Zona de Sheikh Hamad', ja: 'シェイク・ハマド地区' },
  'Abydos Temple': { es: 'Templo de Abidos', ja: 'アビドス神殿' },
  'Shunet El Zebib': { es: 'Shunet el-Zebib', ja: 'シュネト・エル・ゼビブ' },
  // Esna, Edfu, Siwa
  'Esna Temple': { es: 'Templo de Esna', ja: 'エスナ神殿' },
  'The Temple Of Horus': { es: 'Templo de Horus (Edfu)', ja: 'ホルス神殿（エドフ）' },
  'Temple of Aghurmi in Siwa': { es: 'Templo del Oráculo (Aghurmi)', ja: 'アグルミの神託神殿' },
  'Tombs of Gabal al-Mawta': { es: 'Tumbas de Gebel al-Mawta', ja: 'ゲベル・エル・マウタの墓群' },
};

const KICKERS: Record<string, Pair> = {
  'Alexandria Governorate': { es: 'Gobernación de Alejandría', ja: 'アレクサンドリア県' },
  'Minya Governorate': { es: 'Gobernación de Minya', ja: 'ミニヤ県' },
  'Asyut Governorate': { es: 'Gobernación de Asiut', ja: 'アシュート県' },
  'Aswan Governorate': { es: 'Gobernación de Asuán', ja: 'アスワン県' },
  'Beni Suef Governorate': { es: 'Gobernación de Beni Suef', ja: 'ベニ・スエフ県' },
  'Cairo Governorate': { es: 'Gobernación de El Cairo', ja: 'カイロ県' },
  'Giza Governorate': { es: 'Gobernación de Guiza', ja: 'ギザ県' },
  'Luxor Governorate': { es: 'Gobernación de Luxor', ja: 'ルクソール県' },
  'Qena Governorate': { es: 'Gobernación de Qena', ja: 'ケナ県' },
  'Sohag Governorate': { es: 'Gobernación de Sohag', ja: 'ソハグ県' },
  'Matrouh Governorate': { es: 'Gobernación de Matruh', ja: 'マトルーフ県' },
};

// Notes, and only the opening hours that contain words.
const TEXTS: Record<string, Pair> = {
  'Closed Fridays.': { es: 'Cerrado los viernes.', ja: '金曜休館。' },
  'Sub-ticket of Deir El Madina — sold per tomb on booking page.': {
    es: 'Entrada aparte dentro de Deir el-Medina; se vende por tumba en la página de reservas.',
    ja: 'デイル・エル・メディーナ内の個別チケット。予約ページで墓ごとに販売。',
  },
  'Sub-ticket of Tombs of the Nobles — sold per tomb on booking page.': {
    es: 'Entrada aparte dentro de las Tumbas de los Nobles; se vende por tumba en la página de reservas.',
    ja: '貴族の墓の個別チケット。予約ページで墓ごとに販売。',
  },
  'Sat & Sun 10:00 – 13:30 · Mon–Thu 10:00 – 17:00': {
    es: 'sáb. y dom. 10:00 – 13:30 · lun.–jue. 10:00 – 17:00',
    ja: '土・日 10:00 – 13:30 · 月〜木 10:00 – 17:00',
  },
  '09:00 – 16:00 (Tue & Fri to 17:00)': {
    es: '09:00 – 16:00 (mar. y vie. hasta las 17:00)',
    ja: '09:00 – 16:00（火・金は17:00まで）',
  },
};

const pick = (map: Record<string, Pair>, en: string, locale: string) =>
  locale === 'es' || locale === 'ja' ? (map[en]?.[locale] ?? en) : en;

export const localizedSite = (en: string, locale: string) => pick(SITES, en, locale);
export const localizedKicker = (en: string, locale: string) => pick(KICKERS, en, locale);
export const localizedText = (en: string, locale: string) => pick(TEXTS, en, locale);
