/**
 * One-time cleanup: map students' free-text `User.school` values onto the
 * canonical school names in src/lib/schools.ts.
 *
 *   npx tsx scripts/canonicalize-schools.ts            # dry run (default) — changes nothing
 *   npx tsx scripts/canonicalize-schools.ts --selftest # run the built-in matcher tests
 *   npx tsx scripts/canonicalize-schools.ts --apply    # actually update the database
 *
 * The matcher is deliberately conservative: it only rewrites a value when it
 * can confidently identify the school (by place name + school type + block).
 * Anything ambiguous or unrecognised (typos with no clear place, student
 * names, emails, numbers) is LEFT AS-IS — it is never merged into the wrong
 * school. Run the dry run first and read the report before using --apply.
 */
import { PrismaClient } from "@prisma/client";
import { SCHOOLS } from "../src/lib/schools";
import { BLOCKS, normalizeBlock, inferBlockFromText, type BlockValue } from "../src/lib/blocks";

type Category = "GIRLS" | "BOYS" | "HSS" | "HIGH" | "SAGES" | "PMSHRI" | "TWD" | "SPECIAL";

interface Canon {
  hi: string;
  en: string;
  block: BlockValue;
  category: Category;
  keyEn: string; // normalised English place
  keyHi: string; // normalised Hindi place
  special?: string; // extra keyword for special schools (e.g. kanyashikshaparisar)
}

// ── normalisation helpers ────────────────────────────────────────────────
const normLatin = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const normHi = (s: string) =>
  s.normalize("NFC").replace(/़/g, "").replace(/[^\u0900-\u097F]/g, "");

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
  return d[m][n];
}

/** Fuzzy place equality: exact, containment, or small edit distance. */
function placeMatches(raw: string, key: string): boolean {
  if (!raw || !key || raw.length < 3 || key.length < 3) return false;
  if (raw === key) return true;
  if (raw.length >= 4 && key.length >= 4 && (raw.includes(key) || key.includes(raw))) return true;
  const dist = levenshtein(raw, key);
  const tol = Math.max(1, Math.floor(Math.min(raw.length, key.length) * 0.2));
  return dist <= tol;
}

// ── parse the canonical list into match metadata ─────────────────────────
function buildCanon(): Canon[] {
  return SCHOOLS.map((s): Canon => {
    let category: Category = "HSS";
    let placeEn = s.en;
    let special: string | undefined;

    if (/Kanya Shiksha Parisar/i.test(s.en)) {
      category = "SPECIAL";
      special = "kanyashikshaparisar";
      placeEn = "Surajpur";
    } else if (/^Divya High School /.test(s.en)) {
      category = "HIGH";
      placeEn = s.en.replace(/^Divya High School /, "");
    } else if (/Girls HSS /.test(s.en)) {
      category = "GIRLS";
      placeEn = s.en.split("Girls HSS ")[1];
    } else if (/Boys HSS /.test(s.en)) {
      category = "BOYS";
      placeEn = s.en.split("Boys HSS ")[1];
    } else if (/\(TWD\) /.test(s.en)) {
      category = "TWD";
      placeEn = s.en.split(/\(TWD\) (?:HSS|High School) /)[1];
    } else if (/^PM SHRI SAGES /.test(s.en)) {
      category = "PMSHRI";
      placeEn = s.en.replace(/^PM SHRI SAGES /, "");
    } else if (/^SAGES(?: \(Hindi\))? /.test(s.en)) {
      category = "SAGES";
      placeEn = s.en.replace(/^SAGES(?: \(Hindi\))? /, "");
    } else if (/High School /.test(s.en)) {
      category = "HIGH";
      placeEn = s.en.split("High School ")[1];
    } else if (/HSS /.test(s.en)) {
      category = "HSS";
      placeEn = s.en.split("HSS ")[1];
    }

    // Hindi place = everything after the template's first ", "
    const comma = s.hi.indexOf(", ");
    const placeHi = comma >= 0 ? s.hi.slice(comma + 2) : s.hi;

    return {
      hi: s.hi,
      en: s.en,
      block: s.block,
      category,
      keyEn: extractPlaceEn(placeEn),
      keyHi: extractPlaceHi(placeHi),
      special,
    };
  });
}

