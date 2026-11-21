# 디지털 연습장

어르신 디지털 교육용 연습 사이트입니다. 설치 없이 링크 하나로 열리고, 복지관·디지털 교육 강사가 수업에서 씁니다.
서버·로그인·개인정보 수집 없이 동작하는 정적 사이트예요. (Cloudflare Pages 배포)

## 지금 있는 연습
- **카페 키오스크** (가상 매장 ‘햇살카페’) — `practice/cafe/`
  - 연습 모드: 큰 글씨 안내 + 음성 안내 + 눌러야 할 곳 반짝임 + “괜찮아요, 다시 해 볼까요?” 되돌리기
  - 실전 모드: 안내 없이, 막히면 ‘도움말’, 시간 초과 시 처음으로
  - 미션 4개, 추가 상품 권유 창 · 작은 옵션 버튼 · 포인트 적립 · 영수증 · 시간 초과 경고 · 카드 꽂기/빼기

## 폴더 구조
```
index.html                     첫 화면 (연습하기 / 실전처럼 해 보기 / 수업 안내)
teacher/index.html             강사용 수업 안내 (진행 순서 · 미션 목록 · 링크 · QR)
assets/css/design-settings.css ★ 디자인 설정 파일 (색 · 글꼴 · 글자 크기 · 간격 · 버튼 크기)
assets/css/common.css          공통 화면 스타일
assets/js/practices.js         연습 목록 (새 연습 등록)
assets/js/common/speech.js     음성 안내 (Web Speech API, 카카오톡 대응)
assets/js/common/coach.js      연습 공통 틀 (모드 · 미션 · 안내 · 되돌리기 · 칭찬)
assets/js/common/qr.js         QR 코드 생성 (외부 서비스 없이)
practice/cafe/                 카페 키오스크 연습 (menu-data.js = 메뉴·미션, cafe.js = 화면 흐름)
```

## 디자인 바꾸기
`assets/css/design-settings.css` 한 파일만 고치면 됩니다. 키오스크 안쪽 색은 `--k-` 로 시작하는 값이에요.

## 새 연습 추가하기 (기차표 · 병원 접수 · 송금 · 택시 등)
1. `practice/<이름>/` 폴더를 만들고 카페 폴더를 참고해 `index.html`, `data.js`, `<이름>.js` 작성
2. `<이름>.js` 에서 `DPCoach.run({ id, title, homeHref: "../../", missions, createSim })` 호출
   - `createSim(api)` 는 `{ mount(el), hint(), undo(), destroy() }` 를 돌려주면 됩니다.
   - 화면이 바뀔 때 `api.changed()`, 미션과 다르게 눌렀을 때 `api.wrong("이유")`, 끝나면 `api.finish({ success, problems })`
   - 눌러야 할 버튼에는 `data-k="이름"` 을 붙이고, `hint()` 가 `{ text, key }` 를 돌려주면 반짝임·음성 안내가 자동으로 붙어요.
3. `assets/js/practices.js` 에 한 줄 추가 (`ready: true`). 연습이 2개 이상이면 첫 화면에서 고르기 화면이 나옵니다.

## 음성 안내와 카카오톡
- 안드로이드 카카오톡 인앱 브라우저(WebView)는 Web Speech API를 지원하지 않아 소리가 나지 않습니다.
  → 첫 화면에 ‘크롬으로 열기’(`kakaotalk://web/openExternal?url=`) 버튼을 보여 줍니다.
- 아이폰 카카오톡은 대부분 소리가 납니다(첫 소리는 화면을 누른 뒤).
- 더 확실한 대안: 안내 문장을 미리 녹음한 mp3 파일로 넣으면 카카오톡 안에서도 재생됩니다.

## 테스트용 주소
- `?mode=practice&mission=m1` 미션 바로 열기 / `&fast=1` 시간 초과를 25초로 줄여 시험

## 로컬에서 보기
```
python3 -m http.server 8080
```
