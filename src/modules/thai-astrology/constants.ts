import type { PlanetCode } from "./types";

export const ENGINE_NAME = "ARMKANGHORA Thai Astrology Engine";
export const ENGINE_VERSION = "1.0.0-beta";
export const EPHEMERIS_NAME = "astronomy-engine (VSOP87/ELP2000)";
export const EPHEMERIS_VERSION = "2.1.19";
export const EPHEMERIS_LICENSE = "MIT";

export interface ZodiacMeta {
  index: number;
  th: string;
  short_th: string;
  en: string;
  symbol: string;
  element_th: string;
  element_en: string;
  ruler: PlanetCode;
  /** Standard Thai Anto-nati (อันโตนาทีสามัญ) rising duration in minutes (sums to 1440 = 24h) */
  antonati_min: number;
}

export const ZODIAC_SIGNS_META: ZodiacMeta[] = [
  { index: 0, th: "เมษ", short_th: "มษ", en: "Aries", symbol: "♈", element_th: "ไฟ", element_en: "Fire", ruler: "mars", antonati_min: 96 },
  { index: 1, th: "พฤษภ", short_th: "พภ", en: "Taurus", symbol: "♉", element_th: "ดิน", element_en: "Earth", ruler: "venus", antonati_min: 112 },
  { index: 2, th: "มิถุน", short_th: "มถ", en: "Gemini", symbol: "♊", element_th: "ลม", element_en: "Air", ruler: "mercury", antonati_min: 128 },
  { index: 3, th: "กรกฎ", short_th: "กฏ", en: "Cancer", symbol: "♋", element_th: "น้ำ", element_en: "Water", ruler: "moon", antonati_min: 144 },
  { index: 4, th: "สิงห์", short_th: "สห", en: "Leo", symbol: "♌", element_th: "ไฟ", element_en: "Fire", ruler: "sun", antonati_min: 128 },
  { index: 5, th: "กันย์", short_th: "กน", en: "Virgo", symbol: "♍", element_th: "ดิน", element_en: "Earth", ruler: "mercury", antonati_min: 112 },
  { index: 6, th: "ตุลย์", short_th: "ตล", en: "Libra", symbol: "♎", element_th: "ลม", element_en: "Air", ruler: "venus", antonati_min: 96 },
  { index: 7, th: "พิจิก", short_th: "พจ", en: "Scorpio", symbol: "♏", element_th: "น้ำ", element_en: "Water", ruler: "mars", antonati_min: 112 },
  { index: 8, th: "ธนู", short_th: "ธน", en: "Sagittarius", symbol: "♐", element_th: "ไฟ", element_en: "Fire", ruler: "jupiter", antonati_min: 128 },
  { index: 9, th: "มังกร", short_th: "มก", en: "Capricorn", symbol: "♑", element_th: "ดิน", element_en: "Earth", ruler: "saturn", antonati_min: 144 },
  { index: 10, th: "กุมภ์", short_th: "กภ", en: "Aquarius", symbol: "♒", element_th: "ลม", element_en: "Air", ruler: "rahu", antonati_min: 128 },
  { index: 11, th: "มีน", short_th: "มน", en: "Pisces", symbol: "♓", element_th: "น้ำ", element_en: "Water", ruler: "jupiter", antonati_min: 112 },
];

export const HOUSES_META = [
  { number: 1, th: "ตนุ", en: "Tanu (Self)" },
  { number: 2, th: "กดุมพะ", en: "Kadumpha (Wealth)" },
  { number: 3, th: "สหัชชะ", en: "Sahatcha (Siblings)" },
  { number: 4, th: "พันธุ", en: "Phanthu (Home)" },
  { number: 5, th: "ปุตตะ", en: "Putta (Children)" },
  { number: 6, th: "อริ", en: "Ari (Obstacles)" },
  { number: 7, th: "ปัตนิ", en: "Patni (Partner)" },
  { number: 8, th: "มรณะ", en: "Marana (Transformation)" },
  { number: 9, th: "ศุภะ", en: "Supha (Fortune)" },
  { number: 10, th: "กัมมะ", en: "Kamma (Career)" },
  { number: 11, th: "ลาภะ", en: "Lapha (Gains)" },
  { number: 12, th: "วินาศ", en: "Winat (Hidden)" },
] as const;

export interface PlanetMeta {
  code: PlanetCode;
  thai_numeral: string;
  symbol: string;
  name_th: string;
  name_en: string;
  taksa_power: number; // กำลังพระเคราะห์ (มหาทักษา)
  color: string;
}

