/*!
 * passline.js — 여권 발급·재발급·수령 대장의 셈.
 * 화면(app.js)은 analyze·toCsv·AXES·STAGES·classifyRow·rowVerdict·stageOf 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거 (2026-12-10 시행본, 국가법령정보센터)
 *  · 「여권법」 제5조①(일반여권 10년·관용·외교관 5년), 제6조①(단수여권 1년 이내),
 *    제9조③(본인 신청 원칙·대리), ④(18세 미만 법정대리인 동의), 제11조②(재발급 확인기간 30일),
 *    제13조①(효력상실 — 발급일부터 6개월이 지나도록 수령하지 아니한 때 등), 제19조②(새 여권 발급 시 기존 여권 반납),
 *    제22조(수수료는 대통령령으로).
 *  · 「여권법 시행령」 제5조①(신청서·여권용 사진 — 신청일 전 6개월 이내, 머리 3.2~3.6cm, 가로 3.5cm·세로 4.5cm),
 *    제6조①(일반여권 10년)·②(18세 미만 5년, 분실 5년 내 2회 5년·3회 이상 2년·1년 내 2회 2년), 제15조(단수여권 1년),
 *    제20조(분실 신고), 제45조(유효기간 만료 3개월 전 사전통지), 별표(수수료 — 10년 26면 37,000원·58면 40,000원,
 *    5년 26면 32,000원·58면 35,000원, 5년 미만 복수·단수 17,000원, 긴급여권 50,000원, 여행증명서 25,000원,
 *    남은 유효기간 부여 여권 27,000원, 기재사항 변경 5,000원, 여권 사실증명 1,000원).
 *  · 「여권법 시행규칙」 제6조①(대리 신청 — 의전상 필요, 본인이 직접 신청할 수 없을 정도의 질병·장애·사고, 18세 미만),
 *    ②(대리인 자격), ③(대리인 신분증·위임장 등), 제6조의2(18세 미만 — 법정대리인 동의서·인감증명 등),
 *    제7조①~④(수령 — 본인·대리인·우편, 대리 수령 시 신분증 사본·위임장), 제11조(분실 신고서).
 *
 * 이 도구는 대장에 적힌 날짜·금액·표시만 셉니다. 여권 발급 여부나 결격 여부를 새로 판정하지 않으며,
 * 심사 담당 공무원과 기관의 판단이 우선합니다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-10";
export const TODAY = Date.UTC(2026, 11, 10);

export const LIMITS = {
  photoDays: 183,      /* 시행령 제5조① — 신청일 전 6개월 이내 촬영 */
  unclaimed: 183,      /* 법 제13조①2 — 발급일부터 6개월이 지나도록 수령하지 않으면 효력상실 */
  recheckDays: 30,     /* 법 제11조② — 분실 재발급 확인기간 30일 이내 */
  minorAge: 18,        /* 법 제9조④ — 18세 미만은 법정대리인 동의 */
};

export const AXES = [
  { key: "intake", ko: "신청·대리", en: "Application", max: 12 },
  { key: "photo", ko: "사진 규격", en: "Photograph", max: 10 },
  { key: "fee", ko: "수수료", en: "Fee", max: 14 },
  { key: "term", ko: "유효기간", en: "Validity", max: 14 },
  { key: "check", ko: "심사·결격", en: "Screening", max: 10 },
  { key: "issue", ko: "교부·수령", en: "Issue & pickup", max: 14 },
  { key: "loss", ko: "분실·재발급", en: "Loss & reissue", max: 12 },
  { key: "return", ko: "반납·보존", en: "Return & keep", max: 14 },
];

export const STAGES = [
  { key: "intake", ko: "신청", en: "Apply" },
  { key: "photo", ko: "사진", en: "Photo" },
  { key: "fee", ko: "수수료", en: "Fee" },
  { key: "term", ko: "기간", en: "Term" },
  { key: "check", ko: "심사", en: "Screen" },
  { key: "issue", ko: "교부", en: "Issue" },
  { key: "loss", ko: "분실", en: "Loss" },
  { key: "return", ko: "반납", en: "Return" },
];