// ── detect category + place from a raw student-typed string ──────────────
function detectCategory(raw: string): Category {
  const s = raw.toLowerCase();
  if (/shiksha\s*paris|शिक्षा\s*परिसर/.test(s)) return "SPECIAL";
  // "G.G.H" / "GGHSS" encodes Girls; "G.B.H" / "GBHSS" encodes Boys.
  if (/\bgirls?\b|कन्या|g\W*g\W*h/.test(s)) return "GIRLS";
  if (/\bboys?\b|बालक|g\W*b\W*h/.test(s)) return "BOYS";
  if (/\bpm\b|pm\s*sh|पीएम\s*श्री|पी\s*एम\s*श्री/.test(s)) return "PMSHRI";
  if (/sages|sejes|seges|segas|sajes|sajas|segash|sagees|sejesh|sagesh|swami|atmanand|aatmanand|aatmand|आत्मानंद|स्वामी/.test(s)) return "SAGES";
  if (/\btwd\b|t\.?\s*w\.?\s*d|आ\.?\s*जा\.?\s*क/.test(s)) return "TWD";
  if ((/\bhigh\b/.test(s) && !/\bhigher\b|\bsecondary\b|\bsec\b|\bhss\b|\bh\.?s\.?s\b/.test(s)) ||
      (/हाई\s*स्कूल/.test(s) && !/माध्यमिक|उच्चतर|उच्च/.test(s))) return "HIGH";
  return "HSS";
}

// Exact-token stopwords (removed only when a whole token matches, so short
// tokens like "वि" never corrupt a place name like "गोविंदपुर").
const EN_STOP = new Set(
  (
    "govt government gov gove govet gort got gorment gorvment govrment goverment govrenment govtment govit gavt gobit govh gorvt gov.t govet " +
    "the post tahsil teh jila dist distt district cg cgc chhattisgarh chhatisgarh chhatissgarh chatting " +
    "higher high hight higt hig hr her hair hiar hayar haigh haight haiyr hayer hiher hingher highest haier heigher hieght haaer hiegr highar hingh hai haight haigher higt " +
    "secondary secondry seccendry secondari secendary secendery secandry sacendry sacndry sacandry seccrndry seccandry secndery secendry secondery secundary secontry security sec se ser sce scc senior sen secoundary sacadari secoundri secandary " +
    "school schooi scool schhol skool schol iskool scholl shcool scoll sch scl skul scood schoo schools skoll sckool school scool shcool scools schhol " +
    "boys boy girls girl gril grils girks kanya balak bala balika " +
    "hss ghss gghss gbhss ghhs gdhss govhss hs hhs has hsc hsce shs ssh ss sss shss hsr hsec hsek ghsss gss hsss gbss gbhsss ghsh " +
    "shasakiy shasakiya shaskiy shaskiya shashkiy shahaki shakya shakey shaskey sala saskiy saskiya sasakiy shasakiye shaskiye sakiya sakiy shasikiy saskoy shakey shaskiy shaskiya shasakiy sasuke shskiy shaskiya " +
    "model utkrisht utkristh utkrist utkrusht utkarsh utkarist utkrsta excellent excellence exicellant exellent excelent exellant exe english engalish inglish midiyam mideam midium mediyam medium meadium hindi madhyam madhyamik madhyamic madvik madmik madhium madhayam madhya madrid madhyjarhi " +
    "swami swamia sawmi sawammi svami swati aatma atma aatmamnand aatmanand atmanand atmananda aatmanad atmanad atamanand aatamanand aatamnand atamanan atmanda atmand aatmand armand aabmnand aattmanand nand nath aatamand swamiaatmanand svamiaatma " +
    "sages sage sagas sagis seges segas sejes sejas sajes sajas segash sagees sejesh sagesh saesc segas sagah sajesh sajeh sageh saej saejs segas " +
    "pm p m shri shree sri shir sheeri shere sheri shiri sh si pmshri shri " +
    "twd t w d " +
    "vidyalay vidyalaya vidhyalay vidhyalaya vidhalya widyale widhaly vadhyalay vidayalay vidayaly vidyale vidyalaye vidhyal vidhyalaya vidyalay widhaly " +
    "no number roll class std of at in and for new near old ward colony collony colliery c e b a an " +
    "g h s"
  ).split(/\s+/).filter(Boolean)
);

