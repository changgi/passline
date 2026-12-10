/*!
 * app.js — Passline 화면. 셈은 passline.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, AXES, STAGES, fmtDate } from "./passline.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");
const pl = (n, one, many) => `${NF.format(n)} ${n === 1 ? one : many}`;
const pc = (n) => pl(n, "row", "rows");
const pn = (n) => pl(n, "finding", "findings");

let state = null;
let filter = "all";
let codeFilter = "all";

const KIND = {
  ko: { 신규: "신규", 재발급: "재발급", 기재변경: "기재변경", 긴급: "긴급", 여행증명서: "여행증명서", 사실증명: "사실증명" },
  en: { 신규: "New", 재발급: "Reissue", 기재변경: "Amendment", 긴급: "Urgent", 여행증명서: "Travel certificate", 사실증명: "Fact certificate" },
};
const kindLabel = (k) => (k ? (KIND[EN ? "en" : "ko"][k] || k) : "—");

const d1 = (value) => Number(value).toFixed(1);
const clip = (s, n) => {
  const t = String(s || "");
  return t.length > n ? t.slice(0, n) + "…" : t;
};
const money = (v) => (v === null || v === undefined ? "—" : `${NF.format(v)}${EN ? "" : "원"}`);

const T = {
  ko: {
    ready: (s) => `대장 ${NF.format(s.stats.rows)}건 · 신규 ${NF.format(s.stats.fresh)} · 재발급 ${NF.format(s.stats.reissue)} · 수수료 어긋남 ${NF.format(s.stats.feeWrong)} · 미수령 ${NF.format(s.stats.pickupOpen)} · 기준일 ${s.ruleDate}`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 접수번호(또는 신청인) 열을 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v) => `규칙 ${v} · 신호 8`,
    axesNote: (p) => `${p} / 8 신호 만점`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 월말 대사와 유효기간 만료 안내입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      no_missing: { title: (d) => `접수번호가 없는 행 ${NF.format(d.n)}건`, text: () => `번호가 없으면 신청서·수수료 영수증·수령 대장을 서로 맞출 수 없습니다.` },
      person_missing: { title: (d) => `신청인 이름이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 이름이 없으면 여권 명의인과 신청서를 맞출 수 없습니다.` },
      birth_missing: { title: (d) => `생년월일이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 나이로 유효기간(10년·5년)이 갈립니다(시행령 제6조②).` },
      mode_unknown: { title: (d) => `신청방법을 알아보지 못한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 본인·대리·우편 가운데 하나로 적어 주세요.` },
      proxy_reason_missing: { title: (d) => `대리 신청인데 사유가 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 대리는 의전상 필요, 본인이 직접 신청할 수 없을 정도의 질병·장애·사고, 18세 미만 세 경우뿐입니다(시행규칙 제6조①).` },
      agent_missing: { title: (d) => `대리인 이름이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 대리인은 18세 이상이어야 하고 신분증을 내보여야 합니다(시행규칙 제6조②③).` },
      delegation_missing: { title: (d) => `위임장이 없는 대리 신청 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 대리 신청에는 신청인 또는 법정대리인의 신분증 사본과 위임장이 붙어야 합니다(시행규칙 제6조③).` },
      minor_consent_missing: { title: (d) => `법정대리인 동의가 없는 18세 미만 신청 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 18세 미만은 법정대리인의 동의를 받아 신청합니다(법 제9조④, 시행규칙 제6조의2).` },
      photo_missing: { title: (d) => `사진 촬영일이 없는 행 ${NF.format(d.n)}건`, text: () => `여권용 사진은 신청일 전 6개월 이내에 찍은 것이어야 합니다(시행령 제5조①).` },
      photo_unreadable: { title: (d) => `사진 촬영일을 읽지 못한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 사진일을 2026-10-20처럼 적어 주세요.` },
      photo_old: { title: (d) => `사진이 6개월을 넘긴 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 신청일까지 ${NF.format(d.days)}일입니다. 6개월 이내 촬영본이어야 합니다(시행령 제5조①).` },
      photo_size: { title: (d) => `사진 크기가 규격이 아닌 행 ${NF.format(d.n)}건`, text: () => `가로 3.5cm·세로 4.5cm가 규격입니다. 규격란에 “3.5x4.5/3.4”처럼 적어 주세요(시행령 제5조①).` },
      photo_head: { title: (d) => `머리 길이가 3.2~3.6cm를 벗어난 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${d.value === null || d.value === undefined ? "머리 길이가" : `${NF.format(d.value)}cm로`} 규격 밖입니다(시행령 제5조①).` },
      fee_missing: { title: (d) => `수수료가 비어 있는 행 ${NF.format(d.n)}건`, text: () => `수수료는 별표에 따라 유효기간·면수로 정해집니다(법 제22조, 시행령 별표).` },
      fee_wrong: { title: (d) => `수수료가 별표와 다른 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${money(d.value)}을 받았습니다. 이 구분의 별표 금액은 ${money(d.want)}입니다.` },
      paid_missing: { title: (d) => `납부일이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 수수료를 받았다면 납부일을 남겨야 수납과 교부를 맞출 수 있습니다.` },
      paid_before: { title: (d) => `납부일이 신청일보다 앞선 행 ${NF.format(d.n)}건`, text: () => `신청 전에 낸 수수료는 어느 신청의 납부인지 확인해야 합니다.` },
      years_missing: { title: (d) => `유효기간이 비어 있는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 일반여권 10년, 18세 미만 5년, 단수·긴급 1년입니다(법 제5조①, 시행령 제6조②).` },
      years_wrong: { title: (d) => `유효기간이 기준과 다른 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.value)}년으로 적혔습니다. 이 신청의 기준은 ${NF.format(d.want)}년입니다(시행령 제6조②).` },
      check_missing: { title: (d) => `결격 확인이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 교부 전에 발급 거부·제한 사유를 확인한 결과를 남겨야 합니다(법 제12조·제12조의2).` },
      check_late: { title: (d) => `결격 회신이 교부일보다 늦은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 확인 전에 교부했는지 순서를 봐야 합니다.` },
      refused_issued: { title: (d) => `거부·제한 사유가 있는데 교부한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 결격 확인란에 거부·제한이 적혀 있는데 교부일이 있습니다. 사유와 기간을 확인하세요.` },
      issue_missing: { title: (d) => `교부일이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 교부일이 없으면 수령 기한과 미수령 여부를 셀 수 없습니다.` },
      issue_before: { title: (d) => `교부일이 신청일보다 앞선 행 ${NF.format(d.n)}건`, text: () => `신청 전에 교부할 수는 없습니다. 두 날짜를 확인하세요.` },
      pickup_before: { title: (d) => `수령일이 교부일보다 앞선 행 ${NF.format(d.n)}건`, text: () => `교부 전에 수령할 수는 없습니다.` },
      unclaimed: { title: (d) => `6개월이 지나도록 수령하지 않은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 교부일부터 ${NF.format(d.days)}일입니다. 발급일부터 6개월이 지나도록 받아가지 않으면 효력을 잃습니다(법 제13조①2).` },
      pickup_proof: { title: (d) => `수령 증빙이 모자란 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — “${d.value || "—"}”로 적혔습니다. 대리 수령은 신분증 사본·위임장과 대리인 신분증이 필요합니다(시행규칙 제7조③).` },
      pickup_by_missing: { title: (d) => `수령자가 없는 행 ${NF.format(d.n)}건`, text: () => `본인·대리·우편 가운데 누가 받았는지 남겨야 합니다(시행규칙 제7조①).` },
      loss_report_missing: { title: (d) => `분실 신고일이 없는 재발급 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 분실로 재발급하려면 분실 신고가 먼저 있어야 합니다(시행령 제20조, 시행규칙 제11조).` },
      loss_after_apply: { title: (d) => `분실 신고가 신청보다 늦은 행 ${NF.format(d.n)}건`, text: () => `재발급 신청 뒤에 신고했다면 접수 경위를 남기세요.` },
      recheck_missing: { title: (d) => `재발급 확인이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 5년 내 2회 이상 분실하면 재발급 전에 경위를 확인합니다(법 제11조②).` },
      recheck_late: { title: (d) => `재발급 확인이 30일을 넘긴 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.days)}일 걸렸습니다. 확인기간은 특별한 사유가 없으면 30일 이내입니다(법 제11조②).` },
      returned_no: { title: (d) => `기존 여권을 반납하지 않은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 새 여권을 발급받으려면 소지한 여권을 반납해야 합니다(법 제19조②).` },
      returned_missing: { title: (d) => `반납 여부가 비어 있는 행 ${NF.format(d.n)}건`, text: () => `재발급·기재변경이면 기존 여권 반납 여부를 예·해당없음으로 남기세요(법 제19조②).` },
      retention_missing: { title: (d) => `보존기간이 비어 있는 행 ${NF.format(d.n)}건`, text: () => `신청서·수수료 기록·수령 기록은 기관 기록관리기준표에 따라 보존합니다.` },
      retention_zero: { title: (d) => `보존기간이 0년인 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.value)}년으로 적혔습니다. 발급·수령 기록은 증명 자료로 남습니다.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 월말 대사와 만료 3개월 전 안내입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      intake: "접수증과 대리 사유를 확인합니다. 대리는 의전·질병·18세 미만 세 경우뿐이고, 위임장과 신분증 사본이 붙어야 합니다.",
      photo: "사진 촬영일이 신청일 전 6개월 이내인지, 머리 길이가 3.2~3.6cm이고 3.5×4.5cm인지 확인합니다.",
      fee: "유효기간과 면수로 별표 금액을 확인합니다. 10년 58면 40,000원, 26면 37,000원, 5년은 35,000·32,000원, 단수 17,000원, 긴급 50,000원입니다.",
      term: "나이와 분실 이력으로 유효기간을 정합니다. 18세 미만 5년, 5년 내 2회 분실 5년, 3회 이상 2년입니다.",
      check: "교부 전에 거부·제한 사유 확인 결과와 회신일을 남기고, 거부·제한이면 교부하지 않습니다.",
      issue: "교부일부터 6개월 안에 수령했는지 봅니다. 지나면 효력을 잃으므로 명의인에게 먼저 알립니다.",
      loss: "분실 재발급은 분실 신고일을 먼저 적고, 5년 내 2회 이상이면 30일 안에 경위 확인을 마칩니다.",
      return: "새 여권을 내주기 전에 기존 여권을 반납받고, 반납한 여권은 구멍을 뚫어 보존할 수 있습니다(법 제19조③).",
    },
    report: (r) => [
      `여권 대장 ${NF.format(r.stats.rows)}건을 신청·대리, 사진 규격, 수수료, 유효기간, 심사·결격, 교부·수령, 분실·재발급, 반납·보존의 여덟 신호에 견주었습니다(기준일 ${r.ruleDate}).`,
      `신청구분은 신규 ${NF.format(r.stats.fresh)}건·재발급 ${NF.format(r.stats.reissue)}건·기재변경 ${NF.format(r.stats.amend)}건·긴급·여행증명서·사실증명 ${NF.format(r.stats.urgent)}건입니다. 수수료가 별표와 다른 행은 ${NF.format(r.stats.feeWrong)}건, 교부 뒤 아직 수령하지 않은 행은 ${NF.format(r.stats.pickupOpen)}건입니다.`,
      `지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이며, 행당 점수 평균은 ${d1(r.stats.avgRow)}점, 가장 낮은 행은 ${r.stats.worst ? `${r.stats.worst.i}번 “${r.stats.worst.title}” ${d1(r.stats.worst.score)}점` : "—"}입니다. 판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `사진이 6개월을 넘긴 행 ${NF.format(r.stats.photoLate)}건, 6개월이 지나도록 수령하지 않은 행 ${NF.format(r.stats.unclaimed)}건, 보존기간이 비어 있는 행 ${NF.format(r.stats.retentionMissing)}건입니다. 이 도구는 사진 규격(시행령 제5조①), 유효기간(시행령 제6조②), 수수료 별표, 대리 신청(시행규칙 제6조), 6개월 미수령 효력상실(법 제13조①2), 재발급 확인 30일(법 제11조②), 기존 여권 반납(법 제19조②)을 기준으로 셉니다.`,
      `이 도구는 대장에 적힌 날짜·금액·표시만 셉니다. 발급 여부나 결격 여부를 새로 판정하지 않으며, 심사 담당 공무원과 기관의 판단이 우선합니다. 이 페이지는 감사나 평가가 아닙니다.`,
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedTxt: "텍스트를 저장했습니다.",
    savedJson: "JSON을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "2MB가 넘는 파일입니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}건`,
    stageNote: (full) => `${NF.format(full)} / ${NF.format(state ? state.stats.rows : 0)}건이 여덟 단계를 모두 채움`,
    dueNote: (n) => `${NF.format(n)}건 · 오늘 2026-12-10`,
    dueLegend: "사진→신청은 사진 촬영일에서 신청일까지의 날수(183일 초과면 붉게), 교부→수령은 교부일에서 수령일까지의 날수, 미수령은 교부 뒤 오늘까지 지난 날수입니다. 붉은 칸은 사진이 6개월을 넘겼거나, 수수료·유효기간이 별표와 다르거나, 6개월이 지나도록 수령하지 않았거나, 반납·보존이 비어 있는 자리입니다.",
    dueEmpty: "대장을 읽지 못했습니다.",
    identNote: (n) => `${NF.format(n)}건`,
    identHint: (n) => (n ? `${NF.format(n)}건을 보여 줍니다. “신청”은 대리·동의 문제, “사진”은 촬영일·규격 문제, “수수료”는 별표 금액과 납부, “기간”은 유효기간, “심사”는 결격 확인, “교부”는 6개월 미수령·수령 증빙, “분실”은 분실 신고·재발급 확인, “반납”은 기존 여권·보존기간 문제입니다.` : "—"),
    band: {
      ready: "신청·사진·수수료·교부가 갖춰진 대장 — 남은 것은 월말 대사",
      partial: "처리는 했지만 사진·수령·반납 기록이 얇은 대장",
      poor: "아직 대사할 수 없는 목록 — 신청일과 교부일부터 세우세요",
      blocked: "수수료·유효기간이 어긋나거나 6개월 미수령·미반납이 있는 대장 — 그 행부터 보세요",
    },
    verdict: { intake: "신청", photo: "사진", fee: "수수료", term: "기간", check: "심사", issue: "교부", loss: "분실", return: "반납", clear: "정상" },
    countCell: (n) => NF.format(n),
    gapCell: (d) => (d === null || d === undefined ? "—" : EN ? `${NF.format(d)} d` : `${NF.format(d)}일`),
    feeCell: (row) => (row.cells.fee === null ? "—" : money(row.cells.fee)),
    openCell: (row) => {
      if (row.cells.issue === null) return "—";
      if (row.cells.pickup !== null) return EN ? "collected" : "수령";
      if (row.cells.openGap === null) return "—";
      return EN ? `${NF.format(row.cells.openGap)} d` : `${NF.format(row.cells.openGap)}일`;
    },
    keepCell: (row) => (row.cells.retention === null ? "—" : `${NF.format(row.cells.retention)}${EN ? " yr" : "년"}`),
    returnCell: (row) => {
      const v = String(row.cells.returned || "").trim();
      if (!v) return "—";
      if (/^(아니오|미반납|no|not)$/i.test(v)) return EN ? "not returned" : "미반납";
      return EN ? "returned" : "반납";
    },
    yearCell: (row) => (row.cells.years === null ? "—" : `${NF.format(row.cells.years)}${EN ? " yr" : "년"}`),
  },
  en: {
    ready: (s) => `${pc(s.stats.rows)} · ${NF.format(s.stats.fresh)} new · ${NF.format(s.stats.reissue)} reissue · ${NF.format(s.stats.feeWrong)} fee mismatches · ${NF.format(s.stats.pickupOpen)} uncollected · reference ${s.ruleDate}`,
    empty: "Waiting for a register.",
    noDoc: "No register to judge.",
    badHeader: "No case number (or applicant) column in the header. Put column names on the first line.",
    emptyTable: "The register has no rows to read.",
    scoreNote: (v) => `rules ${v} · 8 signals`,
    axesNote: (p) => `${p} / 8 signals full`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "No finding was raised. What remains is the month-end reconciliation and the expiry notice.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      no_missing: { title: (d) => `${NF.format(d.n)} rows without a case number`, text: () => `Without a number the form, the fee receipt and the pickup entry cannot be matched.` },
      person_missing: { title: (d) => `${NF.format(d.n)} rows without an applicant name`, text: (d) => `“${d.sample || "—"}” — without a name the holder cannot be matched to the form.` },
      birth_missing: { title: (d) => `${NF.format(d.n)} rows without a date of birth`, text: (d) => `“${d.sample || "—"}” — age decides whether validity is 10 or 5 years (Decree art. 6(2)).` },
      mode_unknown: { title: (d) => `${NF.format(d.n)} rows with an unreadable channel`, text: (d) => `“${d.sample || "—"}” — write self, proxy or post.` },
      proxy_reason_missing: { title: (d) => `${NF.format(d.n)} proxy applications without a reason`, text: (d) => `“${d.sample || "—"}” — a proxy is allowed only for protocol, illness, disability or accident preventing attendance, or a person under 18 (Rule art. 6(1)).` },
      agent_missing: { title: (d) => `${NF.format(d.n)} rows without the agent's name`, text: (d) => `“${d.sample || "—"}” — an agent must be 18 or older and show an ID (Rule art. 6(2)–(3)).` },
      delegation_missing: { title: (d) => `${NF.format(d.n)} proxy applications without a letter of authority`, text: (d) => `“${d.sample || "—"}” — a proxy application carries a copy of the applicant's or guardian's ID and a letter of authority (Rule art. 6(3)).` },
      minor_consent_missing: { title: (d) => `${NF.format(d.n)} applications under 18 without guardian consent`, text: (d) => `“${d.sample || "—"}” — a person under 18 applies with the legal guardian's consent (Act art. 9(4), Rule art. 6-2).` },
      photo_missing: { title: (d) => `${NF.format(d.n)} rows without a photo date`, text: () => `The passport photograph must be taken within six months before the application (Decree art. 5(1)).` },
      photo_unreadable: { title: (d) => `${NF.format(d.n)} rows with an unreadable photo date`, text: (d) => `“${d.sample || "—"}” — write the date as 2026-10-20.` },
      photo_old: { title: (d) => `${NF.format(d.n)} photographs older than six months`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.days)} days before the application. It must be within six months (Decree art. 5(1)).` },
      photo_size: { title: (d) => `${NF.format(d.n)} photographs off the size`, text: () => `The size is 3.5 cm by 4.5 cm. Write the spec as “3.5x4.5/3.4” (Decree art. 5(1)).` },
      photo_head: { title: (d) => `${NF.format(d.n)} photographs with the head outside 3.2–3.6 cm`, text: (d) => `“${d.sample || "—"}” — ${d.value === null || d.value === undefined ? "the head length is" : `${NF.format(d.value)} cm is`} outside the range (Decree art. 5(1)).` },
      fee_missing: { title: (d) => `${NF.format(d.n)} rows without a fee`, text: () => `The fee follows the annexed table by validity and page count (Act art. 22, Decree annex).` },
      fee_wrong: { title: (d) => `${NF.format(d.n)} fees that differ from the annexed table`, text: (d) => `“${d.sample || "—"}” — ${money(d.value)} was taken; the table gives ${money(d.want)} for this type.` },
      paid_missing: { title: (d) => `${NF.format(d.n)} rows without a payment date`, text: (d) => `“${d.sample || "—"}” — record the payment date so the receipt and the issue can be matched.` },
      paid_before: { title: (d) => `${NF.format(d.n)} payments dated before the application`, text: () => `A fee paid before the application has to be tied to an application.` },
      years_missing: { title: (d) => `${NF.format(d.n)} rows without validity`, text: (d) => `“${d.sample || "—"}” — 10 years for an ordinary passport, 5 under 18, 1 for a single-entry or urgent passport (Act art. 5(1), Decree art. 6(2)).` },
      years_wrong: { title: (d) => `${NF.format(d.n)} rows with the wrong validity`, text: (d) => `“${d.sample || "—"}” — recorded as ${NF.format(d.value)} years; this application takes ${NF.format(d.want)} (Decree art. 6(2)).` },
      check_missing: { title: (d) => `${NF.format(d.n)} rows without a screening result`, text: (d) => `“${d.sample || "—"}” — record the refusal or restriction check before issue (Act art. 12, 12-2).` },
      check_late: { title: (d) => `${NF.format(d.n)} screening replies dated after issue`, text: (d) => `“${d.sample || "—"}” — check the order of the screening and the issue.` },
      refused_issued: { title: (d) => `${NF.format(d.n)} rows issued despite a refusal or restriction`, text: (d) => `“${d.sample || "—"}” — the screening column records a refusal but an issue date exists. Check the ground and the period.` },
      issue_missing: { title: (d) => `${NF.format(d.n)} rows without an issue date`, text: (d) => `“${d.sample || "—"}” — without it neither the pickup period nor the unclaimed count can be computed.` },
      issue_before: { title: (d) => `${NF.format(d.n)} rows issued before the application`, text: () => `A passport cannot be issued before it is applied for. Check both dates.` },
      pickup_before: { title: (d) => `${NF.format(d.n)} rows collected before issue`, text: () => `A passport cannot be collected before it is issued.` },
      unclaimed: { title: (d) => `${NF.format(d.n)} passports uncollected after six months`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.days)} days since issue. A passport not collected within six months of issue loses its effect (Act art. 13(1)2).` },
      pickup_proof: { title: (d) => `${NF.format(d.n)} rows with insufficient pickup proof`, text: (d) => `“${d.sample || "—"}” — recorded as “${d.value || "—"}”. A proxy collection needs an ID copy, a letter and the agent's ID (Rule art. 7(3)).` },
      pickup_by_missing: { title: (d) => `${NF.format(d.n)} rows without a collector`, text: () => `Record whether the holder, a proxy or the post collected it (Rule art. 7(1)).` },
      loss_report_missing: { title: (d) => `${NF.format(d.n)} loss reissues without a loss report`, text: (d) => `“${d.sample || "—"}” — a loss reissue starts with the loss report (Decree art. 20, Rule art. 11).` },
      loss_after_apply: { title: (d) => `${NF.format(d.n)} loss reports dated after the application`, text: () => `If the report came after the application, note how it arrived.` },
      recheck_missing: { title: (d) => `${NF.format(d.n)} reissues without the prior check`, text: (d) => `“${d.sample || "—"}” — two or more losses within five years are checked before reissue (Act art. 11(2)).` },
      recheck_late: { title: (d) => `${NF.format(d.n)} reissue checks after 30 days`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.days)} days. The check is due within 30 days absent a special reason (Act art. 11(2)).` },
      returned_no: { title: (d) => `${NF.format(d.n)} rows where the old passport was not returned`, text: (d) => `“${d.sample || "—"}” — a new passport requires the old one to be surrendered (Act art. 19(2)).` },
      returned_missing: { title: (d) => `${NF.format(d.n)} rows with no return entry`, text: () => `For a reissue or amendment, record the return of the old passport as yes or not applicable (Act art. 19(2)).` },
      retention_missing: { title: (d) => `${NF.format(d.n)} rows without a retention period`, text: () => `Forms, fee records and pickup records follow the institution's records schedule.` },
      retention_zero: { title: (d) => `${NF.format(d.n)} rows with zero retention`, text: (d) => `“${d.sample || "—"}” — recorded as ${NF.format(d.value)} years; issue and pickup records are the evidence.` },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points were lost. What remains is the month-end reconciliation and the notice three months before expiry.",
    fixNote: (n) => `${pn(n)} to check`,
    next: {
      intake: "Check the receipt and the proxy reason. A proxy is allowed only for protocol, illness or a person under 18, with a letter and an ID copy.",
      photo: "Check the photo was taken within six months before the application, with a head of 3.2–3.6 cm on a 3.5×4.5 cm print.",
      fee: "Read the annexed fee by validity and pages: 40,000 won for 10 years at 58 pages, 37,000 at 26; 35,000 and 32,000 for five years; 17,000 single-entry; 50,000 urgent.",
      term: "Set validity by age and loss history: 5 years under 18, 5 years after two losses in five years, 2 years after three.",
      check: "Record the refusal and restriction check with its date before issue, and do not issue where one applies.",
      issue: "Check collection within six months of issue. Past that the passport loses effect, so call the holder first.",
      loss: "For a loss reissue record the loss report first, and finish the prior check within 30 days when there were two or more losses in five years.",
      return: "Take back the old passport before handing over the new one; a surrendered passport may be punched and kept (Act art. 19(3)).",
    },
    report: (r) => [
      `${pc(r.stats.rows)} were set against eight signals — application and proxy, photograph, fee, validity, screening, issue and pickup, loss and reissue, return and retention (reference ${r.ruleDate}).`,
      `By type: ${NF.format(r.stats.fresh)} new, ${NF.format(r.stats.reissue)} reissue, ${NF.format(r.stats.amend)} amendment and ${NF.format(r.stats.urgent)} urgent, travel or fact certificates. ${NF.format(r.stats.feeWrong)} rows take a fee other than the annexed amount and ${NF.format(r.stats.pickupOpen)} issued passports are uncollected.`,
      `${NF.format(r.stats.findings)} findings (high ${NF.format(r.stats.highCount)}, medium ${NF.format(r.stats.medCount)}, low ${NF.format(r.stats.lowCount)}). The average row scores ${d1(r.stats.avgRow)}; the lowest is ${r.stats.worst ? `row ${r.stats.worst.i} “${r.stats.worst.title}” at ${d1(r.stats.worst.score)}` : "—"}. The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `${NF.format(r.stats.photoLate)} rows carry a photograph older than six months, ${NF.format(r.stats.unclaimed)} were uncollected past six months and ${NF.format(r.stats.retentionMissing)} leave retention blank. The tool counts the photo rule (Decree art. 5(1)), validity (Decree art. 6(2)), the fee annex, proxy applications (Rule art. 6), uncollected passports (Act art. 13(1)2), the 30-day reissue check (Act art. 11(2)) and the return of the old passport (Act art. 19(2)).`,
      `The tool only counts the dates, amounts and marks written in the register. It does not decide whether a passport should be issued or whether a ground applies; the screening officer and the institution decide. This page is not an audit or an evaluation.`,
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Please select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedTxt: "Text saved.",
    savedJson: "JSON saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `${NF.format(n)} rows read.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} rows`,
    stageNote: (full) => `${NF.format(full)} / ${NF.format(state ? state.stats.rows : 0)} complete all eight stages`,
    dueNote: (n) => `${NF.format(n)} rows · today 2026-12-10`,
    dueLegend: "Photo→application is the days from the photograph to the application (red past 183); issue→pickup the days to collection; uncollected the days since issue to today. A red cell marks a photograph older than six months, a fee or validity away from the table, a passport uncollected past six months, or a blank return or retention entry.",
    dueEmpty: "No rows could be read.",
    identNote: (n) => `${NF.format(n)} rows`,
    identHint: (n) => (n ? `Showing ${NF.format(n)}. “Application” covers proxy and consent, “Photo” the date and size, “Fee” the annexed amount and payment, “Term” validity, “Screening” the refusal check, “Issue” uncollected passports and pickup proof, “Loss” the loss report and reissue check, “Return” the old passport and retention.` : "—"),
    band: {
      ready: "A register with application, photo, fee and issue in place — what remains is the month-end reconciliation.",
      partial: "The applications were handled, but the photo, pickup and return entries are thin.",
      poor: "Not yet a register to reconcile — start from the application and issue dates.",
      blocked: "Fees or validity away from the table, or a passport uncollected or unreturned — look at that row first.",
    },
    verdict: { intake: "Application", photo: "Photo", fee: "Fee", term: "Term", check: "Screening", issue: "Issue", loss: "Loss", return: "Return", clear: "Clear" },
    countCell: (n) => NF.format(n),
    gapCell: (d) => (d === null || d === undefined ? "—" : `${NF.format(d)} d`),
    feeCell: (row) => (row.cells.fee === null ? "—" : NF.format(row.cells.fee)),
    openCell: (row) => {
      if (row.cells.issue === null) return "—";
      if (row.cells.pickup !== null) return "collected";
      if (row.cells.openGap === null) return "—";
      return `${NF.format(row.cells.openGap)} d`;
    },
    keepCell: (row) => (row.cells.retention === null ? "—" : `${NF.format(row.cells.retention)} yr`),
    returnCell: (row) => {
      const v = String(row.cells.returned || "").trim();
      if (!v) return "—";
      if (/^(no|not|아니오|미반납)$/i.test(v)) return "not returned";
      return "returned";
    },
    yearCell: (row) => (row.cells.years === null ? "—" : `${NF.format(row.cells.years)} yr`),
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function renderEmpty() {
  state = null;
  $("#score").textContent = "—";
  $("#grade").textContent = "—";
  $("#score-note").textContent = "—";
  $("#axes-note").textContent = "—";
  $("#gate").textContent = "—";
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  $("#axis-bars").innerHTML = "";
  $("#findings").innerHTML = "";
  $("#row-chart").innerHTML = "";
  $("#due-table tbody").innerHTML = "";
  $("#stage-grid").innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#fix-cards").innerHTML = "";
  $("#fix-list").innerHTML = "";
  $("#report-body").innerHTML = "";
  for (const id of ["#k-rows", "#k-late", "#k-fee", "#k-open", "#k-keep"]) $(id).textContent = "—";
  $("#map-note").textContent = "—";
  $("#due-note").textContent = "—";
  $("#stage-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#fix-note").textContent = "—";
  $("#input-status").textContent = t.empty;
}

function run() {
  const text = $("#doc-text").value;
  if (!text.trim()) { renderEmpty(); return; }
  const r = analyze(text);
  if (!r.ok) {
    renderEmpty();
    $("#input-status").textContent = r.error === "header" ? t.badHeader : r.error === "empty" ? t.emptyTable : t.noDoc;
    return;
  }
  state = r;
  render();
}

function render() {
  const r = state;
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max - 0.05).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderRowChart(r);
  renderDue(r);
  renderStages(r);
  renderIdentTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max - 0.05 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderRowChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.rows);
  for (const row of r.rows) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = row.score >= 90 ? "ok" : row.score >= 75 ? "watch" : "tight";
    el.title = `${row.i}. ${row.title} — ${row.score}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = String(row.i).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(row.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.rows);
  $("#k-late").textContent = t.countCell(r.stats.photoLate);
  $("#k-fee").textContent = t.countCell(r.stats.feeWrong);
  $("#k-open").textContent = t.countCell(r.stats.pickupOpen);
  $("#k-keep").textContent = t.countCell(r.stats.retentionMissing);
}

function renderDue(r) {
  const tb = $("#due-table tbody");
  tb.innerHTML = "";
  $("#due-note").textContent = r.rows.length ? t.dueNote(r.rows.length) : t.dueEmpty;
  $("#due-legend").textContent = t.dueLegend;
  for (const row of r.rows) {
    const tr = document.createElement("tr");
    const off = row.flags.photo || row.flags.fee || row.flags.term || row.flags.issue || row.flags.return;
    if (off) tr.dataset.k = "over";
    const cells = [
      [clip(row.title, 26), ""],
      [kindLabel(row.kind), row.flags.intake ? "over" : ""],
      [t.gapCell(row.cells.photoGap), row.flags.photo ? "over" : ""],
      [t.feeCell(row), row.flags.fee ? "over" : ""],
      [t.openCell(row), row.flags.issue ? "over" : ""],
      [t.returnCell(row), row.flags.return ? "over" : ""],
      [t.keepCell(row), row.flags.return ? "over" : ""],
    ];
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls === "over") td.dataset.k = "over";
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function verdictOf(row) {
  for (const a of AXES) if (row.flags[a.key]) return a.key;
  return "clear";
}

function renderStages(r) {
  const box = $("#stage-grid");
  box.innerHTML = "";

  const head = document.createElement("div");
  head.className = "qhead";
  const h0 = document.createElement("span");
  h0.textContent = EN ? "Applicant" : "신청인";
  head.appendChild(h0);
  for (const st of STAGES) {
    const s = document.createElement("span");
    s.textContent = EN ? st.en : st.ko;
    head.appendChild(s);
  }
  const hVal = document.createElement("span");
  hVal.textContent = EN ? "Verdict" : "판정";
  head.appendChild(hVal);
  box.appendChild(head);

  let full = 0;
  for (const row of r.rows) {
    const filled = AXES.filter((a) => !row.flags[a.key]).length;
    if (filled === 8) full++;
    const verdict = verdictOf(row);
    const el = document.createElement("div");
    el.className = "qrow";
    el.dataset.k = filled === 8 ? "ok" : "short";
    el.title = `${row.title} — ${t.verdict[verdict] || verdict}`;
    const name = document.createElement("span");
    name.className = "qrow__name";
    name.textContent = clip(row.title, 18);
    el.appendChild(name);
    for (const stage of STAGES) {
      const cell = document.createElement("span");
      cell.className = "cell";
      const bad = row.flags[stage.key];
      cell.dataset.k = bad ? "late" : "stage";
      cell.dataset.on = bad ? "0" : "1";
      cell.style.margin = "0 auto";
      el.appendChild(cell);
    }
    const val = document.createElement("span");
    val.className = "qrow__val";
    val.textContent = t.verdict[verdict] || verdict;
    el.appendChild(val);
    box.appendChild(el);
  }
  $("#stage-note").textContent = t.stageNote(full);
}

function renderIdentTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.filter((row) => (codeFilter === "all" ? true : row.flags[codeFilter]));
  $("#ident-note").textContent = t.identNote(rows.length);
  $("#ident-hint").textContent = t.identHint(rows.length);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = EN ? "No row matches this filter." : "조건에 맞는 행이 없습니다.";
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const verdict = verdictOf(row);
    const cells = [
      [clip(row.title, 26), ""],
      [kindLabel(row.kind), row.flags.intake ? "bad" : ""],
      [t.gapCell(row.cells.photoGap), row.flags.photo ? "bad" : ""],
      [t.feeCell(row), row.flags.fee ? "bad" : ""],
      [t.openCell(row), row.flags.issue ? "bad" : ""],
      [t.verdict[verdict] || verdict, verdict === "clear" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    const n = t.next[s.key];
    next.textContent = typeof n === "function" ? n(r) : n;
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#scorecard").scrollIntoView({ behavior: "smooth", block: "start" });
}

function findingsJson(r) {
  return JSON.stringify({
    tool: "passline",
    version: r.version,
    ruleDate: r.ruleDate,
    score: r.score,
    grade: r.grade,
    band: r.band,
    axes: r.axes,
    stats: r.stats,
    findings: r.findings,
    rows: r.rows,
  }, null, 2);
}

function findingsMd(r) {
  const lines = [
    EN ? `# Passport register report — ${r.score.toFixed(1)} ${r.grade}` : `# 여권 발급 대장 판정 — ${r.score.toFixed(1)} ${r.grade}`,
    "",
    ...t.report(r).map((l, i) => `${i + 1}. ${l}`),
    "",
    EN ? "## Findings" : "## 지적",
    "",
    ...r.findings.map((f) => {
      const { title, text } = findingText(f);
      return `- **${t.sev[f.severity]}** ${title} — ${text}`;
    }),
    "",
    EN ? "## Per row" : "## 행별",
    "",
    `| ${EN ? "No." : "행"} | ${EN ? "Applicant" : "신청인"} | ${EN ? "Type" : "구분"} | ${EN ? "Score" : "점수"} |`,
    "|---|---|---|---|",
    ...r.rows.map((row) => `| ${row.i} | ${row.title} | ${kindLabel(row.kind)} | ${d1(row.score)} |`),
  ];
  return lines.join("\n") + "\n";
}

function wire() {
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    renderEmpty();
  });
  $("#run-btn").addEventListener("click", run);
  $("#doc-text").addEventListener("input", () => {
    clearTimeout(wire._t);
    wire._t = setTimeout(run, 350);
  });
  $("#file-input").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { $("#input-status").textContent = t.fileBig; return; }
    try {
      $("#doc-text").value = await file.text();
      run();
      $("#input-status").textContent = t.fileOk(state ? state.stats.rows : 0);
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });
  for (const b of $$("#sample-bad, #sample-bad-2")) b.addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));
  for (const b of $$(".seg")) {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      for (const x of $$(".seg")) x.setAttribute("aria-pressed", x === b ? "true" : "false");
      if (state) renderFindings(state);
    });
  }
  for (const b of $$(".seg2")) {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      for (const x of $$(".seg2")) x.setAttribute("aria-pressed", x === b ? "true" : "false");
      if (state) renderIdentTable(state);
    });
  }
  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-txt").addEventListener("click", () => { if (state) { download("passline-report.txt", reportText(), "text/plain;charset=utf-8"); $("#report-status").textContent = t.savedTxt; } });
  $("#export-json").addEventListener("click", () => { if (state) { download("passline-report.json", findingsJson(state), "application/json;charset=utf-8"); $("#report-status").textContent = t.savedJson; } });
  $("#export-md").addEventListener("click", () => { if (state) { download("passline-report.md", findingsMd(state), "text/markdown;charset=utf-8"); $("#report-status").textContent = t.savedMd; } });
  $("#export-csv").addEventListener("click", () => { if (state) { download("passline-rows.csv", toCsv(state), "text/csv;charset=utf-8"); $("#report-status").textContent = t.savedCsv; } });
  $("#print-report").addEventListener("click", () => window.print());
  useSample("bad", false);
}

wire();