/* 시행령 별표 — 수수료(국내 신청 기준, 원). 2026. 2. 10. 개정본. */
export const FEES = {
  yearly: { 26: 37000, 58: 40000 },   /* 5년 초과 10년 이내 복수여권 */
  five: { 26: 32000, 58: 35000 },     /* 5년 복수여권 */
  short: 17000,                       /* 5년 미만 복수여권·단수여권 */
  urgent: 50000,                      /* 긴급여권(비전자) */
  travel: 25000,                      /* 여행증명서 */
  remain: 27000,                      /* 남은 유효기간 부여 여권 */
  amend: 5000,                        /* 기재사항 변경 */
  fact: 1000,                         /* 여권 사실증명 */
};

const COLS = {
  no: ["접수번호", "사건번호", "민원번호", "관리번호", "case no", "receipt no", "no"],
  person: ["신청인", "성명", "이름", "applicant", "name", "person"],
  birth: ["생년월일", "출생일", "birth", "date of birth", "dob"],
  type: ["신청구분", "구분", "민원유형", "유형", "type", "application type", "kind"],
  pages: ["면수", "여권면수", "pages", "page count"],
  years: ["유효기간", "유효연수", "validity", "validity years", "term"],
  apply: ["신청일", "접수일", "apply", "applied on", "application date"],
  mode: ["신청방법", "신청형태", "본인대리", "mode", "applied by", "channel"],
  proxyReason: ["대리사유", "대리이유", "proxy reason", "reason for proxy"],
  agent: ["대리인", "대리인명", "agent", "proxy name"],
  delegation: ["위임장", "위임장여부", "delegation", "letter of authority", "poa"],
  minorConsent: ["법정대리인동의", "법정대리인 동의", "보호자동의", "guardian consent", "consent"],
  photoDate: ["사진촬영일", "사진일", "photo date", "photographed on"],
  photoSpec: ["사진규격", "사진크기", "photo spec", "photo size"],
  fee: ["수수료", "납부액", "수수료액", "fee", "fee paid", "amount"],
  paidOn: ["납부일", "수납일", "paid on", "payment date"],
  check: ["결격확인", "결격", "심사결과", "screening", "clearance", "check"],
  checkDate: ["결격회신일", "심사회신일", "회신일", "screening date", "checked on"],
  issue: ["교부일", "발급일", "issue", "issued on", "issue date"],
  pickup: ["수령일", "받은날", "pickup", "collected on", "pickup date"],
  pickupBy: ["수령자", "수령방법", "수령인", "collected by", "pickup by"],
  pickupProof: ["수령증빙", "수령서류", "신분증", "proof", "pickup proof", "id"],
  returned: ["기존여권반납", "여권반납", "반납", "returned", "old passport returned"],
  lossReport: ["분실신고일", "분실일", "loss report", "loss reported on"],
  reCheck: ["재발급확인일", "확인일", "reissue check", "verification date", "recheck"],
  retention: ["보존기간", "보존연한", "retention", "retention period", "retention (yr)"],
  note: ["비고", "메모", "note", "remark"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const low = (s) => norm(s).toLowerCase();
const hkey = (s) => low(s).replace(/[\s·・.()\-_/[\]%]/g, "");

const NONE = /^(없음|없|무|미기재|미정|미해당|해당\s*없음|해당없음|비해당|no|none|n|-|—|na|n\/a|not set|not applicable)$/i;
const YES_WORD = /(예|있음|완료|제출|교부|제시|확인|동의|해당\s*없음|해당없음|y|yes|done|ok|shown|given|confirmed|met|n\/a|none)/i;
const NO_WORD = /(없음|미제출|미비|누락|아니오|아니|no|not|missing|absent|incomplete)/i;

const TYPE_ALIASES = [
  { key: "긴급", rx: /(긴급|urgent|emergency)/i },
  { key: "여행증명서", rx: /(여행\s*증명|travel certificate)/i },
  { key: "사실증명", rx: /(사실\s*증명|fact certificate)/i },
  { key: "기재변경", rx: /(기재\s*사항?\s*변경|기재변경|amend|change of particulars)/i },
  { key: "재발급", rx: /(재발급|re-?issue|renewal|renew)/i },
  { key: "신규", rx: /(신규|일반|최초|new|first|regular|ordinary)/i },
];

const MODE_ALIASES = [
  { key: "대리", rx: /(대리|위임|proxy|agent|representative)/i },
  { key: "우편", rx: /(우편|전자민원|온라인|post|mail|online|e-?application)/i },
  { key: "본인", rx: /(본인|직접|self|in person)/i },
];

const REASON_ALIASES = [
  { key: "의전", rx: /(의전|대통령|국회의장|대법원장|헌법재판소장|국무총리|protocol|president|speaker|chief justice|prime minister)/i },
  { key: "질병", rx: /(질병|장애|사고|거동|병원|illness|disease|disabilit|accident|injur)/i },
  { key: "미성년", rx: /(18세\s*미만|미성년|아동|minor|under\s*18|child)/i },
];

const PICKUP_ALIASES = [
  { key: "대리", rx: /(대리|가족|위임|proxy|agent|relative)/i },
  { key: "우편", rx: /(우편|등기|택배|post|mail|courier)/i },
  { key: "본인", rx: /(본인|직접|self|in person)/i },
];

const CHECK_OK = /(확인|해당\s*없음|해당없음|이상\s*없|결격\s*없|clear|none|no\s*issue|no\s*record)/i;
const CHECK_BAD = /(거부|제한|결격|refus|denied|restrict|barred)/i;

export function typeOf(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return null;
  for (const t of TYPE_ALIASES) if (t.rx.test(s)) return t.key;
  return null;
}

export function modeOf(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return null;
  for (const m of MODE_ALIASES) if (m.rx.test(s)) return m.key;
  return null;
}

export function reasonOf(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return null;
  for (const r of REASON_ALIASES) if (r.rx.test(s)) return r.key;
  return null;
}

export function pickupOf(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return null;
  for (const p of PICKUP_ALIASES) if (p.rx.test(s)) return p.key;
  return null;
}

export function parseNumber(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).replace(/[,\s원년개월일]/g, "").replace(/[^0-9.\-]/g, "");
  if (s === "" || s === "-" || s === ".") return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

export function parseDate(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return null;
  let m = s.match(/^(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})일?$/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})[-./](\d{1,2})$/);
  if (m) return Date.UTC(2026, +m[1] - 1, +m[2]);
  return null;
}

