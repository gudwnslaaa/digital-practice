/* 기차표 다른 모양 기계 — 가상 철도 '바람철도' 승차권 발매기
 * 처음 기계(한빛철도)와 같은 과제, 다른 순서·배치: 날짜와 사람 수를 먼저 묻고 도착역은 나중에,
 * 도착역은 왼쪽 세로 목록, '선택 완료'와 '결제'는 오른쪽 위, '표 내용' 대신 '예매 내역'.
 */
(function () {
  const A = DP.byId.train;
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const STATIONS = [['daejeon', '대전'], ['daegu', '동대구'], ['busan', '부산'], ['gwangju', '광주송정']];
  const TRAINS = [
    { id: '0830', dep: '08:30', soldOut: true },
    { id: '1000', dep: '10:00', soldOut: false },
    { id: '1230', dep: '12:30', soldOut: false },
  ];
  const FARES = { daejeon: 23700, daegu: 43500, busan: 59800, gwangju: 46800 };
  const TAKEN = ['1A', '1B', '2C', '3A', '3D', '4B', '6C', '6D'];
  function fare(s) { return FARES[s.to] || FARES.busan; }
  function pay(s) { return fare(s) * s.adult + Math.round(fare(s) * 0.7 / 100) * 100 * s.senior; }
  function station(id) { const x = STATIONS.find(function (t) { return t[0] === id; }); return x ? x[1] : '?'; }
  function dateLabel(off) { const d = new Date(); d.setDate(d.getDate() + off); return { md: (d.getMonth() + 1) + '/' + d.getDate(), day: DAYS[d.getDay()] }; }
  function dayWord(i) { return i === 0 ? '오늘' : i === 1 ? '내일' : i === 2 ? '모레' : dateLabel(i).day + '요일'; }
  function isWindow(seat) { return /[AD]$/.test(seat || ''); }
  function trainOf(id) { return TRAINS.find(function (t) { return t.id === id; }) || TRAINS[1]; }

  const toPick = DP.pick('to', { 'to:daejeon': 'daejeon', 'to:daegu': 'daegu', 'to:busan': 'busan', 'to:gwangju': 'gwangju' });
  const datePick = DP.pick('date', { 'date:0': 0, 'date:1': 1, 'date:2': 2, 'date:3': 3, 'date:4': 4, 'date:5': 5 });
  const trainPick = DP.pick('train', { 'train:1000': '1000', 'train:1230': '1230' });
  function peopleTarget(s) {
    if (s.senior < s.m.senior) return 'senior:+';
    if (s.adult > s.m.adult) return 'adult:-';
    if (s.adult < s.m.adult) return 'adult:+';
    if (s.senior > s.m.senior) return 'senior:-';
    return 'people-ok';
  }
  function seatTarget(s) {
    const want = s.m.seat || (isWindow(s.seat) ? s.seat : '2A');
    return s.seat === want ? 'seat-ok' : 'seat:' + want;
  }

  function top(s, ui, act) {
    const t = ui.top('🍃 바람철도 발매기', '');
    return act ? t.replace(/<\/div>$/, act + '</div>') : t;
  }
  function summary(s) {
    return '<div class="k-sum"><p><span>' + (s.date == null ? '날짜 ?' : dateLabel(s.date).md + ' (' + dayWord(s.date) + ')') + '</span><b>서울 → ' + station(s.to) + '</b></p></div>';
  }

  function render(s, ui) {
    if (s.screen === 'start') {
      return top(s, ui) + '<div class="k-body" style="justify-content:center"><div class="k-icon">🍃🚄</div><p class="k-title">바람철도</p><div class="k-grid">' +
        ui.btn('find', '예매한 표 찾기', { cls: 'big' }) + ui.btn('start', '승차권 예매', { cls: 'primary big' }) + '</div></div>';
    }
    if (s.screen === 'date') {
      let h = top(s, ui) + '<div class="k-body"><p class="k-title">타는 날을 먼저 골라요</p><div class="k-list">';
      for (let i = 0; i < 6; i++) { const d = dateLabel(i); h += ui.btn('date:' + i, '<b>' + d.md + ' (' + d.day + ')</b><small>' + dayWord(i) + '</small>'); }
      return h + '</div></div>';
    }
    if (s.screen === 'people') {
      function row(key, label, sub, n) {
        return '<div class="k-line"><span><b>' + label + '</b><br><small>' + sub + '</small></span><span class="k-qty">' +
          ui.btn(key + ':-', '−', { label: label + ' 한 명 빼기' }) + '<b>' + n + '</b>' + ui.btn(key + ':+', '+', { label: label + ' 한 명 더하기' }) + '</span></div>';
      }
      return top(s, ui) + '<div class="k-body">' + summary(s) + '<p class="k-title">인원</p><div class="k-list">' +
        row('senior', '경로', '만 65세 이상', s.senior) + row('adult', '일반', '만 13세 이상', s.adult) + row('child', '어린이', '만 6~12세', 0) + '</div>' +
        '<div class="k-bottom">' + ui.btn('people-ok', '도착역 고르기', { cls: 'primary', disabled: s.adult + s.senior === 0 }) + '</div></div>';
    }
    if (s.screen === 'to') {
      let h = top(s, ui) + '<div class="k-body">' + summary(s) + '<div class="k-split"><div class="k-vtabs">';
      STATIONS.forEach(function (x) { h += ui.btn('to:' + x[0], x[1]); });
      return h + '</div><div class="k-split-main"><p class="k-text" style="text-align:left">출발: 서울<br>왼쪽에서 도착역을 누르세요.</p></div></div></div>';
    }
    if (s.screen === 'trains') {
      let h = top(s, ui) + '<div class="k-body">' + summary(s) + '<p class="k-title">출발 시각</p><div class="k-grid three">';
      TRAINS.forEach(function (t) { h += ui.btn('train:' + t.id, t.dep + '<small>' + (t.soldOut ? '매진' : '일반실 ' + ui.won(fare(s))) + '</small>', { disabled: t.soldOut }); });
      return h + '</div><p class="k-note">‘매진’은 자리가 다 팔린 기차예요.</p></div>';
    }
    if (s.screen === 'seat') {
      let h = top(s, ui, ui.btn('seat-ok', '선택 완료', { cls: 'k-top-act', disabled: !s.seat })) +
        '<div class="k-body"><p class="k-title">좌석을 고르세요</p><p class="k-text">3호차 · A·D 창가 / B·C 통로</p>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) 18px repeat(2,minmax(0,1fr));gap:6px;max-width:330px;margin:0 auto;width:100%">';
      for (let r = 1; r <= 6; r++) {
        ['A', 'B', '', 'C', 'D'].forEach(function (c) {
          if (!c) { h += '<span></span>'; return; }
          const id = r + c, taken = TAKEN.indexOf(id) >= 0;
          h += ui.btn('seat:' + id, taken ? '✕' : id, { cls: s.seat === id ? 'primary' : '', disabled: taken, label: taken ? id + ' 이미 팔린 자리' : id + ' 자리' });
        });
      }
      return h + '</div><p class="k-text">고른 좌석: <b>' + (s.seat || '없음') + '</b> · 다 고르면 오른쪽 위 ‘선택 완료’</p></div>';
    }
    if (s.screen === 'confirm') {
      return top(s, ui, ui.btn('pay', '결제', { cls: 'k-top-act' })) + '<div class="k-body"><p class="k-title">예매 내역</p><div class="k-sum">' +
        '<p><span>날짜</span><b>' + dateLabel(s.date).md + ' (' + dayWord(s.date) + ')</b></p><p><span>구간</span><b>서울 → ' + station(s.to) + '</b></p>' +
        '<p><span>출발</span><b>' + trainOf(s.train).dep + '</b></p><p><span>좌석</span><b>3호차 ' + s.seat + (isWindow(s.seat) ? ' 창가' : ' 통로') + '</b></p>' +
        '<p><span>인원</span><b>' + [s.adult ? '일반 ' + s.adult : '', s.senior ? '경로 ' + s.senior : ''].filter(Boolean).join(' · ') + '</b></p>' +
        '<p><b>결제 금액</b><b>' + ui.won(pay(s)) + '</b></p></div><p class="k-note">내용이 맞으면 오른쪽 위 ‘결제’를 눌러요. 경로 할인은 신분증을 갖고 타야 해요.</p></div>';
    }
    if (s.screen === 'card') {
      return top(s, ui) + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳</div><p class="k-title">카드를 아래 투입구에 넣어 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 넣는 것과 같아요.</p>' + ui.btn('insert-card', '카드 넣기', { cls: 'primary big' }) + '</div>';
    }
    return top(s, ui) + '<div class="k-body" style="justify-content:center"><p class="k-title">승차권 발권 완료</p>' +
      '<div class="k-ticket"><p class="k-text">' + dateLabel(s.date).md + ' 서울 ' + trainOf(s.train).dep + ' → ' + station(s.to) + '</p><div class="num">3호차 ' + s.seat + '</div></div>' +
      ui.btn('take', '승차권과 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'train-b',
    variantOf: 'train',
    title: '기차표 예매 (다른 모양 기계)',
    place: '바람철도',
    summary: '처음 기계와 같은 표를 순서가 다른 기계에서 사요. 날짜·인원을 먼저, 도착역은 왼쪽 세로 목록, 선택 완료·결제 버튼은 오른쪽 위예요.',
    level: '어려움',
    device: 'kiosk',
    timer: 120,
    theme: { brand: '#8a3b12', ink: '#ffffff', soft: '#f8ebe3' },
    tips: [
      '발매기마다 묻는 순서가 달라요. 날짜를 먼저 묻는 기계도, 도착역을 먼저 묻는 기계도 있어요.',
      '‘선택 완료’나 ‘결제’ 버튼이 화면 오른쪽 위에 있는 기계도 있어요.',
      '‘예매 내역’, ‘표 내용’은 같은 뜻이에요. 결제 전에 날짜·역·시간을 꼭 다시 읽어 보세요.',
    ],
    missions: A.missions,
    check: A.check,
    init: function () { return { screen: 'start', to: null, date: null, adult: 1, senior: 0, train: null, seat: null }; },
    steps: [
      { say: '바람철도 발매기예요. 오른쪽 ‘승차권 예매’를 눌러요. 왼쪽은 미리 산 표를 찾는 버튼이에요.', ask: '표를 새로 사요.', target: 'start',
        apply: function (a, s) { s.screen = 'date'; }, print: ['‘예매한 표 찾기 / 승차권 예매’.', '오른쪽 ‘승차권 예매’를 누른다.'] },
      { say: '이 기계는 날짜를 먼저 물어요. 작은 글씨 ‘내일’이 있는 줄을 눌러요.', ask: '타는 날을 과제대로 골라요. 작은 글씨(오늘·내일·모레)를 보세요.',
        target: datePick.target, choose: datePick.choose, set: datePick.set,
        apply: function (a, s) { s.screen = 'people'; }, print: ['날짜가 한 줄씩(월/일, 요일, 오늘·내일).', '‘내일’ 줄을 누른다.'] },
      { say: function (s) {
          const t = peopleTarget(s);
          if (t === 'senior:+') return '인원이에요. 이 기계는 ‘경로’ 줄이 맨 위예요. 경로 ‘+’를 눌러요.';
          if (t === 'adult:-') return '일반 1명이 미리 들어 있어요. 일반 줄의 ‘−’를 눌러 0명으로 만들어요.';
          return '경로 1명이에요. ‘도착역 고르기’를 눌러요.';
        },
        ask: '인원을 과제대로 맞추고 ‘도착역 고르기’를 눌러요. 처음에는 일반 1명으로 되어 있어요.',
        target: peopleTarget,
        choose: function (a) { return /^(adult|senior):[+-]$/.test(a) || a === 'people-ok'; },
        apply: function (a, s) {
          if (a === 'people-ok') { s.screen = 'to'; return; }
          const k = a.split(':')[0];
          s[k] = Math.max(0, Math.min(6, s[k] + (a.slice(-1) === '+' ? 1 : -1)));
        },
        done: function (s) { return s.screen === 'to'; },
        print: function (s) {
          const t = peopleTarget(s);
          if (t === 'senior:+') return ['인원: 경로(맨 위) / 일반 / 어린이. 처음엔 일반 1명.', '경로 ‘+’를 누른다.'];
          if (t === 'adult:-') return ['경로 1명 + 일반 1명.', '일반 ‘−’를 눌러 0명으로 만든다.'];
          return ['경로 1명.', '‘도착역 고르기’를 누른다.'];
        } },
      { say: '도착역은 왼쪽 세로 목록에 있어요. ‘부산’을 눌러요.', ask: '도착역을 과제대로 골라요. 목록이 왼쪽에 세로로 있어요.',
        target: toPick.target, choose: toPick.choose, set: toPick.set,
        apply: function (a, s) { s.screen = 'trains'; }, print: ['왼쪽 세로 목록: 대전·동대구·부산·광주송정.', '‘부산’을 누른다.'] },
      { say: '출발 시각이에요. 08:30은 매진이에요. ‘10:00’을 눌러요.', ask: '출발 시각을 과제대로 골라요.',
        target: trainPick.target, choose: trainPick.choose, set: trainPick.set,
        apply: function (a, s) { s.screen = 'seat'; }, print: ['출발 시각 세 칸. 흐린 칸은 매진.', '‘10:00’을 누른다.'] },
      { say: function (s) { return seatTarget(s) === 'seat-ok' ? '좌석을 골랐어요. 이 기계는 ‘선택 완료’가 오른쪽 위에 있어요.' : '창가 좌석 ‘5A’를 눌러요.'; },
        ask: '과제대로 좌석을 고르고 ‘선택 완료’를 눌러요. 버튼 자리를 잘 찾아보세요.',
        target: seatTarget,
        choose: function (a, s) { return /^seat:/.test(a) || (a === 'seat-ok' && !!s.seat); },
        apply: function (a, s) { if (a === 'seat-ok') s.screen = 'confirm'; else s.seat = a.slice(5); },
        done: function (s) { return s.screen === 'confirm'; },
        print: function (s) {
          return seatTarget(s) === 'seat-ok' ? ['오른쪽 위 ‘선택 완료’가 켜져요.', '오른쪽 위 ‘선택 완료’를 누른다.'] : ['좌석 배치도. A·D 창가.', '‘5A’를 누른다.'];
        } },
      { say: '‘예매 내역’을 확인해요. 맞으면 오른쪽 위 ‘결제’를 눌러요.', ask: '예매 내역을 확인하고 결제해요.', target: 'pay',
        apply: function (a, s) { s.screen = 'card'; }, print: ['예매 내역: 날짜·구간·출발·좌석·인원·금액.', '오른쪽 위 ‘결제’를 누른다.'] },
      { say: '연습에서는 ‘카드 넣기’ 버튼이 카드를 넣는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드 투입구 안내.', '카드를 넣는다 (연습: ‘카드 넣기’).'] },
      { say: '승차권이 나왔어요. 표와 카드를 챙겨요.', target: 'take', print: ['승차권: 호차와 좌석.', '승차권과 카드를 챙긴다.'] },
    ],
    render: render,
  });
})();
