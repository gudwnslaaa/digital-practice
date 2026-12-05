/* 검색 노출용 파일 만들기 — 루트(digital-practice)에서:  node tools/build-guides.js
 *
 * 하는 일 (모두 js/site-config.js 의 publicUrl = 대표 주소 BASE 를 기준으로)
 *  1. guide/<연습id>.html : 연습마다 자바스크립트 없이 읽히는 안내 페이지 (다른 모양 기계는 원래 연습 안 '다른 기계' 칸)
 *  2. 공개 페이지 <head> 의 title·description·canonical·og·robots·구조화 데이터(JSON-LD) 묶음을 새로 씀
 *     (<!-- seo:start --> ~ <!-- seo:end --> 사이. 직접 고치지 말고 아래 PAGES 를 고친 뒤 다시 실행)
 *  3. index.html 첫 화면에 연습 목록(guide 로 가는 일반 링크)을 HTML 로 미리 넣음
 *  4. sitemap.xml (lastmod = 파일 수정일), robots.txt
 *  5. 끝에 검사: 설명 길이(80~120자), 제목·설명 겹침, canonical·og 주소, h1 개수, 그림 alt, JSON-LD 형식
 * 내용이 같으면 파일을 다시 쓰지 않아서 수정일(lastmod)이 그대로 남는다.
 * 대표 주소를 바꾸려면 site-config.js 의 publicUrl 한 줄만 고치고 이 스크립트를 다시 실행한다.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const problems = [];
const changed = [];

// ---------- 연습 불러오기 (브라우저 없이) ----------
function stub() {
  const f = function () {};
  return new Proxy(f, {
    get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'length') return 0; if (k === 'then') return undefined; return stub(); },
    apply() { return stub(); }, set() { return true; }, has() { return false; },
  });
}
function loadDP() {
  const ctx = {
    console, URLSearchParams, JSON, Math, Date, Object, Array, String, Number, RegExp, Error,
    navigator: { userAgent: '', platform: '', maxTouchPoints: 0 },
    location: { search: '', protocol: 'file:', href: '' },
    document: stub(),
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    matchMedia: () => ({ matches: false }),
    addEventListener() {}, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const html = read('index.html');
  for (const m of html.matchAll(/<script src="(js\/[^"?]+)/g)) vm.runInContext(read(m[1]), ctx, { filename: m[1] });
  return ctx.DP;
}

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function write(rel, text) {
  const file = path.join(ROOT, rel);
  let old = null;
  try { old = fs.readFileSync(file, 'utf8'); } catch (e) { old = null; }
  if (old === text) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  changed.push(rel);
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function plain(s) { return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
function jsonLd(obj) { return '<script type="application/ld+json">\n' + JSON.stringify(obj, null, 2).replace(/</g, '\\u003c') + '\n</script>'; }

const DP = loadDP();
const SITE = DP.site;
const BASE = String(SITE.publicUrl || '').replace(/\/?$/, '/');
if (!/^https:\/\//.test(BASE)) { console.error('js/site-config.js 의 publicUrl 이 https:// 로 시작하지 않아요: ' + BASE); process.exit(1); }
const NAME = SITE.name || '디지털 연습장';
const OG_IMAGE = BASE + 'img/og.png';

// ---------- 첫 화면 묶음 (index.html 이 이 순서대로 카드를 그림) ----------
const GROUPS = [
  // 카페는 맨 위 큰 시작 버튼과 같은 곳이라 처음에는 숨김. 이미 해 본 기기(큰 버튼이 '이어서 하기'로 바뀜)에서만 보인다
  { name: '처음이라면', ids: ['cafe'], first: true },
  { name: '가게', ids: ['fastfood', 'cinema', 'mart'] },
  { name: '병원·은행·역·주민센터', ids: ['hospital', 'hospay', 'atm', 'civil', 'train', 'subway'] },
  { name: '휴대폰', ids: ['delivery', 'smishing'] },
];

// ---------- 연습별 검색용 제목·설명 (설명은 80~120자) ----------
const GUIDE_SEO = {
  cafe: { h1: '카페 키오스크 사용법 연습', sub: '주문부터 카드 결제까지',
    desc: '카페 키오스크 주문이 어려운 어르신을 위한 무료 연습이에요. 메뉴 고르기, 따뜻하게·큰 컵 선택, 케이크 권유와 포인트 적립 넘기기, 카드 결제까지 실제처럼 미리 눌러 봐요.' },
  fastfood: { h1: '햄버거 키오스크 사용법 연습', sub: '세트 메뉴부터 포장 결제까지',
    desc: '햄버거 가게 키오스크를 설치 없이 연습해요. 포장 고르기, 세트 메뉴의 곁들임·음료 바꾸기, 디저트 권유 넘기기, 포인트 적립 건너뛰기, 카드 결제까지 단계별로 알려 드려요.' },
  cinema: { h1: '영화관 키오스크 사용법 연습', sub: '상영 시간·좌석 고르고 표 사기',
    desc: '영화관 무인 발권기 사용법을 미리 연습해요. 영화와 상영 시간 고르기, 인원 정하기, 나란한 자리 2개 고르기, 매점 권유 넘기기, 카드 결제하고 표 받기까지 실제처럼 눌러 봐요.' },
  mart: { h1: '마트 셀프 계산대 사용법 연습', sub: '바코드 찍기부터 카드 결제까지',
    desc: '마트 셀프 계산대 사용법을 미리 연습해요. 바코드 찍기, 채소·과일은 번호로 찾아 무게 달기, 봉투 장수 고르기, 쿠폰 건너뛰기, 카드 결제와 영수증 고르기까지 따라 해 봐요.' },
  hospital: { h1: '병원 접수 키오스크 사용법 연습', sub: '처음 온 환자 접수하고 번호표 받기',
    desc: '병원 접수 키오스크를 미리 눌러 보는 연습이에요. 처음 왔어요·다시 왔어요 고르기, 안내 동의, 연습용 주민등록번호 입력, 증상 고르기, 번호표 받기까지 차례로 알려 드려요.' },
  hospay: { h1: '병원 무인 수납기 사용법 연습', sub: '진료비 내고 처방전 받기',
    desc: '진료가 끝난 뒤 병원 무인 수납기로 진료비를 내는 연습이에요. 접수번호로 찾기, 이름과 내실 돈 확인, 처방전 출력 고르기, 카드 결제까지 어르신도 쉽게 따라 할 수 있어요.' },
  atm: { h1: '은행 ATM 사용법 연습', sub: '잔액 확인하고 현금 찾기',
    desc: '은행 ATM(현금인출기) 사용법을 가짜 숫자로 안전하게 연습해요. 카드 넣기, 비밀번호 누르기, 남은 돈 확인, 10만 원 찾기, 명세표 고르기, 카드와 돈 챙기기까지 단계별로 익혀요.' },
  civil: { h1: '무인 민원 발급기 사용법 연습', sub: '주민등록 등본 뽑기',
    desc: '주민센터 무인 민원 발급기로 주민등록 등본을 뽑는 연습이에요. 서류 고르기, 연습용 주민번호 입력, 지문 확인 흉내, 발급 내용 고르기, 수수료 카드 결제까지 미리 해 봐요.' },
  train: { h1: '기차표 발매기 사용법 연습', sub: '경로 할인으로 기차표 사기',
    desc: '역 기차표 발매기 사용법을 미리 연습해요. 도착역과 날짜 고르기, 경로 할인 인원 정하기, 출발 시간과 창가 자리 고르기, 할인 금액 확인과 카드 결제까지 실제처럼 따라 해 봐요.' },
  subway: { h1: '지하철 우대용 1회권 발급 연습', sub: '신분증 올리기부터 보증금 500원 돌려받기까지',
    desc: '만 65세 이상 어르신이 지하철 발매기에서 우대용 1회권을 받는 연습이에요. 우대용 버튼 찾기, 신분증 다시 올리기, 내릴 역 고르기, 보증금 500원 넣고 내린 뒤 환급기에서 돌려받기까지.' },
  delivery: { h1: '배달 앱 주문 연습', sub: '메뉴 담기부터 주소 확인까지',
    desc: '휴대폰 배달 앱 주문을 미리 연습해요. 음식 종류와 가게 고르기, 메뉴 수량 정하기, 장바구니 담기, 배달비 확인, 주소 확인과 요청 사항 고르기까지. 실제 결제 직전에서 멈춰요.' },
  smishing: { h1: '가짜 문자(스미싱) 구별하기 연습', sub: '택배·가족 사칭·지원금 사기 문자 알아보기',
    desc: '택배, 자녀 사칭, 지원금, 카드, 건강보험 문자를 보고 진짜인지 가짜인지 골라 보는 연습이에요. 모르는 링크는 누르지 않기, 피해가 나면 112, 스팸 신고·상담은 118도 알려 드려요.' },
};

// ---------- 공개 페이지 (index: true 는 검색에 노출, false 는 noindex,follow) ----------
const PAGES = [
  { file: 'index.html', url: '', index: true,
    title: '디지털 연습장 — 어르신 키오스크·ATM·휴대폰 사용법 무료 연습',
    desc: '카페·햄버거·마트 키오스크, 병원 접수·수납기, 은행 ATM, 기차표·지하철, 민원 발급기, 배달 앱, 가짜 문자 구별까지. 설치 없이 실제처럼 미리 눌러 보는 어르신 디지털 연습 사이트예요.' },
  { file: 'intro.html', url: 'intro.html', index: true,
    title: '기관·강사 도입 안내 — 어르신 디지털 교육 실습 도구 | 디지털 연습장',
    desc: '복지관·주민센터·디지털배움터·도서관을 위한 어르신 디지털 실습 도구예요. 실습 기계 없이 휴대폰으로 키오스크 수업을 하고, 강사용 QR·인쇄물·교육과정안·수료증도 함께 써요.' },
  { file: 'brochure.html', url: 'brochure.html', index: true,
    title: '소개서(A4 인쇄용) — 어르신 키오스크 교육 도구 | 디지털 연습장',
    desc: '디지털 연습장 소개서예요. 어르신 키오스크 교육의 어려움과 해결 방법, 연습 목록, 수업 키트, 안전, 요금, 도입 3단계, 문의처를 A4 두 장에 담았어요. PDF로 저장해 공유할 수 있어요.' },
  { file: 'curriculum.html', url: 'curriculum.html', index: true,
    title: '4차시 교육과정안 — 어르신 키오스크·디지털 교육 수업 계획 | 디지털 연습장',
    desc: '어르신 디지털 교육을 위한 4차시 교육과정안이에요. 차시별 목표와 활동, 카페·햄버거·병원·마트·ATM·기차표 키오스크 실습 순서, 준비물과 강사 진행 요령을 한눈에 볼 수 있어요.' },
  { file: 'teacher.html', url: 'teacher.html', index: true,
    title: '강사용 화면 — 수업용 QR·연습 순서·시연 | 디지털 연습장',
    desc: '디지털 연습장 강사용 화면이에요. 프로젝터에 큰 QR을 띄워 어르신 휴대폰으로 바로 열게 하고, 수업 순서와 연습 목록, 주소 복사, 전체 화면 시연을 한 화면에서 쓸 수 있어요.' },
  { file: 'terms.html', url: 'terms.html', index: true,
    title: '이용 안내·개인정보 처리 안내 | 디지털 연습장',
    desc: '디지털 연습장 이용 안내와 개인정보 처리 안내예요. 이름·전화번호 같은 개인정보를 받지 않고, 연습 완료 기록은 그 기기의 브라우저에만 남아요. 화면 속 가게·기관 이름은 모두 가상이에요.' },
  { file: 'quote.html', url: 'quote.html', index: false,
    title: '견적서·도입 신청서 만들기 | 디지털 연습장',
    desc: '복지관·주민센터·도서관 담당자가 디지털 연습장 견적서나 도입 신청서를 화면에서 바로 적어 A4로 인쇄하는 양식이에요. 기관명·담당자·수량·기간을 적으면 요금이 채워지고, 적은 내용은 저장되지 않아요.' },
  { file: 'practice.html', url: 'practice.html', index: false,
    title: '연습 화면 | 디지털 연습장',
    desc: '디지털 연습장의 연습 화면이에요. 알려 주며 하기는 누를 곳을 알려 주고, 혼자서 해 보기는 힌트 없이 오늘의 과제를 해요. 연습별 사용법 글은 안내 페이지에서 볼 수 있어요. 틀려도 괜찮아요.' },
  { file: 'print.html', url: 'print.html', index: false,
    title: '단계 설명 인쇄 | 디지털 연습장',
    desc: '연습마다 A4 한 장짜리 단계 설명을 인쇄하는 화면이에요. 화면에 보이는 것과 누를 곳, 알아 두면 좋은 점, 혼자서 해 보기 과제을 표로 정리해 수업 자료로 나눠 줄 수 있어요.' },
  { file: 'certificate.html', url: 'certificate.html', index: false,
    title: '수료증 만들기 | 디지털 연습장',
    desc: '디지털 연습장 수료증 만들기 화면이에요. 이름과 날짜를 넣고 끝낸 연습을 확인해 A4로 인쇄해요. 입력한 이름은 저장하거나 보내지 않고 이 화면 안에서만 쓰여요. 수업 마무리에 쓰세요.' },
  { file: '404.html', url: null, index: false,
    title: '페이지를 찾을 수 없어요 | 디지털 연습장',
    desc: '찾으시는 페이지가 없어요. 주소가 바뀌었거나 잘못 적혔을 수 있어요. 디지털 연습장 첫 화면으로 가서 카페·병원·ATM·기차표 같은 연습을 골라 보세요. 처음 화면 버튼을 누르면 돼요.' },
];

const bases = DP.practices.filter((p) => !p.variantOf);
const variantsOf = (id) => DP.practices.filter((v) => v.variantOf === id);
const guideUrl = (id) => 'guide/' + id + '.html';

// ---------- 1. guide/<id>.html ----------
function stepsTable(p, idPrefix) {
  const rows = DP.path(p).map((r, i) =>
    '      <tr id="' + idPrefix + (i + 1) + '"><td class="n">' + (i + 1) + '</td><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('\n');
  return '    <table class="steps">\n      <caption>' + esc(p.place) + '(가상) 기준, 과제 1 알려 주며 하기 순서</caption>\n' +
    '      <thead><tr><th scope="col">순서</th><th scope="col">화면에 보이는 것</th><th scope="col">할 일 (누를 곳)</th></tr></thead>\n' +
    '      <tbody>\n' + rows + '\n      </tbody>\n    </table>';
}
function startLinks(p, label) {
  const q = 'id=' + encodeURIComponent(p.id);
  return '    <p class="cta">' +
    '<a class="go guided" href="../practice.html?' + q + '&amp;mode=guided">' + esc(label || '알려 주며 하기 시작') + '</a>' +
    '<a class="go solo" href="../practice.html?' + q + '&amp;mode=solo">혼자서 해 보기</a>' +
    '<a class="go plain" href="../print.html?' + q + '">인쇄용 단계 설명</a></p>';
}
function staticFooter(prefix, noNav) {
  const contact = [];
  if (SITE.email) contact.push('<a href="mailto:' + esc(SITE.email) + '">' + esc(SITE.email) + '</a>');
  if (SITE.phone) contact.push('<a href="tel:' + esc(SITE.phone.replace(/[^0-9+]/g, '')) + '">' + esc(SITE.phone) + '</a>');
  return '<footer class="site-foot" id="foot">\n' + (noNav ? '' :
    '  <nav class="foot-links" aria-label="안내"><a href="' + prefix + 'index.html">처음 화면 (연습 고르기)</a><a href="' + prefix + 'intro.html">기관·강사 도입 안내</a><a href="' + prefix + 'curriculum.html">4차시 교육과정안</a><a href="' + prefix + 'teacher.html">강사용 화면</a><a href="' + prefix + 'terms.html">이용 안내·개인정보</a></nav>\n') +
    (contact.length ? '  <p>문의 ' + contact.join(' · ') + '</p>\n' : '') +
    '  <p>' + esc(NAME) + (SITE.owner ? ' · ' + esc(SITE.owner) : '') + ' · 화면 속 가게·기관 이름은 모두 가상이에요.</p>\n' +
    '</footer>';
}

function seoBlock(o) {
  const lines = [
    '<!-- seo:start (tools/build-guides.js 가 만듦. 고치려면 그 파일을 고치고 다시 실행) -->',
    '<meta name="description" content="' + esc(o.desc) + '">',
    '<meta name="robots" content="' + (o.index ? 'index,follow' : 'noindex,follow') + '">',
  ];
  if (o.url !== null) lines.push('<link rel="canonical" href="' + esc(BASE + o.url) + '">');
  lines.push(
    '<meta property="og:type" content="' + (o.ogType || 'website') + '">',
    '<meta property="og:site_name" content="' + esc(NAME) + '">',
    '<meta property="og:locale" content="ko_KR">',
    '<meta property="og:title" content="' + esc(o.ogTitle || o.title) + '">',
    '<meta property="og:description" content="' + esc(o.desc) + '">',
    '<meta property="og:url" content="' + esc(BASE + (o.url || '')) + '">',
    '<meta property="og:image" content="' + esc(OG_IMAGE) + '">',
    '<meta property="og:image:alt" content="' + esc(NAME + ' — 키오스크를 실제처럼, 틀려도 괜찮게') + '">',
    '<meta name="twitter:card" content="summary_large_image">');
  (o.ld || []).forEach((x) => lines.push(jsonLd(x)));
  lines.push('<!-- seo:end -->');
  return lines.join('\n');
}

function buildGuide(p) {
  const seo = GUIDE_SEO[p.id] || { h1: p.title + ' 사용법 연습', sub: '단계별 안내', desc: plain(p.summary) };
  const url = guideUrl(p.id);
  const title = seo.h1 + ' — ' + seo.sub + ' | ' + NAME;
  const path = DP.path(p);
  const missions = DP.missionsOf(p);
  const vs = variantsOf(p.id);
  const howto = {
    '@context': 'https://schema.org', '@type': 'HowTo', name: seo.h1, description: seo.desc, inLanguage: 'ko',
    url: BASE + url, image: OG_IMAGE,
    step: path.map((r, i) => ({ '@type': 'HowToStep', position: i + 1, name: r[1], text: r[0] + ' ' + r[1], url: BASE + url + '#step-' + (i + 1) })),
  };
  const others = bases.filter((x) => x.id !== p.id).map((x) =>
    '      <li><a href="' + x.id + '.html">' + esc((GUIDE_SEO[x.id] || { h1: x.title }).h1) + '</a></li>').join('\n');
  let variantHtml = '';
  vs.forEach((v) => {
    variantHtml += '\n  <section aria-labelledby="other-' + esc(v.id) + '">\n' +
      '    <h2 id="other-' + esc(v.id) + '">다른 기계로도 연습하기 (다른 모양 기계 · ' + esc(v.place) + ')</h2>\n' +
      '    <p>' + esc(v.summary) + ' 난이도: ' + esc(v.level || '') + ', ' + DP.path(v).length + '단계. 오늘의 과제는 위와 같아요.</p>\n' +
      '    <p>가게마다 기계 모양과 버튼 자리가 달라요. 처음 기계에 익숙해지면 다른 모양 기계로도 해 보세요.</p>\n' +
      '    <h3>다른 모양 기계 단계별 설명</h3>\n' + stepsTable(v, 'b-step-') + '\n' + startLinks(v, '다른 모양 기계 알려 주며 하기 시작') + '\n  </section>';
  });
  const html = '<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    seoBlock({ title, ogTitle: seo.h1 + ' — ' + seo.sub, desc: seo.desc, url, index: true, ogType: 'article', ld: [howto] }) + '\n' +
    '<link rel="icon" href="../img/icon.svg" type="image/svg+xml">\n<meta name="theme-color" content="#17324d">\n' +
    '<link rel="stylesheet" href="../css/design-settings.css">\n<link rel="stylesheet" href="../css/common.css">\n<link rel="stylesheet" href="../css/guide.css">\n' +
    '</head>\n<body>\n' +
    '<header class="topbar">\n  <a class="g-brand" href="../index.html"><img src="../img/icon-192.png" width="34" height="34" alt="디지털 연습장 로고"><span>' + esc(NAME) + '</span></a>\n' +
    '  <a class="tool" href="../index.html">모든 연습 보기</a>\n</header>\n' +
    '<main class="g-page" id="main">\n' +
    '  <nav class="crumbs" aria-label="현재 위치"><a href="../index.html">처음 화면</a> › <span>' + esc(p.title) + '</span></nav>\n' +
    '  <h1>' + esc(seo.h1) + '</h1>\n' +
    '  <p class="lead">' + esc(seo.sub) + '</p>\n' +
    '  <ul class="facts">\n' +
    '    <li><b>장소</b> ' + esc(p.place) + ' (가상 이름)</li>\n' +
    '    <li><b>난이도</b> ' + esc(p.level || '') + '</li>\n' +
    '    <li><b>단계</b> ' + path.length + '단계</li>\n' +
    '    <li><b>과제</b> ' + missions.length + '개</li>\n' + (vs.length ? '    <li><b>다른 기계</b> 다른 모양 기계 있음</li>\n' : '') +
    '  </ul>\n' +
    '  <p class="sum">' + esc(p.summary) + '</p>\n' +
    '  <p>설치 없이 인터넷 주소만 열면 돼요. 화면과 숫자는 모두 연습용이라 틀려도 괜찮아요. ‘알려 주며 하기’는 누를 곳을 알려 주고, ‘혼자서 해 보기’는 힌트 없이 오늘의 과제를 해요.</p>\n' +
    startLinks(p) + '\n' +
    '  <section aria-labelledby="steps">\n    <h2 id="steps">단계별 설명</h2>\n' +
    '    <p>알려 주며 하기 (과제 1): ' + esc(missions[0].text) + '</p>\n' + stepsTable(p, 'step-') + '\n  </section>\n' +
    ((p.tips || []).length ? '  <section aria-labelledby="tips">\n    <h2 id="tips">꼭 알아 둘 점</h2>\n    <ul class="tips">\n' +
      p.tips.map((t) => '      <li>' + esc(t) + '</li>').join('\n') + '\n    </ul>\n  </section>\n' : '') +
    '  <section aria-labelledby="missions">\n    <h2 id="missions">오늘의 과제 목록</h2>\n' +
    '    <p>‘혼자서 해 보기’를 누르면 아래 과제 가운데 하나를 골라요. 끝나면 오늘의 과제와 다르게 고른 곳을 알려 드려요.</p>\n    <ol class="missions">\n' +
    missions.map((m) => '      <li><b>' + esc(m.title) + '</b> — ' + esc(m.text) + '</li>').join('\n') + '\n    </ol>\n  </section>' +
    variantHtml + '\n' +
    '  <section aria-labelledby="more">\n    <h2 id="more">다른 연습</h2>\n    <ul class="more">\n' + others + '\n    </ul>\n  </section>\n' +
    '</main>\n' + staticFooter('../') + '\n</body>\n</html>\n';
  write(url, html);
  return { url, title, desc: seo.desc, html };
}

// ---------- 2. 공개 페이지 head ----------
function setHead(page) {
  let html = read(page.file);
  const before = html;
  // 예전 블록과 흩어진 태그를 걷어 낸다
  html = html.replace(/<!-- seo:start[\s\S]*?<!-- seo:end -->\n?/, '');
  html = html.replace(/^<meta (name="description"|name="robots"|name="twitter:[^"]*"|property="og:[^"]*")[^>]*>\n/gm, '');
  html = html.replace(/^<link rel="canonical"[^>]*>\n/gm, '');
  const ld = [];
  if (page.file === 'index.html') {
    const org = { '@type': 'Organization', '@id': BASE + '#org', name: SITE.owner || NAME, url: BASE, logo: BASE + 'img/icon-192.png' };
    if (SITE.email) org.email = SITE.email;
    if (SITE.phone) org.telephone = SITE.phone;
    ld.push({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', '@id': BASE + '#website', name: NAME, alternateName: SITE.slogan || undefined, url: BASE, description: page.desc, inLanguage: 'ko', publisher: { '@id': BASE + '#org' } },
      org,
    ] });
  }
  if (page.file === 'intro.html') {
    const qa = [...html.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map((m) => ({
      '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } }));
    if (!qa.length) problems.push('intro.html: 자주 묻는 질문(<details>)을 못 찾았어요');
    ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa });
  }
  html = html.replace(/<title>[^<]*<\/title>\n?/, '<title>' + esc(page.title) + '</title>\n' + seoBlock(Object.assign({ ld }, page)) + '\n');
  if (page.file === 'index.html' && !/site-verification/.test(html)) {
    html = html.replace('<head>\n', '<head>\n<!-- 검색 사이트 소유 확인: 받은 코드를 content 에 넣고, 그 줄 앞뒤의 주석 표시를 지우세요 -->\n' +
      '<!-- <meta name="google-site-verification" content="구글코드"> -->\n' +
      '<!-- <meta name="naver-site-verification" content="네이버코드"> -->\n');
  }
  if (html !== before) write(page.file, html);
  return html;
}

// ---------- 3. index.html 의 미리 넣는 연습 목록 ----------
function staticList() {
  const used = {};
  const groups = GROUPS.map((g) => ({ g, list: g.ids.filter((id) => DP.byId[id]).map((id) => { used[id] = 1; return DP.byId[id]; }) }));
  const rest = bases.filter((p) => !used[p.id]);
  if (rest.length) groups.push({ g: { name: '그 밖의 연습' }, list: rest });
  // 타일 = 그림 + 이름 (+ 다 했으면 ✓). 한 번 누르면 그 연습의 시작 창으로
  return '<!-- practice-list:start (tools/build-guides.js 가 만듦. 자바스크립트는 색과 ‘다 했어요’ 표시만 꾸며요) -->\n' +
    groups.filter((x) => x.list.length).map((x, gi) =>
      '<section class="group" aria-labelledby="g' + gi + '"' + (x.g.first ? ' data-first hidden' : '') + '>\n  <h2 id="g' + gi + '">' + esc(x.g.name) + '</h2>\n  <ul class="tiles">\n' +
      x.list.map((p) => '    <li><a class="tile" data-id="' + esc(p.id) + '" href="practice.html?id=' + encodeURIComponent(p.id) + '">' +
        '<span class="pic"><i data-ico="' + esc(p.id) + '"></i></span><span class="t-name">' + esc(p.title) + '</span><span class="t-done" hidden>✓ 다 했어요</span></a></li>').join('\n') +
      '\n  </ul>\n</section>').join('\n') + '\n<!-- practice-list:end -->';
}
// '강사님·보호자용' 칸: 연습별 사용법 글(guide) 링크 — 검색로봇도 HTML 에서 바로 읽는다
function guideLinks() {
  return '<!-- guide-links:start (tools/build-guides.js 가 만듦) -->\n      <ul class="guide-links">\n' +
    bases.map((p) => '        <li><a href="' + guideUrl(p.id) + '">' + esc((GUIDE_SEO[p.id] || { h1: p.title }).h1) + '</a></li>').join('\n') +
    '\n      </ul>\n<!-- guide-links:end -->';
}
function setIndexBody() {
  let html = read('index.html');
  const before = html;
  html = html.replace(/<!-- practice-list:start[\s\S]*?<!-- practice-list:end -->/, () => staticList());
  html = html.replace(/<!-- guide-links:start[\s\S]*?<!-- guide-links:end -->/, () => guideLinks());
  // 바닥글: 자바스크립트가 없어도 보이게. 안내 링크는 '강사님·보호자용' 칸에 모았으니 여기서는 뺀다
  html = html.replace(/<footer class="site-foot" id="foot">[\s\S]*?<\/footer>/, () => staticFooter('', true));
  if (html !== before) write('index.html', html);
}

// ---------- 실행 ----------
const guides = bases.map(buildGuide);
setIndexBody();
const heads = PAGES.map((p) => ({ page: p, html: setHead(p) }));
// 쓰지 않는 안내 페이지 지우기 (연습을 없앴을 때)
fs.readdirSync(path.join(ROOT, 'guide')).forEach((f) => {
  if (/\.html$/.test(f) && !bases.some((p) => p.id + '.html' === f)) { fs.unlinkSync(path.join(ROOT, 'guide', f)); changed.push('guide/' + f + ' (지움)'); }
});

// ---------- 4. sitemap.xml, robots.txt ----------
function day(rel) {
  const d = fs.statSync(path.join(ROOT, rel)).mtime;
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const entries = PAGES.filter((p) => p.index).map((p) => ({ loc: BASE + p.url, file: p.file }))
  .concat(guides.map((g) => ({ loc: BASE + g.url, file: g.url })));
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map((e) => '  <url><loc>' + esc(e.loc) + '</loc><lastmod>' + day(e.file) + '</lastmod></url>').join('\n') + '\n</urlset>\n');
write('robots.txt', '# 모든 검색로봇(구글봇·네이버 Yeti 포함)에 모든 파일(css·js 포함)을 열어 둬요.\nUser-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n');

// ---------- 4-1. sw.js 오프라인 파일 목록 (FILES) ----------
// 공개 페이지·연습별 안내(guide)·css·js·그림·녹음 목록을 모두 담는다. 파일을 더하거나 빼면 여기서 자동으로 맞춰진다.
// (VERSION 은 올릴 때마다 손으로 바꾼다: README '고친 뒤 다시 올릴 때')
function listDir(dir, re) {
  try { return fs.readdirSync(path.join(ROOT, dir)).filter((f) => re.test(f)).sort().map((f) => (dir ? dir + '/' : '') + f); } catch (e) { return []; }
}
const swFiles = ['./']
  .concat(listDir('', /\.html$/), ['manifest.webmanifest', 'audio/lines.csv'])
  .concat(listDir('css', /\.css$/), listDir('js', /\.js$/), listDir('js/practices', /\.js$/))
  .concat(listDir('guide', /\.html$/), listDir('img', /\.(png|svg|jpg|webp)$/));
{
  const sw = read('sw.js');
  const lines = [];
  for (let k = 0; k < swFiles.length; k += 4) lines.push('  ' + swFiles.slice(k, k + 4).map((f) => "'" + f + "'").join(', ') + ',');
  const block = '// files:start (tools/build-guides.js 가 만듦)\nconst FILES = [\n' + lines.join('\n') + '\n];\n// files:end';
  const re = /\/\/ files:start[\s\S]*?\/\/ files:end/;
  const next = re.test(sw) ? sw.replace(re, () => block) : sw.replace(/const FILES = \[[\s\S]*?\];/, () => block);
  if (next !== sw) write('sw.js', next);
  ['guide/cafe.html', 'css/guide.css', '404.html'].forEach((f) => { if (swFiles.indexOf(f) < 0) problems.push('sw.js 목록에 ' + f + ' 없음'); });
}

// ---------- 5. 검사 ----------
const all = heads.map((h) => ({ file: h.page.file, html: h.html, index: h.page.index }))
  .concat(guides.map((g) => ({ file: g.url, html: g.html, index: true, guide: true })));
const seenTitle = {}, seenDesc = {};
all.forEach((x) => {
  const h = x.html;
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const descText = desc.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  if (!title) problems.push(x.file + ': title 없음');
  if (descText.length < 80 || descText.length > 120) problems.push(x.file + ': 설명 길이 ' + descText.length + '자 (80~120자여야 해요)');
  if (seenTitle[title]) problems.push(x.file + ': 제목이 ' + seenTitle[title] + ' 와 같아요'); seenTitle[title] = x.file;
  if (seenDesc[desc]) problems.push(x.file + ': 설명이 ' + seenDesc[desc] + ' 와 같아요'); seenDesc[desc] = x.file;
  const robots = (h.match(/<meta name="robots" content="([^"]*)"/) || [])[1];
  if (robots !== (x.index ? 'index,follow' : 'noindex,follow')) problems.push(x.file + ': robots 가 ' + robots);
  const canon = (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (x.file !== '404.html' && (!canon || canon.indexOf(BASE) !== 0)) problems.push(x.file + ': canonical 이 대표 주소가 아니에요 (' + canon + ')');
  ['og:title', 'og:description', 'og:image', 'og:url'].forEach((k) => {
    const v = (h.match(new RegExp('<meta property="' + k + '" content="([^"]*)"')) || [])[1];
    if (!v) problems.push(x.file + ': ' + k + ' 없음');
    else if ((k === 'og:image' || k === 'og:url') && v.indexOf(BASE) !== 0) problems.push(x.file + ': ' + k + ' 가 대표 주소가 아니에요');
  });
  [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach((m) => {
    try { JSON.parse(m[1]); } catch (e) { problems.push(x.file + ': JSON-LD 형식 오류'); }
  });
  [...h.matchAll(/<img\b[^>]*>/g)].forEach((m) => { if (!/\balt="[^"]+"/.test(m[0])) problems.push(x.file + ': alt 없는 그림 ' + m[0]); });
  if (x.guide) {
    const h1 = (h.match(/<h1[\s>]/g) || []).length;
    if (h1 !== 1) problems.push(x.file + ': h1 이 ' + h1 + '개');
    if (/<script(?! type="application\/ld\+json")/.test(h)) problems.push(x.file + ': 안내 페이지에 자바스크립트가 있어요');
    if (!/"@type": "HowTo"/.test(h)) problems.push(x.file + ': HowTo 없음');
  }
});
const idx = read('index.html');
bases.forEach((p) => { if (idx.indexOf('href="' + guideUrl(p.id) + '"') < 0) problems.push('index.html: ' + guideUrl(p.id) + ' 링크 없음'); });
['intro.html', 'curriculum.html', 'terms.html'].forEach((f) => { if (idx.indexOf('href="' + f + '"') < 0) problems.push('index.html: ' + f + ' 링크 없음'); });

console.log('대표 주소: ' + BASE);
console.log('안내 페이지 ' + guides.length + '개, 사이트맵 ' + entries.length + '개 주소');
console.log(changed.length ? '바뀐 파일: ' + changed.join(', ') : '바뀐 파일 없음');
if (problems.length) { console.log('\n문제 ' + problems.length + '건:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('검사 통과');