export function fmtDate(ms) {
  if (ms === null || ms === undefined) return "—";
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

export function daysBetween(a, b) {
  if (a === null || b === null || a === undefined || b === undefined) return null;
  return Math.round((b - a) / 86400000);
}

export function hasText(raw) {
  const s = norm(raw);
  return s !== "" && !NONE.test(low(s));
}

const yes = (raw) => {
  const s = norm(raw);
  return hasText(s) && YES_WORD.test(s) && !NO_WORD.test(s);
};

/* 생년월일 → 만 나이 (기준일 TODAY) */
export function ageAt(birth, at = TODAY) {
  if (birth === null || birth === undefined) return null;
  const b = new Date(birth);
  const t = new Date(at);
  let age = t.getUTCFullYear() - b.getUTCFullYear();
  const m = t.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && t.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}

/* 사진 규격 "3.5x4.5/3.4" → {w, h, head} */
export function photoSpecOf(raw) {
  const s = norm(raw).replace(/,/g, ".");
  if (!s || NONE.test(low(s))) return null;
  const nums = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (nums.length < 2) return null;
  return { w: nums[0], h: nums[1], head: nums.length > 2 ? nums[2] : null };
}

/* 유효기간 기대값 — 재발급 사유·나이·종류로 정한다. */
export function expectedYears({ type, age, lostCount, oneYearLost }) {
  if (type === "긴급" || type === "여행증명서") return 1;
  if (age !== null && age < LIMITS.minorAge) return 5;
  if (lostCount !== null && lostCount >= 3) return 2;
  if (oneYearLost !== null && oneYearLost >= 2) return 2;
  if (lostCount !== null && lostCount === 2) return 5;
  return 10;
}

/* 수수료 기대값 — 시행령 별표. */
export function expectedFee({ type, years, pages }) {
  if (type === "사실증명") return FEES.fact;
  if (type === "기재변경") return FEES.amend;
  if (type === "여행증명서") return FEES.travel;
  if (type === "긴급") return FEES.urgent;
  if (years !== null && years <= 1) return FEES.short;
  if (years !== null && years >= 10) return FEES.yearly[pages === 58 ? 58 : 26];
  if (years !== null && years >= 5) return FEES.five[pages === 58 ? 58 : 26];
  return FEES.short;
}

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const cands = [["\t", (line.match(/\t/g) || []).length], [",", (line.match(/,/g) || []).length], [";", (line.match(/;/g) || []).length]];
  cands.sort((a, b) => b[1] - a[1]);
  return cands[0][1] > 0 ? cands[0][0] : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function mapHeader(header) {
  const keys = header.map(hkey);
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = keys.findIndex((h, i) => !used.has(i) && aliases.some((a) => hkey(a) === h));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.no === undefined && map.person === undefined) return { ok: false, error: "header" };
  const fields = Object.keys(COLS);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const rec = { i: rows.length + 1, line: i + 1 };
    for (const f of fields) rec[`${f}Raw`] = map[f] === undefined ? "" : norm(cells[map[f]]);
    rows.push(rec);
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

const round1 = (v) => Math.round(v * 10) / 10;

/* ── 행의 성격 ───────────────────────────────────────── */
export function classifyRow(row) {
  const type = typeOf(row.typeRaw);
  const mode = modeOf(row.modeRaw);
  const reason = reasonOf(row.proxyReasonRaw);
  const pickupBy = pickupOf(row.pickupByRaw);
  const birth = parseDate(row.birthRaw);
  const apply = parseDate(row.applyRaw);
  const photoDate = parseDate(row.photoDateRaw);
  const paidOn = parseDate(row.paidOnRaw);
  const checkDate = parseDate(row.checkDateRaw);
  const issue = parseDate(row.issueRaw);
  const pickup = parseDate(row.pickupRaw);
  const lossReport = parseDate(row.lossReportRaw);
  const reCheck = parseDate(row.reCheckRaw);

  const spec = photoSpecOf(row.photoSpecRaw);
  const pagesRaw = parseNumber(row.pagesRaw);
  const pages = pagesRaw === 58 ? 58 : pagesRaw === 26 ? 26 : null;
  const years = parseNumber(row.yearsRaw);
  const fee = parseNumber(row.feeRaw);
  const lost = parseLost(row.noteRaw);
  const oneYearLost = null;

  const age = ageAt(birth, apply !== null ? apply : TODAY);
  const minor = age !== null && age < LIMITS.minorAge;

  const photoGap = daysBetween(photoDate, apply);
  const checkGap = daysBetween(apply, checkDate);
  const issueGap = daysBetween(apply, issue);
  const pickupGap = daysBetween(issue, pickup);
  const recheckGap = daysBetween(apply, reCheck);
  const lossGap = daysBetween(lossReport, apply);
  const openGap = issue === null || pickup !== null ? null : daysBetween(issue, TODAY);

  const wantYears = expectedYears({ type, age, lostCount: lost, oneYearLost });
  const wantFee = expectedFee({ type, years, pages });

  const checkText = norm(row.checkRaw);
  const checkOk = hasText(checkText) && CHECK_OK.test(checkText) && !CHECK_BAD.test(checkText);
  const checkBad = CHECK_BAD.test(checkText);
  const proof = norm(row.pickupProofRaw);
  const proofOk = /(신분증|위임장|여권|id|letter|authority)/i.test(proof) && !NO_WORD.test(proof);
  const returnedText = norm(row.returnedRaw);
  const returnedOk = /(예|완료|반납|해당\s*없음|해당없음|없음|yes|done|returned|n\/a|no\s*need)/i.test(returnedText) && !/^(아니오|미반납|아니|no|not|missing)$/i.test(low(returnedText));
  const retention = parseNumber(row.retentionRaw);

  const hasReturned = hasText(returnedText);
  const hasReCheck = reCheck !== null;
  const proxy = mode === "대리";
  const reissue = type === "재발급";
  const amend = type === "기재변경";
  const needsReturn = reissue || amend;

  return {
    type, mode, reason, pickupBy, birth, apply, photoDate, paidOn, checkDate, issue, pickup, lossReport, reCheck,
    spec, pages, years, fee, lost, oneYearLost, age, minor, wantYears, wantFee,
    photoGap, checkGap, issueGap, pickupGap, recheckGap, lossGap, openGap,
    checkOk, checkBad, proofOk, returnedOk, retention,
    proxy, reissue, amend, needsReturn,
    hasNo: hasText(row.noRaw),
    hasPerson: hasText(row.personRaw),
    hasBirth: birth !== null,
    hasApply: apply !== null,
    hasPhoto: hasText(row.photoDateRaw),
    hasFee: fee !== null,
    hasPaidOn: paidOn !== null,
    hasCheck: hasText(checkText),
    hasIssue: issue !== null,
    hasPickup: pickup !== null,
    hasPickupBy: pickupBy !== null,
    hasProof: hasText(proof),
    hasReturned: hasText(returnedText),
    hasLossReport: lossReport !== null,
    hasReCheck,
    delegationOk: yes(row.delegationRaw),
    delegationMissing: proxy && !yes(row.delegationRaw) && mode !== "우편",
    minorConsentMissing: minor && !yes(row.minorConsentRaw),
    agentMissing: proxy && !hasText(row.agentRaw),
    reasonMissing: proxy && reason === null,
    modeUnknown: mode === null && hasText(row.modeRaw),
    photoOld: photoGap !== null && (photoGap > LIMITS.photoDays || photoGap < 0),
    photoBadSize: spec !== null && (Math.abs(spec.w - 3.5) > 0.06 || Math.abs(spec.h - 4.5) > 0.06),
    photoBadHead: spec !== null && spec.head !== null && (spec.head < 3.2 - 0.001 || spec.head > 3.6 + 0.001),
    feeWrong: fee !== null && wantFee !== null && fee !== wantFee,
    yearsWrong: years !== null && wantYears !== null && years !== wantYears,
    checkLate: checkGap !== null && issue !== null && checkGap > 0 && checkDate > issue,
    issueBefore: issue !== null && apply !== null && issue < apply,
    pickupBefore: pickup !== null && issue !== null && pickup < issue,
    unclaimed: openGap !== null && openGap > LIMITS.unclaimed,
    pickupProofMissing: pickup !== null && pickupBy !== null && !proofOk,
    recheckNeeded: reissue && lost !== null && lost >= 2,
    recheckMissing: reissue && lost !== null && lost >= 2 && !hasReCheck,
    recheckLate: recheckGap !== null && recheckGap > LIMITS.recheckDays,
    returnedMissing: needsReturn && !hasReturned,
    returnedNo: /^(아니오|미반납|아니|no|not|missing)$/i.test(low(returnedText)),
    retentionMissing: retention === null,
    retentionZero: retention !== null && retention <= 0,
  };
}

function parseLost(note) {
  const s = norm(note);
  if (!s) return null;
  let m = s.match(/분실[^\d]{0,10}(\d+)\s*회/);
  if (m) return Number(m[1]);
  m = s.match(/lost\s*(\d+)\s*times?/i);
  if (m) return Number(m[1]);
  if (/lost\s*once|분실\s*한\s*번/i.test(s)) return 1;
  if (/lost\s*twice|분실\s*두\s*번/i.test(s)) return 2;
  return null;
}

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score, blocked = false) {
  if (blocked) return "blocked";
  if (score >= 90) return "ready";
  if (score >= 70) return "partial";
  return "poor";
}

