import { BLOCKS, type BlockValue } from "@/lib/blocks";

// Canonical list of schools in Surajpur district, one entry per real school,
// each mapped to its true block. Curated from the free-text `User.school`
// values students had typed (thousands of spellings collapsing to a few
// hundred schools), de-duplicated into a single uniform spelling so the same
// school is never split across variants in the classroom log or analytics.
//
// `hi` is the official Hindi name (what gets stored in User.school); `en` is
// the English label shown when the UI is in English. Students whose school is
// missing can still type it in a free-text box (the "not listed" option), so
// this list does not need to be exhaustive — extend it as gaps surface.

export interface School {
  block: BlockValue;
  /** Canonical Hindi name — this is the value stored in User.school. */
  hi: string;
  /** English label shown when the UI locale is English. */
  en: string;
}

// Helpers to keep the entries terse and the spelling uniform.
const HSS = (p: string) => `शासकीय उच्चतर माध्यमिक विद्यालय, ${p}`;
const HIGH = (p: string) => `शासकीय हाई स्कूल, ${p}`;
const BOYS = (p: string) => `शासकीय बालक उच्चतर माध्यमिक विद्यालय, ${p}`;
const GIRLS = (p: string) => `शासकीय कन्या उच्चतर माध्यमिक विद्यालय, ${p}`;
const SAGES = (p: string) => `स्वामी आत्मानंद उत्कृष्ट अंग्रेजी माध्यम विद्यालय, ${p}`;
const SAGES_HI = (p: string) => `स्वामी आत्मानंद उत्कृष्ट हिंदी माध्यम विद्यालय, ${p}`;
const PMSHRI = (p: string) => `पीएम श्री स्वामी आत्मानंद उत्कृष्ट विद्यालय, ${p}`;
const TWD = (p: string) => `शासकीय (आ.जा.क.) उच्चतर माध्यमिक विद्यालय, ${p}`;