const HI_STOP = new Set(
  (
    "शासकीय शासकिय शाशकीय शाशकिय शासकी शाकीय शाकिई शाकिय सकीय साशकिय साशकीय सस्कीय शाश्कीय शास्कीय शासिकीय शासककीय शासकिकीय शाकिकीय शाकिई शाश्किय शाकय " +
    "उच्चतर उच्चतम उच्चत्तर उच्च उच्तर उचतर उचातर अचतर उत्तर उप उच्च्तर उचचतर उच्चo उच्चम " +
    "माध्यमिक माध्मिक माधयमिक माध्यमीक माध्यमि माध्यम मादवीक मादविक माधविक माध्यमकि मध्य मध्यमिक माधमिक माध्यामिक मादमिक मधमिक मध्यमिक मादमिक " +
    "महाविद्यालय विद्यालय विधालय विद्यलय विदयालय विद्दालय विधयालय विघालय विघायल वीद्यालय विद्दयालय विधयाल विद्यालये विद्दालय विघयालय विधालय विदयाल विद्यालय वि " +
    "हाई हाइ हायर हाइस्कूल हेयरसेकेंडरी हाईसेकंडरी हायस्कूल हाईस्कूल " +
    "सेकंडरी सेकेंडरी सेकेण्डरी सेकन्डरी सेंकेडरी सेकेंड्री सेकेन्डरी सेकेंडरि सेकेडरी सेकंड्री सेकेंड सेकेंडरी सेंकेड्री सेकेंद्री सेकेंडिरी सेकेडंरी सेकेंडरी " +
    "स्कूल इस्कूल स्कैंडरी स्कंडरी सकूल इस्कुल इसकूल स्कुल " +
    "कन्या बालक बा बालिका कन्य " +
    "पीएम पी एम श्री श्रीमान स्वामी स्वामि आत्मानंद आत्मानद आत्मानन्द अत्मानंद आत्मा नंद स्वामिआत्मानंद आत्मानंदशासकीय " +
    "उत्कृष्ट उत्कृष्ठ उत्कृस्ट अंग्रेजी इंग्लिश हिंदी हिन्दी माध्यम मीडियम " +
    "शाला साला " +
    "आजाक आ जा क जनपद तहसील पोस्ट ग्राम जी डी डब्ल्यू मा उ से ऊ उच कीय बोर्ड शा सा हा ही वी बि डब्लू टी ता "
  ).split(/\s+/).map(normHi).filter(Boolean)
);

// Block-name variants (for trimming trailing/leading block qualifiers only).
const EN_BLOCK = (
  "surajpur soorajpur surajpura surjapur sarjapur " +
  "bhaiyathan bhaiyathana bhaiyathaan bhaiyatan bhaiythan bhiyathan bhaiyatha bhayathan baiyathan " +
  "pratappur prattapur pratapur partappur pratappura partapur pratappu " +
  "ramanujnagar ramanujanagar ramanujnager ramanujanager ramnujnagar ramanujangar ramanujnagr " +
  "odgi odagi oadgi odgee " +
  "premnagar premnager premngar premanagar preminger premnaga"
).split(/\s+/);
const HI_BLOCK = (
  "सूरजपुर सुरजपुर सूरजपूर भैयाथान भइयाथान भैयाथन भैयाथाना भयाथान प्रतापपुर प्रतापपूर रामानुजनगर रामानुजनागर रामनुजनगर ओडगी ओडागी प्रेमनगर प्रेमनागर"
).split(/\s+/).map(normHi);