const BLOCKING = ["delegation_missing", "minor_consent_missing", "fee_wrong", "years_wrong", "unclaimed", "returned_no"];

/* ── 판정 ─────────────────────────────────────────────── */
export function analyze(text) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;

  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) { f = { code, severity, rows: [], data: {} }; findings.push(f); }
    const list = Array.isArray(row) ? row : row == null ? [] : [row];
    for (const v of list) if (!f.rows.includes(v)) f.rows.push(v);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = f.data[k] === undefined ? v : Math.max(v, f.data[k]);
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  const flags = Object.fromEntries(AXES.map((a) => [a.key, new Set()]));
  const flag = (axis, row) => flags[axis].add(row);

  for (const r of rows) {
    const c = classifyRow(r);
    const who = { sample: r.personRaw || r.noRaw || `#${r.i}` };

    /* 1 — 신청·대리 */
    if (!c.hasNo) { flag("intake", r.i); add("no_missing", "low", r.i, who); }
    if (!c.hasPerson) { flag("intake", r.i); add("person_missing", "high", r.i, who); }
    if (!c.hasBirth) { flag("intake", r.i); add("birth_missing", "med", r.i, who); }
    if (c.modeUnknown) { flag("intake", r.i); add("mode_unknown", "med", r.i, who); }
    if (c.reasonMissing) { flag("intake", r.i); add("proxy_reason_missing", "high", r.i, who); }
    if (c.agentMissing) { flag("intake", r.i); add("agent_missing", "med", r.i, who); }
    if (c.delegationMissing) { flag("intake", r.i); add("delegation_missing", "high", r.i, who); }
    if (c.minorConsentMissing) { flag("intake", r.i); add("minor_consent_missing", "high", r.i, { sample: who.sample, age: c.age }); }

    /* 2 — 사진 */
    if (!c.hasPhoto) { flag("photo", r.i); add("photo_missing", "med", r.i, who); }
    else if (c.photoGap === null) { flag("photo", r.i); add("photo_unreadable", "low", r.i, who); }
    else if (c.photoOld) { flag("photo", r.i); add("photo_old", "high", r.i, { sample: who.sample, days: c.photoGap }); }
    if (c.photoBadSize) { flag("photo", r.i); add("photo_size", "med", r.i, who); }
    if (c.photoBadHead) { flag("photo", r.i); add("photo_head", "med", r.i, { sample: who.sample, value: c.spec ? c.spec.head : null }); }

    /* 3 — 수수료 */
    if (!c.hasFee) { flag("fee", r.i); add("fee_missing", "high", r.i, who); }
    else if (c.feeWrong) { flag("fee", r.i); add("fee_wrong", "high", r.i, { sample: who.sample, value: c.fee, want: c.wantFee }); }
    if (c.hasFee && !c.hasPaidOn) { flag("fee", r.i); add("paid_missing", "med", r.i, who); }
    if (c.paidOn !== null && c.apply !== null && c.paidOn < c.apply) { flag("fee", r.i); add("paid_before", "med", r.i, who); }

    /* 4 — 유효기간 */
    if (c.years === null) { flag("term", r.i); add("years_missing", "med", r.i, who); }
    else if (c.yearsWrong) { flag("term", r.i); add("years_wrong", "high", r.i, { sample: who.sample, value: c.years, want: c.wantYears }); }

    /* 5 — 심사·결격 */
    if (!c.hasCheck) { flag("check", r.i); add("check_missing", "high", r.i, who); }
    else if (c.checkLate) { flag("check", r.i); add("check_late", "med", r.i, who); }
    if (c.checkBad && c.issue !== null) { flag("check", r.i); add("refused_issued", "high", r.i, who); }

    /* 6 — 교부·수령 */
    if (!c.hasIssue) { flag("issue", r.i); add("issue_missing", "med", r.i, who); }
    else if (c.issueBefore) { flag("issue", r.i); add("issue_before", "high", r.i, who); }
    if (c.issue !== null) {
      if (c.hasPickup && c.pickupBefore) { flag("issue", r.i); add("pickup_before", "high", r.i, who); }
      if (c.unclaimed) { flag("issue", r.i); add("unclaimed", "high", r.i, { sample: who.sample, days: c.openGap }); }
      if (c.hasPickup && c.pickupProofMissing) { flag("issue", r.i); add("pickup_proof", "med", r.i, { sample: who.sample, value: norm(r.pickupProofRaw) }); }
      if (c.hasPickup && !c.hasPickupBy) { flag("issue", r.i); add("pickup_by_missing", "low", r.i, who); }
    }

    /* 7 — 분실·재발급 */
    if (c.reissue) {
      if (!c.hasLossReport && /(분실|lost)/i.test(`${r.typeRaw} ${r.noteRaw}`)) {
        flag("loss", r.i); add("loss_report_missing", "high", r.i, who);
      }
      if (c.lossReport !== null && c.lossGap !== null && c.lossGap < 0) { flag("loss", r.i); add("loss_after_apply", "med", r.i, who); }
      if (c.recheckNeeded) {
        if (c.recheckMissing) { flag("loss", r.i); add("recheck_missing", "high", r.i, who); }
        else if (c.recheckLate) { flag("loss", r.i); add("recheck_late", "med", r.i, { sample: who.sample, days: c.recheckGap }); }
      }
    }

    /* 8 — 반납·보존 */
    if (c.needsReturn) {
      if (c.returnedNo) { flag("return", r.i); add("returned_no", "high", r.i, who); }
      else if (!c.hasReturned) { flag("return", r.i); add("returned_missing", "high", r.i, who); }
    }
    if (c.retentionMissing) { flag("return", r.i); add("retention_missing", "low", r.i, who); }
    else if (c.retentionZero) { flag("return", r.i); add("retention_zero", "med", r.i, { sample: who.sample, value: c.retention }); }
  }

  const axes = {};
  for (const a of AXES) {
    const ratio = rows.length > 0 ? Math.min(1, flags[a.key].size / rows.length) : 0;
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  const rowScore = [];
  for (const r of rows) {
    const c = classifyRow(r);
    let lost = 0;
    if (!c.hasNo) lost += 1;
    if (!c.hasPerson) lost += 4;
    if (!c.hasBirth) lost += 2;
    if (c.modeUnknown) lost += 2;
    if (c.reasonMissing) lost += 4;
    if (c.agentMissing) lost += 2;
    if (c.delegationMissing) lost += 4;
    if (c.minorConsentMissing) lost += 4;
    if (!c.hasPhoto) lost += 3;
    else if (c.photoGap === null) lost += 1;
    else if (c.photoOld) lost += 4;
    if (c.photoBadSize) lost += 2;
    if (c.photoBadHead) lost += 2;
    if (!c.hasFee) lost += 4;
    else if (c.feeWrong) lost += 4;
    if (c.hasFee && !c.hasPaidOn) lost += 2;
    if (c.paidOn !== null && c.apply !== null && c.paidOn < c.apply) lost += 2;
    if (c.years === null) lost += 2;
    else if (c.yearsWrong) lost += 4;
    if (!c.hasCheck) lost += 4;
    else if (c.checkLate) lost += 2;
    if (c.checkBad && c.issue !== null) lost += 4;
    if (!c.hasIssue) lost += 3;
    else if (c.issueBefore) lost += 4;
    if (c.issue !== null) {
      if (c.hasPickup && c.pickupBefore) lost += 4;
      if (c.unclaimed) lost += 4;
      if (c.hasPickup && c.pickupProofMissing) lost += 2;
      if (c.hasPickup && !c.hasPickupBy) lost += 1;
    }
    if (c.reissue) {
      if (!c.hasLossReport && /(분실|lost)/i.test(`${r.typeRaw} ${r.noteRaw}`)) lost += 4;
      if (c.lossReport !== null && c.lossGap !== null && c.lossGap < 0) lost += 2;
      if (c.recheckNeeded) {
        if (c.recheckMissing) lost += 4;
        else if (c.recheckLate) lost += 2;
      }
    }
    if (c.needsReturn) {
      if (c.returnedNo) lost += 4;
      else if (!c.hasReturned) lost += 4;
    }
    if (c.retentionMissing) lost += 1;
    else if (c.retentionZero) lost += 2;

    const rowFlags = {};
    for (const a of AXES) rowFlags[a.key] = flags[a.key].has(r.i);
    rowScore.push({
      i: r.i,
      title: r.personRaw || r.noRaw || `#${r.i}`,
      kind: c.type,
      score: Math.max(0, round1(100 - lost)),
      flags: rowFlags,
      cells: {
        no: r.noRaw,
        person: r.personRaw,
        type: c.type,
        years: c.years,
        fee: c.fee,
        wantFee: c.wantFee,
        photoGap: c.photoGap,
        issue: c.issue,
        pickup: c.pickup,
        openGap: c.openGap,
        recheckGap: c.recheckGap,
        returned: norm(r.returnedRaw),
        retention: c.retention,
      },
    });
  }

  const rank = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => rank[a.severity] - rank[b.severity] || b.rows.length - a.rows.length);
  const highCount = findings.filter((f) => f.severity === "high").length;
  const medCount = findings.filter((f) => f.severity === "med").length;
  const lowCount = findings.filter((f) => f.severity === "low").length;
  const kind = (k) => rowScore.filter((x) => x.kind === k).length;
  const worst = rowScore.slice().sort((x, y) => x.score - y.score)[0] || null;
  const stats = {
    rows: rows.length,
    fresh: kind("신규"),
    reissue: kind("재발급"),
    amend: kind("기재변경"),
    urgent: kind("긴급") + kind("여행증명서") + kind("사실증명"),
    photoLate: rowScore.filter((x) => x.flags.photo).length,
    feeWrong: rowScore.filter((x) => x.flags.fee).length,
    unclaimed: rowScore.filter((x) => x.cells.openGap !== null && x.cells.openGap > LIMITS.unclaimed).length,
    pickupOpen: rowScore.filter((x) => x.cells.issue !== null && x.cells.pickup === null).length,
    retentionMissing: rowScore.filter((x) => x.cells.retention === null).length,
    axisRows: Object.fromEntries(AXES.map((a) => [a.key, flags[a.key].size])),
    findings: findings.length,
    highCount, medCount, lowCount,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
    worst,
    worstRows: rowScore.filter((x) => x.score < 75).length,
  };
  const blocked = findings.some((f) => f.severity === "high" && BLOCKING.includes(f.code));
  return {
    ok: true,
    score,
    grade: gradeOf(score),
    band: bandOf(score, blocked),
    blocked,
    axes,
    findings,
    rows: rowScore,
    stats,
    ruleDate: RULE_DATE,
    version: VERSION,
  };
}