export const PLANETS_META: Record<PlanetCode, PlanetMeta> = {
  sun: { code: "sun", thai_numeral: "๑", symbol: "☉", name_th: "อาทิตย์", name_en: "Sun", taksa_power: 6, color: "#E87A5D" },
  moon: { code: "moon", thai_numeral: "๒", symbol: "☽", name_th: "จันทร์", name_en: "Moon", taksa_power: 15, color: "#F5E6A8" },
  mars: { code: "mars", thai_numeral: "๓", symbol: "♂", name_th: "อังคาร", name_en: "Mars", taksa_power: 8, color: "#F08CAE" },
  mercury: { code: "mercury", thai_numeral: "๔", symbol: "☿", name_th: "พุธ", name_en: "Mercury", taksa_power: 17, color: "#6FD195" },
  jupiter: { code: "jupiter", thai_numeral: "๕", symbol: "♃", name_th: "พฤหัสบดี", name_en: "Jupiter", taksa_power: 19, color: "#F0A857" },
  venus: { code: "venus", thai_numeral: "๖", symbol: "♀", name_th: "ศุกร์", name_en: "Venus", taksa_power: 21, color: "#7CC4FA" },
  saturn: { code: "saturn", thai_numeral: "๗", symbol: "♄", name_th: "เสาร์", name_en: "Saturn", taksa_power: 10, color: "#B595F5" },
  rahu: { code: "rahu", thai_numeral: "๘", symbol: "☊", name_th: "ราหู", name_en: "Rahu (N. Node)", taksa_power: 12, color: "#A0A8B8" },
  ketu: { code: "ketu", thai_numeral: "๙", symbol: "☋", name_th: "เกตุ", name_en: "Ketu", taksa_power: 9, color: "#D6B66C" },
  uranus: { code: "uranus", thai_numeral: "๐", symbol: "♅", name_th: "มฤตยู", name_en: "Uranus", taksa_power: 0, color: "#7EE0E0" },
  neptune: { code: "neptune", thai_numeral: "น", symbol: "♆", name_th: "เนปจูน", name_en: "Neptune", taksa_power: 0, color: "#80A4FF" },
  pluto: { code: "pluto", thai_numeral: "พ", symbol: "♇", name_th: "พลูโต", name_en: "Pluto", taksa_power: 0, color: "#D194B8" },
};

export const PLANET_SETS: Record<"thai_traditional_10" | "vedic_9" | "extended_12", PlanetCode[]> = {
  thai_traditional_10: ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu", "uranus"],
  vedic_9: ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"],
  extended_12: ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu", "uranus", "neptune", "pluto"],
};

export const ROEK_CYCLE = [
  "ทลิทโท",
  "มหัทธโน",
  "โจโร",
  "ภูมิปาโล",
  "เทศาตรี",
  "เทวี",
  "เพชฌฆาต",
  "ราชา",
  "สมโณ",
] as const;