const PLACE_ALIAS_EN: Record<string, string> = { rnagar: "ramanujnagar" };

function isBlockTokEn(t: string): boolean {
  return EN_BLOCK.some((a) => t === a || (t.length >= 5 && levenshtein(t, a) <= 2));
}
function isBlockTokHi(t: string): boolean {
  return HI_BLOCK.some((a) => t === a || (t.length >= 4 && levenshtein(t, a) <= 1));
}

function trimBlockEdges(toks: string[], isBlock: (t: string) => boolean): string[] {
  const out = [...toks];
  while (out.length > 1 && isBlock(out[out.length - 1])) out.pop();
  while (out.length > 1 && isBlock(out[0])) out.shift();
  return out;
}

function extractPlaceEn(raw: string): string {
  let toks = raw.toLowerCase().replace(/[^a-z]+/g, " ").trim().split(/\s+/).filter(Boolean);
  toks = toks.filter((t) => !EN_STOP.has(t));
  toks = trimBlockEdges(toks, isBlockTokEn);
  const key = normLatin(toks.join(""));
  return PLACE_ALIAS_EN[key] ?? key;
}
function extractPlaceHi(raw: string): string {
  let toks = raw.replace(/[^\u0900-\u097F\s]+/g, " ").trim().split(/\s+/).map(normHi).filter(Boolean);
  toks = toks.filter((t) => !HI_STOP.has(t));
  toks = trimBlockEdges(toks, isBlockTokHi);
  return toks.join("");
}

function categoryScore(rawCat: Category, c: Canon): number {
  if (rawCat === c.category) return 3;
  // A generic "HSS"/"HIGH" raw matches a plain Govt HSS/HIGH better than a
  // Boys/Girls/SAGES variant of the same place.
  if ((rawCat === "HSS" || rawCat === "HIGH") && (c.category === "HSS" || c.category === "HIGH")) return 2;
  // SAGES family: PM SHRI and SAGES are close.
  if ((rawCat === "SAGES" || rawCat === "PMSHRI") && (c.category === "SAGES" || c.category === "PMSHRI")) return 2;
  return 0;
}

interface MatchResult {
  canonical: Canon | null;
  reason: string;
}

function matchSchool(raw: string, userBlock: string | null, canon: Canon[]): MatchResult {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { canonical: null, reason: "empty" };
  if (/@/.test(trimmed) || /^[0-9+\s-]+$/.test(trimmed)) return { canonical: null, reason: "junk" };

  const hasDeva = /[\u0900-\u097F]/.test(trimmed);
  const rawCat = detectCategory(trimmed);

  // Special schools first (e.g. Kanya Shiksha Parisar).
  if (rawCat === "SPECIAL" || /shiksha\s*paris|शिक्षा\s*परिसर/i.test(trimmed)) {
    const sp = canon.find((c) => c.category === "SPECIAL");
    if (sp) return { canonical: sp, reason: "special" };
  }

  const place = hasDeva ? extractPlaceHi(trimmed) : extractPlaceEn(trimmed);
  if (place.length < 3) return { canonical: null, reason: `no place ("${place}")` };

  const candidates = canon.filter((c) => placeMatches(place, hasDeva ? c.keyHi : c.keyEn));
  if (candidates.length === 0) return { canonical: null, reason: `no place match ("${place}")` };

  // Score by category, then disambiguate ties by block.
  const scored = candidates.map((c) => ({ c, score: categoryScore(rawCat, c) }));
  const maxScore = Math.max(...scored.map((x) => x.score));
  let best = scored.filter((x) => x.score === maxScore).map((x) => x.c);

  if (best.length > 1) {
    const block = normalizeBlock(userBlock) ?? inferBlockFromText(trimmed);
    if (block) {
      const inBlock = best.filter((c) => c.block === block);
      if (inBlock.length === 1) best = inBlock;
    }
  }

  if (best.length === 1 && maxScore > 0) return { canonical: best[0], reason: "matched" };
  if (best.length === 1 && maxScore === 0) return { canonical: null, reason: "category mismatch" };
  return { canonical: null, reason: `ambiguous (${best.length})` };
}