export function stageOf(row) {
  const c = classifyRow(row);
  const out = {};
  out.intake = c.hasNo && c.hasPerson && c.hasBirth && !c.modeUnknown && !c.reasonMissing && !c.agentMissing && !c.delegationMissing && !c.minorConsentMissing;
  out.photo = c.hasPhoto && c.photoGap !== null && !c.photoOld && !c.photoBadSize && !c.photoBadHead;
  out.fee = c.hasFee && !c.feeWrong && (!c.hasFee || c.hasPaidOn);
  out.term = c.years !== null && !c.yearsWrong;
  out.check = c.hasCheck && !c.checkLate && !(c.checkBad && c.issue !== null);
  out.issue = c.hasIssue && !c.issueBefore && !(c.hasPickup && c.pickupBefore) && !c.unclaimed && (!c.hasPickup || (c.proofOk && c.hasPickupBy));
  out.loss = !c.reissue || ((!/(분실|lost)/i.test(`${row.typeRaw} ${row.noteRaw}`) || c.hasLossReport) && (!c.recheckNeeded || (c.hasReCheck && !c.recheckLate)));
  out.return = (!c.needsReturn || (c.hasReturned && !c.returnedNo)) && !c.retentionMissing && !c.retentionZero;
  return out;
}

export function rowVerdict(row) {
  const st = stageOf(row);
  for (const a of AXES) if (!st[a.key]) return a.key;
  return "clear";
}

export function toCsv(result) {
  const head = ["행", "접수번호", "신청인", "구분", "신청일", "유효기간", "수수료", "교부일", "수령일", "미수령일수", "보존기간", "판정", "점수"];
  const lines = [head.join(",")];
  const q = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  for (const r of result && result.rows ? result.rows : []) {
    lines.push([
      r.i, r.cells.no, r.title, r.kind || "",
      r.cells.issue === null ? "" : "",
      r.cells.years === null ? "" : r.cells.years,
      r.cells.fee === null ? "" : r.cells.fee,
      r.cells.issue === null ? "" : fmtDate(r.cells.issue),
      r.cells.pickup === null ? "" : fmtDate(r.cells.pickup),
      r.cells.openGap === null ? "" : r.cells.openGap,
      r.cells.retention === null ? "" : r.cells.retention,
      r.flags ? Object.keys(r.flags).filter((k) => r.flags[k]).join(" ") : "", r.score,
    ].map(q).join(","));
  }
  return lines.join("\n") + "\n";
}
