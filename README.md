# 디지털 연습장

어르신 디지털 교육용 연습 사이트예요. 설치 없이 링크 하나로 열어서 키오스크·ATM·배달 앱을 미리 눌러 봐요.
모든 가게·기관 이름은 가상이고, 진짜 주문·결제·돈은 오가지 않아요. 로그인·개인정보 수집도 없어요.

**바로 써 보기: https://gudwnslaaa.github.io/digital-practice/**

## 연습 8가지
카페 키오스크 · 패스트푸드 키오스크 · 기차표 · 병원 접수 · 은행 ATM · 배달 앱(결제 직전까지) · 영화관 키오스크 · 무인 민원 발급기(등본)

- **따라 하기**: 누를 곳을 노란 테두리로 알려 주고, 안내를 소리로도 읽어 줘요.
- **혼자 해보기**: 알려 주지 않아요. 세 번 틀리면 힌트 버튼이 나와요.
- 글씨 크기(보통·크게·아주 크게), 소리 켜기/끄기, 처음부터 다시, 다 하면 걸린 시간 표시
- 강사용: 연습마다 A4 한 장짜리 단계 설명 인쇄 (`print.html?id=all` 은 전부)
- 완료 기록은 그 기기의 브라우저에만 저장돼요.

## 파일
- `index.html` 연습 고르기 · `practice.html?id=<연습>&mode=guided|solo` 연습 · `print.html?id=<연습>|all` A4 인쇄
- `js/engine.js` 공통 틀 · `js/practices/*.js` 연습 하나씩 · `css/common.css`
- `tools/autocheck.js` 자동 점검 (연습 페이지 콘솔에서 불러오면 `window.DP_CHECK` 에 결과)

## 내 컴퓨터에서 보기
`index.html` 을 더블클릭하거나, `node tools/serve.mjs` → http://localhost:5190

## 새 연습 추가
`js/practices/` 에 파일 하나를 만들고 `DP.register({...})` (형식은 engine.js 맨 위 설명), 세 HTML 파일에 `<script>` 한 줄씩 추가.

이전 카페 키오스크 첫 버전은 저장소 기록(첫 커밋 `c41554e`)에 남아 있어요.