export const SCHOOLS: School[] = [
  // ── सूरजपुर / Surajpur ───────────────────────────────────────────────
  { block: "सूरजपुर", hi: GIRLS("सूरजपुर"), en: "Govt. Girls HSS Surajpur" },
  { block: "सूरजपुर", hi: "शासकीय कन्या शिक्षा परिसर, सूरजपुर", en: "Govt. Kanya Shiksha Parisar, Surajpur" },
  { block: "सूरजपुर", hi: GIRLS("बिश्रामपुर"), en: "Govt. Girls HSS Bishrampur" },
  { block: "सूरजपुर", hi: HSS("लटोरी"), en: "Govt. HSS Latori" },
  { block: "सूरजपुर", hi: HSS("सिल्फिली"), en: "Govt. HSS Silphili" },
  { block: "सूरजपुर", hi: HSS("डेडरी"), en: "Govt. HSS Dedari" },
  { block: "सूरजपुर", hi: HSS("करंजी"), en: "Govt. HSS Karanji" },
  { block: "सूरजपुर", hi: HSS("कारवां"), en: "Govt. HSS Karwan" },
  { block: "सूरजपुर", hi: HSS("कल्याणपुर"), en: "Govt. HSS Kalyanpur" },
  { block: "सूरजपुर", hi: HSS("मजीरा"), en: "Govt. HSS Majeera" },
  { block: "सूरजपुर", hi: HSS("हरिपुर"), en: "Govt. HSS Haripur" },
  { block: "सूरजपुर", hi: HSS("गिरवरगंज"), en: "Govt. HSS Girwarganj" },
  { block: "सूरजपुर", hi: HSS("कैलाशपुर"), en: "Govt. HSS Kailashpur" },
  { block: "सूरजपुर", hi: HSS("कन्दरई"), en: "Govt. HSS Kandrai" },
  { block: "सूरजपुर", hi: HSS("रामनगर"), en: "Govt. HSS Ramnagar" },
  { block: "सूरजपुर", hi: TWD("जयनगर"), en: "Govt. (TWD) HSS Jainagar" },
  { block: "सूरजपुर", hi: HIGH("अखोराकला"), en: "Govt. High School Akhorakala" },
  { block: "सूरजपुर", hi: HIGH("पसला"), en: "Govt. High School Pasla" },
  { block: "सूरजपुर", hi: HIGH("पोंडी"), en: "Govt. High School Pondi" },
  { block: "सूरजपुर", hi: HIGH("लांची"), en: "Govt. High School Lanchi" },
  { block: "सूरजपुर", hi: HIGH("मझापारा जमदेई"), en: "Govt. High School Majhapara Jamdei" },
  { block: "सूरजपुर", hi: HIGH("गंगापुर"), en: "Govt. High School Gangapur" },
  { block: "सूरजपुर", hi: HIGH("तीतरखांड"), en: "Govt. High School Titarkhand" },
  { block: "सूरजपुर", hi: HIGH("कुमडा कॉलरी"), en: "Govt. High School Kumda Colliery" },
  { block: "सूरजपुर", hi: HIGH("दतिमा"), en: "Govt. High School Datima" },
  { block: "सूरजपुर", hi: SAGES("केतका"), en: "SAGES Ketka" },
  { block: "सूरजपुर", hi: SAGES("बसदेई"), en: "SAGES Basdei" },
  { block: "सूरजपुर", hi: PMSHRI("नवापारा, सूरजपुर"), en: "PM SHRI SAGES Nawapara, Surajpur" },

  // ── भैयाथान / Bhaiyathan ─────────────────────────────────────────────
  { block: "भैयाथान", hi: HSS("भैयाथान"), en: "Govt. HSS Bhaiyathan" },
  { block: "भैयाथान", hi: GIRLS("भटगांव"), en: "Govt. Girls HSS Bhatgaon" },
  { block: "भैयाथान", hi: GIRLS("अघिना (सलका)"), en: "Govt. Girls HSS Aghina (Salka)" },
  { block: "भैयाथान", hi: HSS("गंगोटी"), en: "Govt. HSS Gangouti" },
  { block: "भैयाथान", hi: HSS("सिरसी"), en: "Govt. HSS Sirsi" },
  { block: "भैयाथान", hi: HSS("बतरा"), en: "Govt. HSS Batra" },
  { block: "भैयाथान", hi: HSS("दरीपारा"), en: "Govt. HSS Darripara" },
  { block: "भैयाथान", hi: HSS("चंद्रमेधा"), en: "Govt. HSS Chandramedha" },
  { block: "भैयाथान", hi: HSS("शिवप्रसादनगर"), en: "Govt. HSS Shivprasadnagar" },
  { block: "भैयाथान", hi: HSS("बड़सरा"), en: "Govt. HSS Badsara" },
  { block: "भैयाथान", hi: HSS("बंजा"), en: "Govt. HSS Banja" },
  { block: "भैयाथान", hi: HIGH("कासकेला"), en: "Govt. High School Kaskela" },
  { block: "भैयाथान", hi: HIGH("खोपा"), en: "Govt. High School Khopa" },
  { block: "भैयाथान", hi: HIGH("अनरोखा"), en: "Govt. High School Anrokha" },
  { block: "भैयाथान", hi: HIGH("लक्ष्मीपुर"), en: "Govt. High School Laxmipur" },
  { block: "भैयाथान", hi: HIGH("राई"), en: "Govt. High School Rai" },
  { block: "भैयाथान", hi: HIGH("रजबहर"), en: "Govt. High School Rajbahar" },
  { block: "भैयाथान", hi: PMSHRI("बतरा"), en: "PM SHRI SAGES Batra" },
  { block: "भैयाथान", hi: SAGES("भैयाथान"), en: "SAGES Bhaiyathan" },

  // ── प्रतापपुर / Pratappur ────────────────────────────────────────────
  { block: "प्रतापपुर", hi: GIRLS("प्रतापपुर"), en: "Govt. Girls HSS Pratappur" },
  { block: "प्रतापपुर", hi: BOYS("प्रतापपुर"), en: "Govt. Boys HSS Pratappur" },
  { block: "प्रतापपुर", hi: HSS("करसी"), en: "Govt. HSS Karsi" },
  { block: "प्रतापपुर", hi: HSS("केवरा"), en: "Govt. HSS Kewra" },
  { block: "प्रतापपुर", hi: HSS("लोलकी"), en: "Govt. HSS Lolki" },
  { block: "प्रतापपुर", hi: HSS("पंछीडांड"), en: "Govt. HSS Panchhidand" },
  { block: "प्रतापपुर", hi: HSS("गोविंदपुर"), en: "Govt. HSS Govindpur" },
  { block: "प्रतापपुर", hi: HSS("धरमपुर"), en: "Govt. HSS Dharampur" },
  { block: "प्रतापपुर", hi: HSS("श्यामनगर"), en: "Govt. HSS Shyamnagar" },
  { block: "प्रतापपुर", hi: HSS("कोटेया"), en: "Govt. HSS Koteya" },
  { block: "प्रतापपुर", hi: HSS("खड़गवां कला"), en: "Govt. HSS Khadgawankala" },
  { block: "प्रतापपुर", hi: HSS("सिलौटा"), en: "Govt. HSS Silouta" },
  { block: "प्रतापपुर", hi: HSS("रामकोला"), en: "Govt. HSS Ramkola" },
  { block: "प्रतापपुर", hi: HSS("दरहोरा"), en: "Govt. HSS Darhora" },
  { block: "प्रतापपुर", hi: HSS("गोवर्धनपुर"), en: "Govt. HSS Govardhanpur" },
  { block: "प्रतापपुर", hi: HSS("सरहरी"), en: "Govt. HSS Sarhari" },
  { block: "प्रतापपुर", hi: HSS("बोझा"), en: "Govt. HSS Bojha" },
  { block: "प्रतापपुर", hi: HSS("सोनगरा"), en: "Govt. HSS Songara" },
  { block: "प्रतापपुर", hi: HSS("दुरती"), en: "Govt. HSS Durti" },
  { block: "प्रतापपुर", hi: HSS("जरही"), en: "Govt. HSS Jarhi" },
  { block: "प्रतापपुर", hi: HSS("हरिहरपुर"), en: "Govt. HSS Hariharpur" },
  { block: "प्रतापपुर", hi: HIGH("जजावल"), en: "Govt. High School Jajawal" },
  { block: "प्रतापपुर", hi: HIGH("मानपुर"), en: "Govt. High School Manpur" },
  { block: "प्रतापपुर", hi: HIGH("मायापुर"), en: "Govt. High School Mayapur" },
  { block: "प्रतापपुर", hi: HIGH("बैकोना"), en: "Govt. High School Baikona" },
  { block: "प्रतापपुर", hi: HIGH("बागरा"), en: "Govt. High School Bagra" },
  { block: "प्रतापपुर", hi: HIGH("डांडकरवां"), en: "Govt. High School Dandkarwan" },
  { block: "प्रतापपुर", hi: HIGH("गणेशपुर"), en: "Govt. High School Ganeshpur" },
  { block: "प्रतापपुर", hi: TWD("भरदा"), en: "Govt. (TWD) High School Bharda" },
  { block: "प्रतापपुर", hi: SAGES("दांडकरवां"), en: "SAGES Dandkarwan" },
  { block: "प्रतापपुर", hi: SAGES("प्रतापपुर"), en: "SAGES Pratappur" },
  { block: "प्रतापपुर", hi: SAGES_HI("जरही"), en: "SAGES (Hindi) Jarhi" },

  // ── ओड़गी / Odgi ─────────────────────────────────────────────────────
  { block: "ओड़गी", hi: PMSHRI("ओडगी"), en: "PM SHRI SAGES Odgi" },
  { block: "ओड़गी", hi: HSS("चेंद्रा"), en: "Govt. HSS Chendra" },
  { block: "ओड़गी", hi: SAGES("चेंद्रा"), en: "SAGES Chendra" },
  { block: "ओड़गी", hi: HSS("धरसेडी"), en: "Govt. HSS Dharsedi" },
  { block: "ओड़गी", hi: HSS("दवना"), en: "Govt. HSS Davna" },
  { block: "ओड़गी", hi: BOYS("बिहारपुर"), en: "Govt. Boys HSS Biharpur" },
  { block: "ओड़गी", hi: SAGES("बिहारपुर"), en: "SAGES Biharpur" },
  { block: "ओड़गी", hi: HSS("लांजित"), en: "Govt. HSS Lanjit" },
  { block: "ओड़गी", hi: HSS("मोहरसोप"), en: "Govt. HSS Moharsop" },
  { block: "ओड़गी", hi: HSS("खोंड"), en: "Govt. HSS Khond" },
  { block: "ओड़गी", hi: HIGH("धूर"), en: "Govt. High School Dhoor" },
  { block: "ओड़गी", hi: HIGH("ठाढपाथर"), en: "Govt. High School Tharpathar" },
  { block: "ओड़गी", hi: HIGH("रैसरा"), en: "Govt. High School Raisra" },
  { block: "ओड़गी", hi: HIGH("महुली"), en: "Govt. High School Mahuli" },
  { block: "ओड़गी", hi: HIGH("छतरंग"), en: "Govt. High School Chhatrang" },

  // ── प्रेमनगर / Premnagar ─────────────────────────────────────────────
  { block: "प्रेमनगर", hi: BOYS("प्रेमनगर"), en: "Govt. Boys HSS Premnagar" },
  { block: "प्रेमनगर", hi: GIRLS("प्रेमनगर"), en: "Govt. Girls HSS Premnagar" },
  { block: "प्रेमनगर", hi: PMSHRI("प्रेमनगर"), en: "PM SHRI SAGES Premnagar" },
  { block: "प्रेमनगर", hi: HSS("चंदननगर"), en: "Govt. HSS Chandannagar" },
  { block: "प्रेमनगर", hi: HSS("भगवानपुर"), en: "Govt. HSS Bhagwanpur" },
  { block: "प्रेमनगर", hi: HSS("बकालो"), en: "Govt. HSS Bakalo" },
  { block: "प्रेमनगर", hi: HSS("सलका"), en: "Govt. HSS Salka" },
  { block: "प्रेमनगर", hi: HSS("महंगई"), en: "Govt. HSS Mahgai" },
  { block: "प्रेमनगर", hi: HSS("नवापारा कला"), en: "Govt. HSS Nawaparakala" },
  { block: "प्रेमनगर", hi: HSS("तारा"), en: "Govt. HSS Tara" },
  { block: "प्रेमनगर", hi: SAGES_HI("उमेश्वरपुर"), en: "SAGES (Hindi) Umeshwarpur" },
  { block: "प्रेमनगर", hi: HIGH("लक्ष्मणपुर"), en: "Govt. High School Laxmanpur" },
  { block: "प्रेमनगर", hi: HIGH("वृंदावन"), en: "Govt. High School Vrindavan" },
  { block: "प्रेमनगर", hi: HIGH("महेशपुर"), en: "Govt. High School Maheshpur" },

  // ── रामानुजनगर / Ramanujnagar ────────────────────────────────────────
  { block: "रामानुजनगर", hi: BOYS("रामानुजनगर"), en: "Govt. Boys HSS Ramanujnagar" },
  { block: "रामानुजनगर", hi: GIRLS("रामानुजनगर"), en: "Govt. Girls HSS Ramanujnagar" },
  { block: "रामानुजनगर", hi: PMSHRI("रामानुजनगर"), en: "PM SHRI SAGES Ramanujnagar" },
  { block: "रामानुजनगर", hi: HSS("भुवनेश्वरपुर"), en: "Govt. HSS Bhuwneshwarpur" },
  { block: "रामानुजनगर", hi: HSS("सुरता"), en: "Govt. HSS Surta" },
  { block: "रामानुजनगर", hi: HSS("अर्जुनपुर"), en: "Govt. HSS Arjunpur" },
  { block: "रामानुजनगर", hi: HSS("पतरापाली"), en: "Govt. HSS Patrapali" },
  { block: "रामानुजनगर", hi: HSS("मदनपुर"), en: "Govt. HSS Madanpur" },
  { block: "रामानुजनगर", hi: HSS("सोनपुर"), en: "Govt. HSS Sonpur" },
  { block: "रामानुजनगर", hi: HSS("उमापुर"), en: "Govt. HSS Umapur" },
  { block: "रामानुजनगर", hi: HSS("परशुरामपुर"), en: "Govt. HSS Parshurampur" },
  { block: "रामानुजनगर", hi: HSS("देवनगर"), en: "Govt. HSS Devnagar" },
  { block: "रामानुजनगर", hi: HSS("अगस्तपुर"), en: "Govt. HSS Augustpur" },
  { block: "रामानुजनगर", hi: HIGH("पोंडी"), en: "Govt. High School Pondi" },
  { block: "रामानुजनगर", hi: HIGH("पटना"), en: "Govt. High School Patna" },
  { block: "रामानुजनगर", hi: HIGH("आमगांव"), en: "Govt. High School Aamgaon" },
  { block: "रामानुजनगर", hi: HIGH("रामेश्वरम"), en: "Govt. High School Rameshwaram" },
  { block: "रामानुजनगर", hi: HIGH("सुमेरपुर"), en: "Govt. High School Sumerpur" },
  { block: "रामानुजनगर", hi: "दिव्य हाई स्कूल, बरबसपुर", en: "Divya High School Barbaspur" },
  { block: "रामानुजनगर", hi: SAGES("भुवनेश्वरपुर"), en: "SAGES Bhuwaneshwarpur" },
];

const BLOCK_ORDER = new Map(BLOCKS.map((b, i) => [b.value, i]));

/** Schools in a block, sorted for display in the chosen locale. */
export function schoolsForBlock(block: string | null | undefined, locale: "hi" | "en"): School[] {
  if (!block) return [];
  return SCHOOLS.filter((s) => s.block === block).sort((a, b) =>
    (locale === "en" ? a.en.localeCompare(b.en) : a.hi.localeCompare(b.hi, "hi"))
  );
}

/** True if `value` is one of the canonical school names. */
export function isCanonicalSchool(value: string | null | undefined): boolean {
  return !!value && SCHOOLS.some((s) => s.hi === value);
}

export function schoolLabel(value: string | null | undefined, locale: "hi" | "en"): string {
  if (!value) return "—";
  const school = SCHOOLS.find((s) => s.hi === value);
  if (!school) return value; // free-text ("not listed") school — show as typed
  return locale === "en" ? school.en : school.hi;
}

export { BLOCK_ORDER };
