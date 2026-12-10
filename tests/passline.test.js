/**
 * passline.test.js — 여권 대장 셈의 단위 테스트. node --test tests/
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  analyze,
  parseTable,
  parseDate,
  parseNumber,
  ageAt,
  photoSpecOf,
  expectedYears,
  expectedFee,
  typeOf,
  modeOf,
  reasonOf,
  pickupOf,
  classifyRow,
  stageOf,
  rowVerdict,
  gradeOf,
  bandOf,
  toCsv,
  FEES,
  LIMITS,
  AXES,
} from "../assets/passline.js";
import { sample, SAMPLE_META } from "../data/samples.js";

const head = "접수번호,신청인,생년월일,신청구분,면수,유효기간,신청일,신청방법,대리사유,대리인,위임장,법정대리인동의,사진촬영일,사진규격,수수료,납부일,결격확인,결격회신일,교부일,수령일,수령자,수령증빙,기존여권반납,분실신고일,재발급확인일,보존기간,비고";
const row = (v) => [head, v.join(",")].join("\n");
const base = () => ["A-1", "홍길동", "1990-01-01", "신규", "58", "10", "2026-11-01", "본인", "", "", "", "", "2026-10-20", "3.5x4.5/3.4", "40000", "2026-11-01", "확인", "2026-11-02", "2026-11-10", "2026-11-15", "본인", "신분증", "", "", "", "10", ""];

test("신호 여덟 개의 만점 합은 100", () => {
  assert.equal(AXES.length, 8);
  assert.equal(AXES.reduce((s, a) => s + a.max, 0), 100);
});

test("날짜·숫자·생년월일 해석", () => {
  assert.equal(parseDate("2026-10-20"), Date.UTC(2026, 9, 20));
  assert.equal(parseDate("2026.10.20"), Date.UTC(2026, 9, 20));
  assert.equal(parseDate("20261020"), Date.UTC(2026, 9, 20));
  assert.equal(parseDate("없음"), null);
  assert.equal(parseNumber("40,000원"), 40000);
  assert.equal(parseNumber(""), null);
  assert.equal(ageAt(Date.UTC(2009, 10, 3), Date.UTC(2026, 9, 2)), 16);
  assert.equal(ageAt(Date.UTC(2008, 9, 2), Date.UTC(2026, 9, 2)), 18);
});

test("사진 규격 문자열", () => {
  assert.deepEqual(photoSpecOf("3.5x4.5/3.4"), { w: 3.5, h: 4.5, head: 3.4 });
  assert.deepEqual(photoSpecOf("3.5 × 4.5 / 3.0"), { w: 3.5, h: 4.5, head: 3 });
  assert.equal(photoSpecOf(""), null);
  assert.equal(photoSpecOf("규격"), null);
});

test("구분·신청방법·대리사유·수령자 해석 (KO/EN)", () => {
  assert.equal(typeOf("신규"), "신규");
  assert.equal(typeOf("New"), "신규");
  assert.equal(typeOf("재발급"), "재발급");
  assert.equal(typeOf("Reissue"), "재발급");
  assert.equal(typeOf("기재변경"), "기재변경");
  assert.equal(typeOf("Amendment"), "기재변경");
  assert.equal(typeOf("긴급"), "긴급");
  assert.equal(typeOf("Urgent"), "긴급");
  assert.equal(modeOf("본인"), "본인");
  assert.equal(modeOf("Self"), "본인");
  assert.equal(modeOf("대리"), "대리");
  assert.equal(modeOf("Proxy"), "대리");
  assert.equal(reasonOf("미성년"), "미성년");
  assert.equal(reasonOf("Minor"), "미성년");
  assert.equal(reasonOf("질병"), "질병");
  assert.equal(reasonOf("Illness"), "질병");
  assert.equal(pickupOf("대리"), "대리");
  assert.equal(pickupOf("Post"), "우편");
});

test("유효기간 기대값 — 나이·분실 이력", () => {
  assert.equal(expectedYears({ type: "신규", age: 35, lostCount: null, oneYearLost: null }), 10);
  assert.equal(expectedYears({ type: "신규", age: 16, lostCount: null, oneYearLost: null }), 5);
  assert.equal(expectedYears({ type: "재발급", age: 40, lostCount: 2, oneYearLost: null }), 5);
  assert.equal(expectedYears({ type: "재발급", age: 40, lostCount: 3, oneYearLost: null }), 2);
  assert.equal(expectedYears({ type: "긴급", age: 40, lostCount: null, oneYearLost: null }), 1);
  assert.equal(expectedYears({ type: "여행증명서", age: 40, lostCount: null, oneYearLost: null }), 1);
});

test("수수료 별표 — 시행령 별표 금액", () => {
  assert.equal(FEES.yearly[26], 37000);
  assert.equal(FEES.yearly[58], 40000);
  assert.equal(FEES.five[26], 32000);
  assert.equal(FEES.five[58], 35000);
  assert.equal(expectedFee({ type: "신규", years: 10, pages: 58 }), 40000);
  assert.equal(expectedFee({ type: "신규", years: 10, pages: 26 }), 37000);
  assert.equal(expectedFee({ type: "신규", years: 5, pages: 26 }), 32000);
  assert.equal(expectedFee({ type: "신규", years: 5, pages: 58 }), 35000);
  assert.equal(expectedFee({ type: "긴급", years: 1, pages: 12 }), 50000);
  assert.equal(expectedFee({ type: "여행증명서", years: 1, pages: 12 }), 25000);
  assert.equal(expectedFee({ type: "기재변경", years: 10, pages: 26 }), 5000);
  assert.equal(expectedFee({ type: "사실증명", years: 10, pages: 26 }), 1000);
});

test("표본 파싱 — 10행 27열", () => {
  const table = parseTable(sample("bad", "ko"));
  assert.equal(table.ok, true);
  assert.equal(table.rows.length, 10);
  assert.equal(table.header.length, 27);
  assert.equal(SAMPLE_META.items, 10);
  assert.equal(SAMPLE_META.fields, 27);
});

test("어긋난 표본 — 73.0 C, 지적 17건, 높음 12", () => {
  const r = analyze(sample("bad", "ko"));
  assert.equal(r.ok, true);
  assert.equal(r.score, 73);
  assert.equal(r.grade, "C");
  assert.equal(r.band, "blocked");
  assert.equal(r.findings.length, 17);
  assert.equal(r.stats.highCount, 12);
  assert.equal(r.stats.medCount, 4);
  assert.equal(r.stats.lowCount, 1);
  assert.equal(r.stats.photoLate, 4);
  assert.equal(r.stats.feeWrong, 4);
  assert.equal(r.stats.unclaimed, 1);
  assert.equal(r.stats.worst.score < 75, true);
});

test("영문 표본도 같은 수치", () => {
  const ko = analyze(sample("bad", "ko"));
  const en = analyze(sample("bad", "en"));
  assert.equal(en.score, ko.score);
  assert.equal(en.grade, ko.grade);
  assert.equal(en.stats.findings, ko.stats.findings);
  assert.deepEqual(en.stats.axisRows, ko.stats.axisRows);
});

test("바로 선 표본 — 100.0 A+", () => {
  for (const lang of ["ko", "en"]) {
    const r = analyze(sample("clean", lang));
    assert.equal(r.score, 100);
    assert.equal(r.grade, "A+");
    assert.equal(r.band, "ready");
    assert.equal(r.findings.length, 0);
  }
});

test("사진이 6개월을 넘기면 지적", () => {
  const v = base();
  v[12] = "2026-03-02";
  v[6] = "2026-09-14";
  v[18] = "2026-09-24";
  v[19] = "2026-10-01";
  const r = analyze(row(v));
  assert.equal(r.findings.some((f) => f.code === "photo_old"), true);
  assert.equal(LIMITS.photoDays, 183);
});

test("수수료가 별표와 다르면 지적", () => {
  const v = base();
  v[14] = "32000";
  const r = analyze(row(v));
  const f = r.findings.find((x) => x.code === "fee_wrong");
  assert.equal(!!f, true);
  assert.equal(f.data.want, 40000);
});

test("교부 뒤 6개월 미수령은 효력상실 위험으로 지적", () => {
  const v = base();
  v[6] = "2026-05-01";
  v[12] = "2026-04-20";
  v[17] = "2026-05-02";
  v[18] = "2026-05-10";
  v[19] = "";
  const r = analyze(row(v));
  const f = r.findings.find((x) => x.code === "unclaimed");
  assert.equal(!!f, true);
  assert.equal(f.data.days > LIMITS.unclaimed, true);
});

test("18세 미만 신청에 동의가 없으면 지적", () => {
  const v = base();
  v[2] = "2012-01-01";
  v[5] = "5";
  v[4] = "26";
  v[14] = "32000";
  const r = analyze(row(v));
  assert.equal(r.findings.some((f) => f.code === "minor_consent_missing"), true);
});

test("분실 3회 재발급은 유효기간 2년, 확인일이 없으면 지적", () => {
  const v = base();
  v[3] = "재발급";
  v[5] = "10";
  v[22] = "예";
  v[23] = "2026-10-30";
  v[26] = "분실 3회";
  const r = analyze(row(v));
  assert.equal(r.findings.some((f) => f.code === "years_wrong"), true);
  assert.equal(r.findings.some((f) => f.code === "recheck_missing"), true);
});

test("기존 여권 반납이 아니오면 지적", () => {
  const v = base();
  v[3] = "재발급";
  v[22] = "아니오";
  const r = analyze(row(v));
  assert.equal(r.findings.some((f) => f.code === "returned_no"), true);
});

test("교부일이 신청일보다 앞서면 지적", () => {
  const v = base();
  v[18] = "2026-10-30";
  const r = analyze(row(v));
  assert.equal(r.findings.some((f) => f.code === "issue_before"), true);
});

test("단계 판 — 바로 선 행은 여덟 단계 모두", () => {
  const table = parseTable(sample("clean", "ko"));
  const st = stageOf(table.rows[0]);
  assert.deepEqual(Object.values(st), [true, true, true, true, true, true, true, true]);
  assert.equal(rowVerdict(table.rows[0]), "clear");
});

test("어긋난 행의 첫 단계 판정", () => {
  const table = parseTable(sample("bad", "ko"));
  assert.equal(rowVerdict(table.rows[0]), "photo");
});

test("등급·밴드 경계", () => {
  assert.equal(gradeOf(100), "A+");
  assert.equal(gradeOf(95), "A+");
  assert.equal(gradeOf(94.9), "A");
  assert.equal(gradeOf(75), "B");
  assert.equal(gradeOf(60), "C");
  assert.equal(gradeOf(59.9), "D");
  assert.equal(bandOf(95), "ready");
  assert.equal(bandOf(80), "partial");
  assert.equal(bandOf(60), "poor");
  assert.equal(bandOf(95, true), "blocked");
});

test("CSV 내보내기 — 머리글과 행 수", () => {
  const r = analyze(sample("bad", "ko"));
  const csv = toCsv(r);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 11);
  assert.equal(lines[0].split(",").length, 13);
  assert.equal(lines[1].split(",")[0], "1");
});

test("머리글이 없으면 header 오류", () => {
  const r = analyze("가,나\n1,2");
  assert.equal(r.ok, false);
  assert.equal(r.error, "header");
});

test("빈 문서는 empty 오류", () => {
  assert.equal(analyze("").error, "empty");
});

test("classifyRow — 승인 없는 대리 신청", () => {
  const v = base();
  v[7] = "대리";
  v[8] = "질병";
  v[9] = "김대리";
  const c = classifyRow(parseTable(row(v)).rows[0]);
  assert.equal(c.mode, "대리");
  assert.equal(c.reason, "질병");
  assert.equal(c.delegationMissing, true);
  assert.equal(c.agentMissing, false);
});
