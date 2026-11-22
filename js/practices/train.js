/* 기차표 예매 — 가상 철도 '한빛철도' 승차권 발매기 */
(function () {
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const STATIONS = [['daejeon', '대전'], ['daegu', '동대구'], ['busan', '부산'], ['gwangju', '광주송정']];
  const TRAINS = [
    { id: '0830', dep: '08:30', arr: '11:10', soldOut: true },
    { id: '1000', dep: '10:00', arr: '12:40', soldOut: false },
    { id: '1230', dep: '12:30', arr: '15:12', soldOut: false },
  ];
  const FARE = 59800;
  function seniorFare() { return Math.round(FARE * 0.7 / 100) * 100; }
  const TAKEN = ['1A', '1B', '2C', '3A', '3D', '4B', '6C', '6D'];

  function dateLabel(off) {
    const d = new Date(); d.setDate(d.getDate() + off);
    return { md: (d.getMonth() + 1) + '월 ' + d.getDate() + '일', day: DAYS[d.getDay()] };
  }

  function render(s, ui) {
    const top = ui.top('🚆 한빛철도 승차권', '서울역');
    if (s.screen === 'start') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🚆</div><p class="k-title">한빛철도 승차권 발매기</p><div class="k-grid one">' +
        ui.btn('start', '<span class="em">🎫</span>승차권 사기', { cls: 'primary big' }) +
        ui.btn('refund', '<span class="em">↩️</span>표 바꾸기·돌려주기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'to') {
      let h = top + '<div class="k-body"><div class="k-sum"><p><span>출발</span><b>서울</b></p><p><span>도착</span><b>?</b></p></div><p class="k-title">어디로 가세요?</p><div class="k-grid">';
      STATIONS.forEach(function (st) { h += ui.btn('to:' + st[0], st[1], { cls: 'big' }); });
      return h + '</div></div>';
    }
    if (s.screen === 'date') {
      let h = top + '<div class="k-body"><div class="k-sum"><p><span>서울 → 부산</span><b></b></p></div><p class="k-title">언제 가세요?</p><div class="k-grid three">';
      for (let i = 0; i < 6; i++) {
        const d = dateLabel(i);
        h += ui.btn('date:' + i, d.md + '<small>' + (i === 0 ? '오늘' : i === 1 ? '내일' : d.day + '요일') + '</small>');
      }
      return h + '</div></div>';
    }
    if (s.screen === 'people') {
      function row(key, label, sub, n) {
        return '<div class="k-line"><span><b>' + label + '</b><br><small>' + sub + '</small></span><span class="k-qty">' +
          ui.btn(key + ':-', '−', { label: label + ' 한 명 빼기' }) + '<b>' + n + '</b>' + ui.btn(key + ':+', '+', { label: label + ' 한 명 더하기' }) + '</span></div>';
      }
      return top + '<div class="k-body"><div class="k-sum"><p><span>서울 → 부산</span><b>' + dateLabel(1).md + '</b></p></div>' +
        '<p class="k-title">몇 분이 타세요?</p><div class="k-list">' +
        row('adult', '어른', '만 13세 ~ 64세', s.adult) +
        row('senior', '경로', '만 65세 이상 (할인)', s.senior) +
        row('child', '어린이', '만 6세 ~ 12세', 0) + '</div>' +
        '<div class="k-bottom">' + ui.btn('search', '🔍 열차 찾기', { cls: 'primary', disabled: s.adult + s.senior === 0 }) + '</div></div>';
    }
    if (s.screen === 'trains') {
      let h = top + '<div class="k-body"><div class="k-sum"><p><span>서울 → 부산</span><b>' + dateLabel(1).md + ' · 경로 1명</b></p></div><p class="k-title">기차 시간을 고르세요</p><div class="k-list">';
      TRAINS.forEach(function (t) {
        h += ui.btn('train:' + t.id, '<b>' + t.dep + ' 출발 → ' + t.arr + ' 도착</b><small>' + (t.soldOut ? '자리 없음 (매진)' : '일반실 자리 있음 · ' + ui.won(FARE)) + '</small>', { disabled: t.soldOut });
      });
      return h + '</div></div>';
    }
    if (s.screen === 'seat') {
      let h = top + '<div class="k-body"><p class="k-title">자리를 고르세요</p><p class="k-text">5호차 · 앞쪽이 기차 가는 방향 ⬆️<br>A·D는 창가, B·C는 통로 쪽이에요.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) 18px repeat(2,minmax(0,1fr));gap:6px;max-width:330px;margin:0 auto;width:100%">';
      for (let r = 1; r <= 6; r++) {
        ['A', 'B', '', 'C', 'D'].forEach(function (c) {
          if (!c) { h += '<span></span>'; return; }
          const id = r + c;
          const taken = TAKEN.indexOf(id) >= 0;
          h += ui.btn('seat:' + id, taken ? '✕' : id, { cls: s.seat === id ? 'primary' : '', disabled: taken, label: taken ? id + ' 이미 팔린 자리' : id + ' 자리' });
        });
      }
      h += '</div><p class="k-text">✕ 표시는 이미 팔린 자리예요.</p><div class="k-bottom">' +
        ui.btn('seat-ok', '선택 완료' + (s.seat ? ' (' + s.seat + ')' : ''), { cls: 'primary', disabled: !s.seat }) + '</div></div>';
      return h;
    }
    if (s.screen === 'confirm') {
      return top + '<div class="k-body"><p class="k-title">표 내용을 확인하세요</p><div class="k-sum">' +
        '<p><span>구간</span><b>서울 → 부산</b></p><p><span>날짜</span><b>' + dateLabel(1).md + '</b></p>' +
        '<p><span>시간</span><b>10:00 출발</b></p><p><span>자리</span><b>5호차 ' + s.seat + ' (창가)</b></p>' +
        '<p><span>원래 요금</span><span>' + ui.won(FARE) + '</span></p><p><span>경로 할인 (30%)</span><span>− ' + ui.won(FARE - seniorFare()) + '</span></p>' +
        '<p><b>내실 돈</b><b>' + ui.won(seniorFare()) + '</b></p></div>' +
        '<p class="k-note">경로 할인은 표를 살 때 나이를 확인할 수 있는 신분증을 갖고 타야 해요.</p>' +
        '<div class="k-bottom">' + ui.btn('back', '이전') + ui.btn('pay', '💳 결제하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">승차권이 나왔어요!</p>' +
      '<div class="k-ticket"><p class="k-text">' + dateLabel(1).md + ' · 서울 10:00 → 부산 12:40</p><div class="num">5호차 ' + s.seat + '</div><p class="k-text">경로 ' + ui.won(seniorFare()) + '</p></div>' +
      ui.btn('take', '🎫 승차권과 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'train',
    title: '기차표 예매',
    place: '한빛철도',
    emoji: '🚆',
    summary: '역 발매기에서 내일 부산 가는 기차표를 경로 할인으로 사요. 날짜·시간·창가 자리를 골라요.',
    level: '어려움',
    device: 'kiosk',
    theme: { brand: '#0b5c7a', ink: '#ffffff', soft: '#e3f1f6' },
    tips: [
      '만 65세 이상은 ‘경로’로 고르면 할인돼요. 탈 때 신분증을 꼭 챙기세요.',
      '‘매진’은 자리가 다 팔렸다는 뜻이에요. 다른 시간을 고르면 돼요.',
      '자리 번호의 A·D는 창가, B·C는 통로 쪽이에요.',
    ],
    init: function () { return { screen: 'start', adult: 1, senior: 0, seat: null }; },
    steps: [
      { say: '역에 있는 기차표 발매기예요. ‘승차권 사기’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'to'; }, print: ['‘승차권 사기’와 ‘표 바꾸기·돌려주기’.', '‘승차권 사기’를 누른다.'] },
      { say: '출발은 서울이에요. 가는 곳 ‘부산’을 눌러요.', target: 'to:busan',
        apply: function (a, s) { s.screen = 'date'; },
        wrong: function (a) { return a.indexOf('to:') === 0 ? '오늘은 부산에 가 볼게요. ‘부산’을 찾아 눌러요.' : null; },
        print: ['출발: 서울, 도착역 목록(대전·동대구·부산·광주송정).', '‘부산’을 누른다.'] },
      { say: '날짜를 골라요. ‘내일’이라고 적힌 칸을 눌러요.', target: 'date:1',
        apply: function (a, s) { s.screen = 'people'; },
        wrong: function (a) { return a.indexOf('date:') === 0 ? '날짜 칸 아래 작은 글씨를 보세요. ‘내일’이라고 적힌 칸을 눌러요.' : null; },
        print: ['오늘부터 6일치 날짜 칸. 칸마다 ‘오늘·내일·요일’이 적혀 있어요.', '‘내일’ 칸을 누른다.'] },
      { say: '타는 사람 수예요. 만 65세 이상은 ‘경로’예요. 경로 줄의 ‘+’를 눌러요.', target: 'senior:+',
        apply: function (a, s) { s.senior = 1; }, print: ['어른·경로·어린이 줄, 줄마다 − 숫자 + 버튼. 처음엔 어른 1명.', '경로 줄의 ‘+’를 누른다.'] },
      { say: '지금 어른 1명, 경로 1명이에요. 혼자 가니까 어른 줄의 ‘−’를 눌러 0명으로 만들어요.', target: 'adult:-',
        apply: function (a, s) { s.adult = 0; }, print: ['어른 1명 + 경로 1명이 된 상태.', '어른 줄의 ‘−’를 눌러 어른을 0명으로 만든다.'] },
      { say: '경로 1명만 남았어요. ‘열차 찾기’를 눌러요.', target: 'search',
        apply: function (a, s) { s.screen = 'trains'; }, print: ['경로 1명, 아래쪽 ‘열차 찾기’.', '‘열차 찾기’를 누른다.'] },
      { say: '8시 30분 기차는 ‘매진’, 곧 자리가 다 팔렸어요. ‘10:00 출발’ 기차를 눌러요.', target: 'train:1000',
        apply: function (a, s) { s.screen = 'seat'; }, print: ['기차 시간 목록. 흐린 줄은 ‘매진’(자리 없음).', '‘10:00 출발’을 누른다.'] },
      { say: '자리를 골라요. 창가 자리 ‘5A’를 눌러요.', target: 'seat:5A',
        accept: function (a) { return a === 'seat:5A'; },
        apply: function (a, s) { s.seat = '5A'; },
        wrong: function (a) { return a.indexOf('seat:') === 0 ? '그 자리도 괜찮지만, 오늘은 창가 ‘5A’를 골라 볼게요.' : null; },
        print: ['좌석 배치도. A·D 창가, B·C 통로, ✕는 팔린 자리.', '‘5A’를 누른다.'] },
      { say: '고른 자리가 파랗게 바뀌었어요. ‘선택 완료’를 눌러요.', target: 'seat-ok',
        apply: function (a, s) { s.screen = 'confirm'; }, print: ['고른 자리가 색칠되고 ‘선택 완료(5A)’가 켜져요.', '‘선택 완료’를 누른다.'] },
      { say: '요금을 보세요. 경로 할인으로 30% 싸졌어요. 맞으면 ‘결제하기’를 눌러요.', target: 'pay',
        apply: function (a, s) { s.screen = 'card'; }, print: ['구간·날짜·시간·자리, 원래 요금과 경로 할인, 내실 돈.', '할인된 금액을 함께 확인하고 ‘결제하기’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '승차권이 나왔어요. 표와 카드를 꼭 챙겨요.', target: 'take',
        print: ['승차권에 날짜·시간·호차·자리.', '승차권과 카드를 챙긴다. 호차와 자리 번호를 소리 내어 읽어 본다.'] },
    ],
    render: render,
  });
})();