// ── built-in matcher self-test ───────────────────────────────────────────
const SELFTEST: [raw: string, block: string | null, expectEn: string | null][] = [
  ["GHSS KARSI", "प्रतापपुर", "Govt. HSS Karsi"],
  ["G. H. S. S. Karsi", null, "Govt. HSS Karsi"],
  ["Govt.hss karsi", null, "Govt. HSS Karsi"],
  ["शासकीय उच्चतर माध्यमिक विद्यालय गोविंदपुर", "प्रतापपुर", "Govt. HSS Govindpur"],
  ["Ghss Khadgawankala", null, "Govt. HSS Khadgawankala"],
  ["GHSS khadgawan kala", null, "Govt. HSS Khadgawankala"],
  ["Govt higher secondary school chendra", "ओड़गी", "Govt. HSS Chendra"],
  ["Govt hr sec school chendra", null, "Govt. HSS Chendra"],
  ["SAGES chendra", null, "SAGES Chendra"],
  ["PM SHRI SAGES ODGI", null, "PM SHRI SAGES Odgi"],
  ["Govt. Boys higher secondary school biharpur", "ओड़गी", "Govt. Boys HSS Biharpur"],
  ["Sages biharpur", "ओड़गी", "SAGES Biharpur"],
  ["Government girls higher secondary school bishrampur", "सूरजपुर", "Govt. Girls HSS Bishrampur"],
  ["Government girls higher secondary school surajpur", "सूरजपुर", "Govt. Girls HSS Surajpur"],
  ["Govt.Kanya Shiksha Parisar Surajpur", "सूरजपुर", "Govt. Kanya Shiksha Parisar, Surajpur"],
  ["Govt H S S NAVAPARAKALA premngar", "प्रेमनगर", "Govt. HSS Nawaparakala"],
  ["GHSS MAHGAI", "प्रेमनगर", "Govt. HSS Mahgai"],
  ["Government higher secondary school salka", "प्रेमनगर", "Govt. HSS Salka"],
  ["G.G.H.S.S.Surajpur", "सूरजपुर", "Govt. Girls HSS Surajpur"],
  ["Govt.G.H.Se.School Ramanuj nagar", "रामानुजनगर", null], // single-G GHSS is ambiguous (no plain Govt HSS here) — left as-is
  ["Govt boys higher secondary school ramanujnagar", "रामानुजनगर", "Govt. Boys HSS Ramanujnagar"],
  ["Govt.h.s.s. bhuwneshwarpur", "रामानुजनगर", "Govt. HSS Bhuwneshwarpur"],
  ["govt.higher secondary school surta", "रामानुजनगर", "Govt. HSS Surta"],
  ["शासकीय उच्चतर माध्यमिक विद्यालय लटोरी", "सूरजपुर", "Govt. HSS Latori"],
  ["Ghsssilphili", "सूरजपुर", "Govt. HSS Silphili"],
  ["Govt High school majhapara jamdei", "सूरजपुर", "Govt. High School Majhapara Jamdei"],
  ["Govt hr sec school darripara", "भैयाथान", "Govt. HSS Darripara"],
  ["Hss Banja", "भैयाथान", "Govt. HSS Banja"],
  ["Govt girls hr sec school bhatgaon", "भैयाथान", "Govt. Girls HSS Bhatgaon"],
  ["PM SHRI SAGES BATRA", "भैयाथान", "PM SHRI SAGES Batra"],
  ["Govt. H. S. S. Sirsi", "भैयाथान", "Govt. HSS Sirsi"],
  ["Govt. Hss darhora", "प्रतापपुर", "Govt. HSS Darhora"],
  ["GHSS KOTEYA", "प्रतापपुर", "Govt. HSS Koteya"],
  ["govt high school jajawal", "प्रतापपुर", "Govt. High School Jajawal"],
  ["High school manpur", "प्रतापपुर", "Govt. High School Manpur"],
  // Should NOT match (left as-is):
  ["Chintu Singh", "प्रतापपुर", null],
  ["sraju89751@gmail.com", "प्रेमनगर", null],
  ["9244254547", "सूरजपुर", null],
  ["The", "प्रेमनगर", null],
  ["Boys School", "रामानुजनगर", null],
];

