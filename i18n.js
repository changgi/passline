/*!
 * i18n.js — KO/EN bilingual overlay, zero network requests. (i18n.template v2.1 런타임)
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Language resolution: ?lang=ko|en → localStorage i18n-lang → timezone/language.
 */
(function () {
  'use strict';

  var DICT = {
    "여권 대장 넣기로 바로 가기": "Skip to the passport register",
    "여권 발급·수령 대장": "Passport issue and pickup register",
    "여권 대장": "Register",
    "판정": "Verdict",
    "행별": "By row",
    "할 일": "To do",
    "보고서": "Report",
    "기준": "Rules",
    "사진은 신청 전 여섯 달,": "A photograph six months old,",
    "여권은 교부 뒤 여섯 달 안에": "a passport six months after issue",
    "여권 대장은 발급 건수보다 그 앞뒤의 여섯 달에서 어긋납니다. 신청일 전 6개월 안에 찍은 사진, 유효기간·면수로 정해지는 별표 수수료, 18세 미만 5년과 분실 이력에 따른 10년·5년·2년, 대리 신청의 세 가지 사유와 위임장, 교부 전 결격 확인, 교부일부터 6개월이 지나도록 받아가지 않은 여권의 효력상실, 5년 내 두 번 잃은 사람의 30일 확인, 새 여권을 내주기 전의 기존 여권 반납 — 어느 하나가 비면 발급은 사실이 아니라 기록의 빈칸이 됩니다. 이 도구는 기관의 여권 대장 한 장을 여덟 신호에 견주어, 사진이 오래된 행, 별표와 다른 수수료, 6개월 넘게 쌓인 미수령 여권, 반납되지 않은 기존 여권을 행 번호로 먼저 짚습니다. 대장은 저장되지도 전송되지도 않습니다.": "A passport register slips in the six months on either side of the issue rather than in the issue count itself. A photograph taken within six months before the application, the fee the annexed table sets by validity and pages, 10 years for an adult and 5 under 18 and 2 after three losses, the three grounds for a proxy with a letter of authority, the refusal check before issue, a passport that loses its effect when not collected within six months of issue, the 30-day check before reissuing to someone who lost two passports in five years, and the surrender of the old passport before the new one is handed over — leave one out and the issue becomes a blank in the record rather than a fact. This tool sets one register against eight signals and points, row by row, to the old photograph, the fee away from the table, the passport left uncollected past six months and the old passport never returned. The register is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 여권 대장 넣기": "Check my own register",
    "판정 기준": "How it judges",
    "표본 행": "sample rows",
    "판정 신호": "signals",
    "대장 항목": "register fields",
    "전송": "network",
    "표본 · 가상 여권 대장 10건": "Sample · 10 fictional applications",
    "10행 · 27열": "10 rows · 27 columns",
    "지적 17건": "17 findings",
    "사진 4": "Photo 4",
    "신청 2": "Application 2",
    "수수료 2": "Fee 2",
    "심사 1": "Screening 1",
    "교부 1": "Issue 1",
    "신청인": "Applicant",
    "어긋난 자리": "Where it slips",
    "김민수": "Kim Minsu",
    "사진": "Photo",
    "사진이 신청일까지 196일": "Photograph taken 196 days before",
    "정민호": "Jeong Minho",
    "교부 204일 뒤에도 수령 없음": "204 days since issue, not collected",
    "강현우": "Kang Hyeonu",
    "수수료": "Fee",
    "긴급여권에 30,000원 수납": "30,000 won taken for an urgent passport",
    "사진 6개월 초과 4건": "4 photographs past six months",
    "수수료 어긋남 4건": "4 fees away from the table",
    "미수령 1건": "1 uncollected",
    "01 — 여권 대장": "01 — Register",
    "신청 한 건에 한 줄이면 됩니다": "One line per application is enough",
    "머리글 한 줄과 신청 건당 한 줄입니다. 쉼표와 탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 신청일은 접수한 날, 사진촬영일은 여권용 사진을 찍은 날입니다. 사진규격은 “3.5x4.5/3.4”처럼 가로·세로·머리 길이를 적어 주세요. 유효기간은 년수(10·5·1), 면수는 26·58입니다. 결격 확인은 확인·해당없음·거부·제한 가운데 하나로 적고, 재발급으로 분실 이력이 있으면 비고에 “분실 2회”처럼 적어 주세요. 판정 기준일은 2026-12-10입니다. 대장은 브라우저 안에서만 읽습니다.": "One header line and one line per application. Commas and tabs are both read, and a table pasted from a spreadsheet works. The application date is the day it was accepted; the photo date is when the passport photograph was taken. Write the photo spec as “3.5x4.5/3.4” — width, height and head length. Validity is in years (10, 5, 1) and pages are 26 or 58. Write the screening as clear, none, refused or restricted, and record a loss history in the note as “lost twice”. The reference date is 2026-12-10. The register is read only inside the browser.",
    "여권 발급·재발급·수령 대장": "Passport issue, reissue and pickup register",
    "대장 파일 고르기": "Choose a register file",
    "표본 — 어긋난 대장": "Sample — a register that slips",
    "표본 — 바로 선 대장": "Sample — a register in order",
    "판정하기": "Judge",
    "비우기": "Clear",
    "머리글 예 — 접수번호, 신청인, 생년월일, 신청구분, 면수, 유효기간, 신청일, 신청방법, 대리사유, 대리인, 위임장, 법정대리인동의, 사진촬영일, 사진규격, 수수료, 납부일, 결격확인, 결격회신일, 교부일, 수령일, 수령자, 수령증빙, 기존여권반납, 분실신고일, 재발급확인일, 보존기간, 비고. 열 이름이 조금 달라도 알아보고, 없는 열은 건너뜁니다.": "Header example — case no, applicant, date of birth, application type, pages, validity, applied on, mode, proxy reason, agent, letter of authority, guardian consent, photo date, photo spec, fee, paid on, screening, screening date, issued on, collected on, collected by, pickup proof, old passport returned, loss reported on, reissue check, retention, note. Slightly different column names are recognised, and missing columns are skipped.",
    "02 — 판정": "02 — Verdict",
    "이 대장은 발급한 사실을 증명하는가": "Does this register prove what was issued",
    "여덟 신호는 각각 다른 자리를 봅니다. 신청·대리는 본인 신청인지, 대리라면 세 사유 가운데 하나에 위임장과 법정대리인 동의가 붙었는지, 사진은 신청일 전 6개월 이내에 규격대로 찍혔는지, 수수료는 유효기간·면수의 별표 금액과 같은지, 유효기간은 나이와 분실 이력에 맞는지, 심사는 교부 전에 결격을 확인했는지, 교부·수령은 6개월 안에 받아갔는지, 분실·재발급은 신고일과 30일 확인이 있는지, 반납·보존은 기존 여권을 받고 보존기간을 채웠는지입니다. 각 신호는 그 신호에 걸린 행의 비율만큼 점수를 잃습니다.": "Each of the eight signals looks somewhere else. Application and proxy: did the holder apply in person, or on one of the three grounds with a letter and guardian consent. Photograph: taken within six months before the application and to spec. Fee: the annexed amount for this validity and page count. Validity: what the age and loss history call for. Screening: was the refusal and restriction check made before issue. Issue and pickup: collected within six months. Loss and reissue: the loss report and the 30-day check. Return and retention: the old passport taken back and a retention period filled. Each signal loses points in proportion to the rows it catches.",
    "대장 점수": "Register score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "여덟 신호": "Eight signals",
    "발견한 것": "What it found",
    "전체": "All",
    "03 — 행별": "03 — By row",
    "어느 건부터 확인할까": "Which application to look at first",
    "막대 하나가 신청 한 건이고, 길이는 그 행에 신청·사진·수수료·기간·심사·교부·분실·반납이 얼마나 붙었는지입니다. 그 아래 표가 이 도구의 중심입니다 — 사진을 찍은 날부터 신청일까지 며칠이었는지, 수납한 수수료가 얼마인지, 교부한 뒤 며칠이 지나도록 받아가지 않았는지, 기존 여권을 반납했는지 나란히 놓고 확인이 필요한 칸을 붉게 표시합니다. 마지막 단계 판은 행마다 여덟 단계를 놓고 대장에 기록이 있는 단계를 채웁니다.": "One bar is one application, and its length is how much of application, photograph, fee, validity, screening, issue, loss and return the row carries. The table below is the centre of the tool: days from the photograph to the application, the fee taken, how long a passport has sat uncollected since issue and whether the old one came back, side by side, with the cells to check in red. The last panel lays out eight stages per row and fills the stages the register records.",
    "행별 완성도": "Completeness by row",
    "90점 이상": "90 and above",
    "75–90점": "75–90",
    "75점 미만": "below 75",
    "행": "Rows",
    "사진 6개월 초과": "Photograph over six months",
    "수수료 어긋남": "Fee mismatches",
    "교부 뒤 미수령": "Uncollected after issue",
    "보존기간 없음": "No retention",
    "행별 사진·수수료·수령·반납": "Photograph, fee, pickup and return by row",
    "구분": "Type",
    "사진→신청": "Photo→application",
    "교부→수령": "Issue→pickup",
    "반납": "Return",
    "보존": "Keep",
    "단계 판 — 신청에서 반납까지": "Stage panel — application to return",
    "기록 있음": "Recorded",
    "기록 없음": "Not recorded",
    "어긋남·기한 지남": "Off or past its date",
    "신청인·구분·사진·수수료·판정": "Applicant, type, photo, fee and verdict",
    "신청": "Application",
    "기간": "Validity",
    "심사": "Screening",
    "교부": "Issue",
    "분실": "Loss",
    "04 — 할 일": "04 — To do",
    "이번 주에 볼 세 가지": "Three things to look at this week",
    "점수를 가장 많이 잃은 신호부터 정합니다. 사진이 오래됐다면 같은 사진으로 다시 접수하지 않도록 명의인께 새로 찍어 오시라고 안내하세요. 수수료가 별표와 다르면 납부액과 구분을 다시 맞추고, 더 낸 경우에는 반환 사유를 남깁니다(시행령 제38조③). 유효기간이 틀렸다면 나이와 분실 이력을 확인해 재교부 여부를 정합니다. 교부 뒤 6개월이 지난 여권은 효력이 없으므로 명의인에게 먼저 알리고 미수령 사유를 남깁니다. 기존 여권을 받지 않았다면 새 여권을 내주기 전에 반납부터 받습니다. 고친 뒤 같은 대장을 다시 넣어 점수와 지적 수가 어떻게 움직이는지 남기세요.": "Start with the signal that lost the most points. If the photograph is old, ask the holder to have a new one taken rather than filing the same one again. If the fee differs from the table, reconcile the amount with the type, and where too much was taken record why it is returned (Decree art. 38(3)). If validity is wrong, check the age and loss history and decide whether to reissue. A passport past six months from issue has lost its effect, so tell the holder first and record why it was not collected. If the old passport was not taken back, take it before handing over the new one. After the fix, put the same register back in and record how the score and the count of findings moved.",
    "확인 목록": "Check list",
    "05 — 보고서": "05 — Report",
    "숫자에 조건을 붙여": "Numbers with their conditions",
    "몇 건 가운데 몇 건인지, 어떤 기한과 기준일로 셈했는지를 함께 적습니다. 이 보고서는 발급 여부나 결격 여부를 새로 판단하지 않고, 월말 대사 전에 다시 볼 자리를 정리할 뿐입니다.": "Record how many out of how many, and under which deadline and reference date. This report does not judge whether a passport should have been issued or a ground applied; it only sets out where to look again before the month-end reconciliation.",
    "문장 복사": "Copy the text",
    "Markdown 저장": "Save Markdown",
    "TXT 저장": "Save TXT",
    "JSON 저장": "Save JSON",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    "06 — 기준": "06 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What it counts, and what it does not",
    "사진은 신청 전 여섯 달, 대리는 세 사유": "A photograph within six months, a proxy on three grounds",
    "여권용 사진은 신청일 전 6개월 이내에 모자를 쓰지 않고 찍은 천연색 상반신 정면 사진으로, 머리(턱부터 정수리까지)의 길이가 3.2센티미터 이상 3.6센티미터 이하이고 가로 3.5센티미터·세로 4.5센티미터입니다(「여권법 시행령」 제5조제1항). 신청은 본인이 직접 하는 것이 원칙이고, 대리는 의전상 필요한 경우, 본인이 직접 신청할 수 없을 정도의 질병·장애·사고, 18세 미만인 경우에만 됩니다(시행규칙 제6조제1항). 18세 미만은 법정대리인의 동의를 받고(법 제9조제4항), 대리인은 신분증과 위임장을 갖춥니다(시행규칙 제6조제2항·제3항). 이 도구는 대리 사유가 이 셋에 닿는지, 위임장과 동의가 있는지, 사진일과 머리 길이가 규격 안인지 봅니다.": "The passport photograph is a colour, full-face, bareheaded picture taken within six months before the application, with the head (chin to crown) between 3.2 and 3.6 centimetres on a print 3.5 centimetres wide and 4.5 centimetres high (Passport Act Decree art. 5(1)). The holder applies in person; a proxy is allowed only for protocol, for illness, disability or accident that prevents attendance, or for a person under 18 (Rule art. 6(1)). A person under 18 applies with the legal guardian's consent (Act art. 9(4)), and the agent carries an ID and a letter of authority (Rule art. 6(2)–(3)). This tool reads whether the proxy reason is one of the three, whether the letter and consent are there, and whether the photo date and head length fall inside the rule.",
    "수수료는 별표, 유효기간은 나이와 분실 이력": "The fee from the annexed table, validity from age and loss history",
    "수수료는 대통령령으로 정하고(법 제22조), 시행령 별표는 복수여권 5년 초과 10년 이내 26면 37,000원·58면 40,000원, 5년 26면 32,000원·58면 35,000원, 5년 미만 복수와 단수여권 17,000원, 긴급여권 50,000원, 여행증명서 25,000원, 남은 유효기간 부여 여권 27,000원, 기재사항 변경 5,000원, 여권 사실증명 1,000원입니다(시행령 별표, 2026. 2. 10. 개정). 유효기간은 일반여권 10년이 원칙이고, 18세 미만은 5년, 5년 이내 2회 분실은 5년, 3회 이상은 2년, 1년 이내 2회는 2년입니다(법 제5조제1항, 시행령 제6조제2항). 단수여권과 긴급여권은 1년입니다(법 제6조제1항, 시행령 제15조). 이 도구는 적힌 수수료·유효기간을 이 표와 견줍니다.": "The fee is set by presidential decree (Act art. 22), and the annexed table gives a multiple passport of more than 5 and up to 10 years 37,000 won at 26 pages and 40,000 at 58, a five-year passport 32,000 and 35,000, a multiple passport under five years and a single-entry passport 17,000, an urgent passport 50,000, a travel certificate 25,000, a passport given the remaining validity 27,000, an amendment 5,000 and a fact certificate 1,000 (Decree annex, as amended 10 February 2026). Validity is normally 10 years; 5 years under 18, 5 years after two losses within five years, 2 years after three or after two within one year (Act art. 5(1), Decree art. 6(2)). A single-entry or urgent passport runs one year (Act art. 6(1), Decree art. 15). This tool sets the recorded fee and validity against that table.",
    "교부 뒤 여섯 달, 재발급 확인 30일, 반납": "Six months after issue, a 30-day reissue check, and the return",
    "여권은 발급된 날부터 6개월이 지나도록 신청인이 받아가지 않으면 효력을 잃습니다(법 제13조제1항제2호). 새 여권을 발급받거나 기재사항을 변경하려면 소지한 여권을 반납해야 하고(법 제19조제2항), 반납한 여권은 구멍을 뚫어 명의인이 보존하게 할 수 있습니다(같은 조 제3항). 여권을 잃어버린 사람이 재발급을 신청하면, 5년 이내에 2회 이상 잃어버린 경우 등에는 재발급 전에 경위를 확인하며 그 확인기간은 특별한 사유가 없으면 신청일부터 30일 이내입니다(법 제11조제2항). 대리인이 수령할 때는 신청인의 신분증 사본과 위임장, 대리인의 신분증이 필요합니다(시행규칙 제7조제3항).": "A passport loses its effect when the applicant has not collected it within six months of issue (Act art. 13(1)2). A new passport or an amendment requires the passport in hand to be surrendered (Act art. 19(2)), and a surrendered passport may be punched and kept by the holder (art. 19(3)). Where someone who lost a passport applies for a reissue, two or more losses within five years are checked before reissue, and the check is due within 30 days of the application absent a special reason (Act art. 11(2)). A proxy collecting a passport needs a copy of the applicant's ID, a letter of authority and the agent's own ID (Rule art. 7(3)).",
    "낮은 점수는 “이 대장으로는 발급한 사실과 수령한 사실이 확인되지 않는다”는 뜻입니다. 발급 여부나 결격 여부를 새로 판정하는 것이 아니며, 심사 담당 공무원과 기관의 판단이 우선합니다. 신청서·수수료 영수증·수령 기록 원본이 대장보다 앞섭니다. 이 페이지는 감사나 평가가 아닙니다.": "A low score means that this register does not show what was issued or collected. It does not judge whether a passport should have been issued or a ground applied; the screening officer and the institution come first. The application form, the fee receipt and the pickup record outrank the register. This page is not an audit or an evaluation.",
    "여권 대장의 신청·대리·사진·수수료·유효기간·심사·교부·수령·분실·반납을 여덟 신호와 견주어, 확인이 필요한 행과 지난 기한을 행 번호로 짚는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that sets a passport register against eight signals — application and proxy, photograph, fee, validity, screening, issue and pickup, loss and reissue, return and retention — and points row by row to what needs checking and which date has passed. It neither stores the register nor sends it anywhere.",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "How to use",
    "MIT 라이선스": "MIT licence",
    "만든 사람": "Made by",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음": "© 2026 Song Changgi · MIT Licence · no personal data processed",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 여권 대장을 판정합니다. JavaScript를 켜 주세요.": "This tool judges the passport register in your browser. Please turn on JavaScript.",
    "여권 발급·재발급·수령 대장을 여덟 신호로 점검합니다. 사진 6개월 규격, 수수료 별표, 유효기간 10년·5년·1년, 대리 신청 세 사유, 결격 확인, 교부 뒤 6개월 미수령 효력상실, 분실 재발급 30일 확인, 기존 여권 반납을 행 번호로 짚습니다. 대장은 브라우저를 떠나지 않습니다.": "A passport issue and pickup register judged by eight signals: the six-month photograph, the fee annex, validity of 10, 5 or 1 year, the three proxy grounds, the refusal check, the six months after issue, the 30-day reissue check and the return of the old passport, pointed to row by row. The register never leaves the browser.",
    "사진은 신청 전 여섯 달, 여권은 교부 뒤 여섯 달 안에": "Photograph six months before, passport six months after issue",
    "사진 6개월, 수수료 별표, 유효기간 10년·5년, 대리 세 사유, 6개월 미수령, 분실 재확인 30일. 여권 대장을 여덟 신호로 점검합니다.": "The six-month photograph, the fee annex, validity of 10 or 5 years, the three proxy grounds, the six-month pickup window and the 30-day reissue check. A passport register judged by eight signals.",
    "Passline 화면 — 여권 발급·수령 대장의 여덟 신호 판정": "Passline screen — eight signals on a passport register",
    "Passline — 사진은 신청 전 여섯 달, 여권은 교부 뒤 여섯 달 안에": "Passline — a photograph six months old, a passport six months after issue",
    "사진 규격, 수수료, 유효기간, 대리 신청, 결격 확인, 교부·수령, 분실 재발급, 반납을 한 장의 여권 대장에서 점검합니다.": "Photo spec, fee, validity, proxy applications, the refusal check, issue and pickup, loss reissue and return, checked from one passport register.",
    "Passline 홈": "Passline home",
    "주요 섹션": "Main sections",
    "표본 여권 대장 판정 요약": "Sample passport register verdict summary",
    "행별 판정 분포 — 사진 4 · 신청 2 · 수수료 2 · 심사 1 · 교부 1": "Verdict mix by row — photo 4 · application 2 · fee 2 · screening 1 · issue 1",
    "심각도 필터": "Severity filter",
    "문제 유형 필터": "Issue type filter",
    "바닥글 링크": "Footer links",
  };
  var RULES = [];
  var TITLE_EN = "Passline — a photograph six months old, a passport six months after issue";
  var META_EN = {"og:locale": "en_US", "og:title": "A photograph six months old, a passport six months after issue", "og:description": "A six-month photograph, the fee annex, validity of 10 or 5 years, three proxy grounds, the six-month pickup window and the 30-day reissue check. A passport register judged by eight signals.", "twitter:title": "Passline — a photograph six months old, a passport six months after issue", "twitter:description": "Photo spec, fee, validity, proxy applications, the refusal check, issue and pickup, loss reissue and return, checked from one passport register.", "og:image:alt": "Passline screen — eight signals on a passport register"};
  var SITE_CSS = "";
  var TITLE_EN = "Domicile — report within fourteen days, notice within fourteen days of the action";
  var META_EN = {"og:locale": "en_US", "og:title": "Report within fourteen days, notice within fourteen days of the action", "og:description": "A 14-day report, a 15-day village check, seven days' grace before acting, a 14-day notice and a 30-day objection. A resident register judged by eight signals.", "twitter:title": "Domicile — report within fourteen days, notice within fourteen days of the action", "twitter:description": "Report deadline, village check, urging, ex officio action, notice, objection and retention, checked from one resident register.", "og:image:alt": "Domicile screen — eight signals on a resident registration register"};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