export const NAKSHATRAS: Array<{ index: number; th: string; en: string; lord: PlanetCode; roek_th: string }> = [
  { index: 0, th: "อัศวินี", en: "Ashwini", lord: "ketu", roek_th: ROEK_CYCLE[0] },
  { index: 1, th: "ภรณี", en: "Bharani", lord: "venus", roek_th: ROEK_CYCLE[1] },
  { index: 2, th: "กฤตติกา", en: "Krittika", lord: "sun", roek_th: ROEK_CYCLE[2] },
  { index: 3, th: "โรหิณี", en: "Rohini", lord: "moon", roek_th: ROEK_CYCLE[3] },
  { index: 4, th: "มฤคศิระ", en: "Mrigashira", lord: "mars", roek_th: ROEK_CYCLE[4] },
  { index: 5, th: "อารทรา", en: "Ardra", lord: "rahu", roek_th: ROEK_CYCLE[5] },
  { index: 6, th: "ปุนัพสุ", en: "Punarvasu", lord: "jupiter", roek_th: ROEK_CYCLE[6] },
  { index: 7, th: "ปุษยะ", en: "Pushya", lord: "saturn", roek_th: ROEK_CYCLE[7] },
  { index: 8, th: "อาศเลษา", en: "Ashlesha", lord: "mercury", roek_th: ROEK_CYCLE[8] },
  { index: 9, th: "มาฆะ", en: "Magha", lord: "ketu", roek_th: ROEK_CYCLE[0] },
  { index: 10, th: "ปุรพผลคุณี", en: "Purva Phalguni", lord: "venus", roek_th: ROEK_CYCLE[1] },
  { index: 11, th: "อุตรผลคุณี", en: "Uttara Phalguni", lord: "sun", roek_th: ROEK_CYCLE[2] },
  { index: 12, th: "หัสตะ", en: "Hasta", lord: "moon", roek_th: ROEK_CYCLE[3] },
  { index: 13, th: "จิตรา", en: "Chitra", lord: "mars", roek_th: ROEK_CYCLE[4] },
  { index: 14, th: "สวาติ", en: "Swati", lord: "rahu", roek_th: ROEK_CYCLE[5] },
  { index: 15, th: "วิสาขะ", en: "Vishakha", lord: "jupiter", roek_th: ROEK_CYCLE[6] },
  { index: 16, th: "อนุราธะ", en: "Anuradha", lord: "saturn", roek_th: ROEK_CYCLE[7] },
  { index: 17, th: "เชษฐา", en: "Jyeshtha", lord: "mercury", roek_th: ROEK_CYCLE[8] },
  { index: 18, th: "มูละ", en: "Mula", lord: "ketu", roek_th: ROEK_CYCLE[0] },
  { index: 19, th: "ปุรพษาฒ", en: "Purva Ashadha", lord: "venus", roek_th: ROEK_CYCLE[1] },
  { index: 20, th: "อุตราษาฒ", en: "Uttara Ashadha", lord: "sun", roek_th: ROEK_CYCLE[2] },
  { index: 21, th: "ศรวณะ", en: "Shravana", lord: "moon", roek_th: ROEK_CYCLE[3] },
  { index: 22, th: "ธนิษฐะ", en: "Dhanishta", lord: "mars", roek_th: ROEK_CYCLE[4] },
  { index: 23, th: "ศตภิษัช", en: "Shatabhisha", lord: "rahu", roek_th: ROEK_CYCLE[5] },
  { index: 24, th: "ปุรพภัทรบท", en: "Purva Bhadrapada", lord: "jupiter", roek_th: ROEK_CYCLE[6] },
  { index: 25, th: "อุตรภัทรบท", en: "Uttara Bhadrapada", lord: "saturn", roek_th: ROEK_CYCLE[7] },
  { index: 26, th: "เรวดี", en: "Revati", lord: "mercury", roek_th: ROEK_CYCLE[8] },
];

export interface LocationPreset {
  id: string;
  country: string;
  province: string;
  district?: string;
  label_th: string;
  label_en: string;
  latitude: number;
  longitude: number;
  iana_timezone: string;
}