function runSelfTest(canon: Canon[]) {
  let pass = 0, fail = 0;
  for (const [raw, block, expect] of SELFTEST) {
    const { canonical } = matchSchool(raw, block, canon);
    const got = canonical?.en ?? null;
    const ok = got === expect;
    if (ok) pass++;
    else {
      fail++;
      console.log(`  FAIL: "${raw}"\n        expected: ${expect}\n        got:      ${got}`);
    }
  }
  console.log(`\nSelf-test: ${pass} passed, ${fail} failed, ${SELFTEST.length} total`);
  return fail === 0;
}

// ── main ─────────────────────────────────────────────────────────────────
async function main() {
  const apply = process.argv.includes("--apply");
  const selftest = process.argv.includes("--selftest");
  const canon = buildCanon();

  console.log(`Loaded ${canon.length} canonical schools across ${BLOCKS.length} blocks.\n`);

  if (selftest) {
    process.exit(runSelfTest(canon) ? 0 : 1);
  }

  const prisma = new PrismaClient();
  try {
    const students = await prisma.user.findMany({
      where: { role: "STUDENT", school: { not: null } },
      select: { id: true, school: true, block: true },
    });
    console.log(`Scanning ${students.length} students with a school value...\n`);

    let changed = 0, alreadyCanonical = 0, unmatched = 0;
    const changeSamples = new Map<string, { to: string; n: number }>();
    const unmatchedSamples = new Map<string, number>();
    const updates: { id: string; to: string }[] = [];

    for (const u of students) {
      const raw = (u.school ?? "").trim();
      if (!raw) continue;
      const { canonical } = matchSchool(raw, u.block, canon);
      if (!canonical) {
        unmatched++;
        unmatchedSamples.set(raw, (unmatchedSamples.get(raw) ?? 0) + 1);
        continue;
      }
      if (canonical.hi === raw) {
        alreadyCanonical++;
        continue;
      }
      changed++;
      const key = `${raw}  →  ${canonical.en}`;
      const prev = changeSamples.get(key);
      if (prev) prev.n++;
      else changeSamples.set(key, { to: canonical.hi, n: 1 });
      updates.push({ id: u.id, to: canonical.hi });
    }

    console.log("── Summary ─────────────────────────────────────────");
    console.log(`  Already canonical : ${alreadyCanonical}`);
    console.log(`  Will be rewritten : ${changed}`);
    console.log(`  Left as-is        : ${unmatched}`);
    console.log("");

    const topChanges = [...changeSamples.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 60);
    console.log(`── Sample rewrites (top ${topChanges.length} by count) ──`);
    for (const [k, v] of topChanges) console.log(`  [${v.n}] ${k}`);
    console.log("");

    const topUnmatched = [...unmatchedSamples.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
    console.log(`── Left as-is (top ${topUnmatched.length} by count) ──`);
    for (const [k, n] of topUnmatched) console.log(`  [${n}] ${k}`);
    console.log("");

    if (!apply) {
      console.log("DRY RUN — nothing was changed. Re-run with --apply to write these updates.");
    } else {
      console.log(`Applying ${updates.length} updates...`);
      let done = 0;
      for (const up of updates) {
        await prisma.user.update({ where: { id: up.id }, data: { school: up.to } });
        if (++done % 200 === 0) console.log(`  ...${done}/${updates.length}`);
      }
      console.log(`Done. Updated ${updates.length} student records.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
