# 디지털 연습장

어르신 디지털 교육용 연습 사이트. 설치 없이 열어서 키오스크·ATM·배달 앱을 미리 눌러 본다.
모든 가게·기관 이름은 가상이고, 진짜 주문·결제·돈은 오가지 않는다.

**공개 주소: https://gudwnslaaa.github.io/digital-practice/**

## 여는 방법
- 이 컴퓨터에서: `index.html` 을 더블클릭 (인터넷 없어도 됨. 단, 오프라인 저장·홈 화면 추가는 인터넷 주소로 열 때만)
- 확인용 작은 서버: `node tools/serve.mjs` → http://localhost:5190
- 다른 사람에게 링크로: 위 공개 주소. 공개 저장소 `gudwnslaaa/digital-practice` 에 이 폴더 내용을 올리면 GitHub Pages 가 자동으로 게시한다 (작업 기록 md 파일은 올리지 않음).

## 들어 있는 것
- 연습 8가지: 카페 · 햄버거 · 기차표 · 병원 접수 · 은행 ATM · 배달 앱(결제 직전까지) · 영화관 · 무인 민원 발급기
- **따라 하기**: 노란 테두리 + ‘여기’ 표시, 소리 안내. 잘못 눌러 화면이 넘어가면 “괜찮아요, 다시 해 볼까요?” + **↩ 되돌리기**
- **혼자 해보기 + 미션**: 연습마다 미션 2~3개. 끝나면 미션과 비교해 ‘미션 성공’ 또는 ‘미션과 다른 곳’ 목록
- 헷갈리는 진짜 기계 흉내: 추가 상품 권유 창(큰 ‘추가하기’ / 작은 ‘추가 안 함’), 포인트 적립 물음(번호 입력은 막음), 영수증 출력 물음, 일부러 작은 ＋/− 버튼, **남은 시간**과 시간 경고 창(혼자 해보기는 0초면 처음으로, 따라 하기는 기다려 줌)
- 카카오톡 안 브라우저 대응: 안드로이드 카톡에서 소리가 안 나면 ‘크롬으로 열기’ 버튼, 아이폰 카톡은 무음 스위치·Safari 안내. 첫 화면 ‘소리 확인하기’
- 손떨림 대비: 같은 버튼을 0.4초 안에 또 누르면 한 번으로 친다
- 강사용 화면 `teacher.html`: 프로젝터용 큰 QR(인터넷 서비스 없이 만듦, 첫 화면/연습별), 주소 복사, 전체 화면, 수업 진행 순서, 연습 목록과 인쇄 링크
- A4 인쇄 `print.html?id=<연습>|all`: 미션 1의 단계표 + 알아 둘 점 + 나머지 미션
- 오프라인: 한 번 열면 기기에 저장돼 인터넷 없이도 열림, 휴대폰 홈 화면에 추가 가능 (`manifest.webmanifest`, `sw.js`)

## ★ 디자인 바꾸기
**`css/design-settings.css` 한 파일**에 색 · 글꼴 · 글자 크기(보통/크게/아주 크게) · 간격 · 버튼 크기가 모여 있다. 이 파일 값만 고치면 모든 화면에 반영된다.
(모양 규칙은 `css/common.css`, 인쇄 페이지는 흑백 인쇄용으로 `print.html` 안에 따로 있다.)
버튼 크기 `--tap` 은 56px 아래로 줄이지 않는다. `--tap-tiny` 는 ‘일부러 작은 버튼’ 흉내용이다.

## 파일
- `index.html` 연습 고르기 · `practice.html?id=<연습>&mode=guided|solo[&mission=m2]` 연습 · `print.html` 인쇄 · `teacher.html` 강사용
- `js/engine.js` 공통 틀 · `js/practices/*.js` 연습 하나씩 · `js/qr.js` QR 만들기
- `tools/autocheck.js` 자동 점검 (연습 페이지에서 불러오면 `window.DP_CHECK` 에 결과)
- 확인용 주소: `&fast=1` 남은 시간 25초 · `?ua=kakao-android` / `?ua=kakao-ios` 카카오톡 안내 미리 보기

## 새 연습 추가
`js/practices/` 에 파일 하나를 만들고 `DP.register({...})` (형식은 engine.js 맨 위 설명: missions, check, steps 의 choose/ask/skip 등).
네 HTML 파일(index·practice·print·teacher)에 `<script>` 한 줄씩, `sw.js` 의 FILES 에 한 줄 추가하고 VERSION 을 바꾼다.