export const LOCATION_PRESETS: LocationPreset[] = [
  { id: "bkk", country: "Thailand", province: "กรุงเทพมหานคร", district: "พระนคร", label_th: "กรุงเทพมหานคร (พระนคร)", label_en: "Bangkok, Thailand", latitude: 13.7563, longitude: 100.5018, iana_timezone: "Asia/Bangkok" },
  { id: "cnx", country: "Thailand", province: "เชียงใหม่", district: "เมืองเชียงใหม่", label_th: "เชียงใหม่", label_en: "Chiang Mai, Thailand", latitude: 18.7883, longitude: 98.9853, iana_timezone: "Asia/Bangkok" },
  { id: "cei", country: "Thailand", province: "เชียงราย", district: "เมืองเชียงราย", label_th: "เชียงราย", label_en: "Chiang Rai, Thailand", latitude: 19.9105, longitude: 99.8406, iana_timezone: "Asia/Bangkok" },
  { id: "kkc", country: "Thailand", province: "ขอนแก่น", district: "เมืองขอนแก่น", label_th: "ขอนแก่น", label_en: "Khon Kaen, Thailand", latitude: 16.4419, longitude: 102.836, iana_timezone: "Asia/Bangkok" },
  { id: "nma", country: "Thailand", province: "นครราชสีมา", district: "เมืองนครราชสีมา", label_th: "นครราชสีมา", label_en: "Nakhon Ratchasima, Thailand", latitude: 14.9799, longitude: 102.0978, iana_timezone: "Asia/Bangkok" },
  { id: "ubp", country: "Thailand", province: "อุบลราชธานี", district: "เมืองอุบลราชธานี", label_th: "อุบลราชธานี", label_en: "Ubon Ratchathani, Thailand", latitude: 15.2287, longitude: 104.8567, iana_timezone: "Asia/Bangkok" },
  { id: "uth", country: "Thailand", province: "อุดรธานี", district: "เมืองอุดรธานี", label_th: "อุดรธานี", label_en: "Udon Thani, Thailand", latitude: 17.4138, longitude: 102.7872, iana_timezone: "Asia/Bangkok" },
  { id: "cbi", country: "Thailand", province: "ชลบุรี", district: "เมืองชลบุรี", label_th: "ชลบุรี", label_en: "Chonburi, Thailand", latitude: 13.3611, longitude: 100.9847, iana_timezone: "Asia/Bangkok" },
  { id: "ryg", country: "Thailand", province: "ระยอง", district: "เมืองระยอง", label_th: "ระยอง", label_en: "Rayong, Thailand", latitude: 12.6833, longitude: 101.2374, iana_timezone: "Asia/Bangkok" },
  { id: "aya", country: "Thailand", province: "พระนครศรีอยุธยา", district: "พระนครศรีอยุธยา", label_th: "พระนครศรีอยุธยา", label_en: "Ayutthaya, Thailand", latitude: 14.3692, longitude: 100.5877, iana_timezone: "Asia/Bangkok" },
  { id: "npt", country: "Thailand", province: "นครปฐม", district: "เมืองนครปฐม", label_th: "นครปฐม", label_en: "Nakhon Pathom, Thailand", latitude: 13.8196, longitude: 100.0622, iana_timezone: "Asia/Bangkok" },
  { id: "hkt", country: "Thailand", province: "ภูเก็ต", district: "เมืองภูเก็ต", label_th: "ภูเก็ต", label_en: "Phuket, Thailand", latitude: 7.8804, longitude: 98.3923, iana_timezone: "Asia/Bangkok" },
  { id: "hdy", country: "Thailand", province: "สงขลา", district: "หาดใหญ่", label_th: "สงขลา (หาดใหญ่)", label_en: "Hat Yai, Songkhla", latitude: 7.0086, longitude: 100.4747, iana_timezone: "Asia/Bangkok" },
  { id: "urt", country: "Thailand", province: "สุราษฎร์ธานี", district: "เมืองสุราษฎร์ธานี", label_th: "สุราษฎร์ธานี", label_en: "Surat Thani, Thailand", latitude: 9.1382, longitude: 99.3217, iana_timezone: "Asia/Bangkok" },
  { id: "nrt", country: "Thailand", province: "นราธิวาส", district: "เมืองนราธิวาส", label_th: "นราธิวาส", label_en: "Narathiwat, Thailand", latitude: 6.4255, longitude: 101.8253, iana_timezone: "Asia/Bangkok" },
  { id: "lon", country: "United Kingdom", province: "London", label_th: "ลอนดอน, สหราชอาณาจักร", label_en: "London, UK", latitude: 51.5074, longitude: -0.1278, iana_timezone: "Europe/London" },
  { id: "nyc", country: "United States", province: "New York", label_th: "นิวยอร์ก, สหรัฐอเมริกา", label_en: "New York, USA", latitude: 40.7128, longitude: -74.006, iana_timezone: "America/New_York" },
  { id: "lax", country: "United States", province: "California", label_th: "ลอสแอนเจลิส, สหรัฐอเมริกา", label_en: "Los Angeles, USA", latitude: 34.0522, longitude: -118.2437, iana_timezone: "America/Los_Angeles" },
  { id: "tyo", country: "Japan", province: "Tokyo", label_th: "โตเกียว, ญี่ปุ่น", label_en: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503, iana_timezone: "Asia/Tokyo" },
  { id: "sin", country: "Singapore", province: "Singapore", label_th: "สิงคโปร์", label_en: "Singapore", latitude: 1.3521, longitude: 103.8198, iana_timezone: "Asia/Singapore" },
  { id: "syd", country: "Australia", province: "NSW", label_th: "ซิดนีย์, ออสเตรเลีย", label_en: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093, iana_timezone: "Australia/Sydney" },
  { id: "ber", country: "Germany", province: "Berlin", label_th: "เบอร์ลิน, เยอรมนี", label_en: "Berlin, Germany", latitude: 52.52, longitude: 13.405, iana_timezone: "Europe/Berlin" },
];

export const DEFAULT_CONFIG = {
  method: "nirayana" as const,
  ayanamsa: "lahiri" as const,
  ascendant_method: "astronomical_sidereal" as const,
  house_system: "whole_sign" as const,
  planet_set: "thai_traditional_10" as const,
  ketu_mode: "south_node" as const,
  node_mode: "mean" as const,
  wednesday_night_rahu: true,
};
