/* 영화관 키오스크 — 가상 영화관 '별빛시네마' (영화 제목도 모두 가상) */
(function () {
  const MOVIES = [
    { id: 'spring', title: '봄날의 기차', age: '전체 관람가', min: 118, em: '🚂' },
    { id: 'sea', title: '바다의 노래', age: '12세 이상', min: 105, em: '🌊' },
    { id: 'space', title: '우주 탐험대', age: '전체 관람가', min: 96, em: '🚀' },
  ];
  const TIMES = [['1120', '11:20', '여유'], ['1430', '14:30', '여유'], ['1710', '17:10', '매진']];
  const PRICE = 12000;
  const TAKEN = ['A1', 'A2', 'B3', 'C2', 'C3', 'D5', 'E1'];
  const WANT = ['E3', 'E4'];

  function render(s, ui) {
    const top = ui.top('🌟 별빛시네마', '');
    if (s.screen === 'start') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🎬🍿</div><p class="k-title">별빛시네마</p><div class="k-grid one">' +
        ui.btn('start', '<span class="em">🎟️</span>영화 표 사기', { cls: 'primary big' }) +
        ui.btn('print', '<span class="em">📱</span>미리 산 표 뽑기', { cls: 'big' }) +
        ui.btn('snack', '<span class="em">🍿</span>팝콘·음료 사기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'movie') {
      let h = top + '<div class="k-body"><p class="k-title">어떤 영화를 보시겠어요?</p><div class="k-list">';
      MOVIES.forEach(function (m) {
        h += ui.btn('movie:' + m.id, '<b>' + m.em + ' ' + m.title + '</b><small>' + m.age + ' · ' + m.min + '분</small>');
      });
      return h + '</div></div>';
    }
    if (s.screen === 'time') {
      let h = top + '<div class="k-body"><p class="k-title">🚂 봄날의 기차</p><p class="k-text">오늘 상영 시간을 고르세요</p><div class="k-grid three">';
      TIMES.forEach(function (t) {
        h += ui.btn('time:' + t[0], t[1] + '<small>' + (t[2] === '매진' ? '자리 없음' : '3관 · 자리 있음') + '</small>', { disabled: t[2] === '매진' });
      });
      return h + '</div></div>';
    }
    if (s.screen === 'people') {
      function row(key, label, sub, n) {
        return '<div class="k-line"><span><b>' + label + '</b><br><small>' + sub + '</small></span><span class="k-qty">' +
          ui.btn(key + ':-', '−', { label: label + ' 한 명 빼기' }) + '<b>' + n + '</b>' + ui.btn(key + ':+', '+', { label: label + ' 한 명 더하기' }) + '</span></div>';
      }
      return top + '<div class="k-body"><p class="k-title">몇 분이 보세요?</p><div class="k-list">' +
        row('adult', '일반', ui.won(PRICE), s.adult) + row('teen', '청소년', ui.won(9000), 0) + row('senior', '경로·우대', ui.won(7000), 0) + '</div>' +
        '<div class="k-bottom">' + ui.btn('people-ok', '자리 고르러 가기', { cls: 'primary', disabled: s.adult === 0 }) + '</div></div>';
    }
    if (s.screen === 'seat') {
      let h = top + '<div class="k-body"><p class="k-title">자리 2개를 고르세요</p>' +
        '<div style="background:#3b3f47;color:#fff;text-align:center;border-radius:6px;padding:4px;font-weight:800">스크린 (화면)</div>' +
        '<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;max-width:360px;margin:6px auto 0;width:100%">';
      ['A', 'B', 'C', 'D', 'E'].forEach(function (r) {
        for (let c = 1; c <= 5; c++) {
          const id = r + c, taken = TAKEN.indexOf(id) >= 0, mine = s.seats.indexOf(id) >= 0;
          h += ui.btn('seat:' + id, taken ? '✕' : id, { cls: mine ? 'primary' : '', disabled: taken, label: taken ? id + ' 이미 팔린 자리' : id + ' 자리' });
        }
      });
      h += '</div><p class="k-text">✕는 이미 팔린 자리 · 고른 자리: <b>' + (s.seats.join(', ') || '없음') + '</b></p>' +
        '<div class="k-bottom">' + ui.btn('seat-ok', '선택 완료', { cls: 'primary', disabled: s.seats.length < 2 }) + '</div></div>';
      return h;
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">결제할 내용을 확인하세요</p><div class="k-sum">' +
        '<p><span>영화</span><b>봄날의 기차</b></p><p><span>시간</span><b>오늘 14:30 · 3관</b></p><p><span>자리</span><b>' + s.seats.join(', ') + '</b></p>' +
        '<p><span>일반 2명</span><b>' + ui.won(PRICE * 2) + '</b></p></div><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>카드', { cls: 'big' }) + ui.btn('pay:point', '<span class="em">🎁</span>포인트·관람권', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">표가 나왔어요!</p>' +
      '<div class="k-ticket"><p class="k-text">봄날의 기차 · 오늘 14:30</p><div class="num">3관 ' + s.seats.join(' ') + '</div><p class="k-text">상영 10분 전부터 들어갈 수 있어요.</p></div>' +
      ui.btn('take', '🎟️ 표와 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'cinema',
    title: '영화관 키오스크',
    place: '별빛시네마',
    emoji: '🎬',
    summary: '영화관 기계에서 오후 2시 30분 영화 표 2장을 사요. 시간과 나란한 자리 2개를 골라요.',
    level: '보통',
    device: 'kiosk',
    theme: { brand: '#5b2a86', ink: '#ffffff', soft: '#f0e8f7' },
    tips: [
      '자리 배치도에서 ‘스크린’ 쪽이 영화 화면이 있는 앞쪽이에요. 너무 앞자리는 목이 아파요.',
      '함께 보는 사람 수만큼 자리를 골라야 ‘선택 완료’가 켜져요.',
      '경로·우대 요금이 있는 영화관이 많아요. 신분증을 챙기세요.',
    ],
    init: function () { return { screen: 'start', adult: 0, seats: [] }; },
    steps: [
      { say: '영화관 키오스크예요. ‘영화 표 사기’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'movie'; },
        wrong: function (a) { return a === 'print' ? '‘미리 산 표 뽑기’는 휴대폰으로 미리 예매했을 때 써요. 이번에는 ‘영화 표 사기’를 눌러요.' : null; },
        print: ['‘영화 표 사기 / 미리 산 표 뽑기 / 팝콘·음료 사기’.', '‘영화 표 사기’를 누른다.'] },
      { say: '볼 영화를 골라요. ‘봄날의 기차’를 눌러요.', target: 'movie:spring',
        apply: function (a, s) { s.screen = 'time'; },
        wrong: function (a) { return a.indexOf('movie:') === 0 ? '오늘은 ‘봄날의 기차’를 볼게요.' : null; },
        print: ['영화 목록: 제목, 관람 나이, 상영 시간(분).', '‘봄날의 기차’를 누른다.'] },
      { say: '상영 시간을 골라요. 오후 ‘14:30’을 눌러요. 14시 30분은 오후 2시 30분이에요.', target: 'time:1430',
        apply: function (a, s) { s.screen = 'people'; },
        wrong: function (a) { return a === 'time:1120' ? '11:20은 오전 11시 20분이에요. 오후 2시 30분, 곧 ‘14:30’을 눌러요.' : null; },
        print: ['상영 시간 칸. 흐린 칸은 매진. 시간은 24시간으로 써요(14:30 = 오후 2시 30분).', '‘14:30’을 누른다.'] },
      { say: '두 명이 볼 거예요. 일반 줄의 ‘+’를 두 번 눌러 2명으로 만들어요.', target: 'adult:+',
        apply: function (a, s) { s.adult++; }, done: function (s) { return s.adult >= 2; },
        print: ['일반·청소년·경로우대 줄, 줄마다 − 숫자 +.', '일반 줄 ‘+’를 두 번 눌러 2명으로 만든다.'] },
      { say: '2명이 됐어요. ‘자리 고르러 가기’를 눌러요.', target: 'people-ok',
        apply: function (a, s) { s.screen = 'seat'; }, print: ['일반 2명, 아래 ‘자리 고르러 가기’.', '‘자리 고르러 가기’를 누른다.'] },
      { say: '뒷줄 가운데가 보기 편해요. ‘E3’과 ‘E4’를 차례로 눌러요.',
        target: function (s) { return 'seat:' + WANT[s.seats.length]; },
        accept: function (a, s) { return a === 'seat:' + WANT[s.seats.length]; },
        apply: function (a, s) { s.seats.push(a.slice(5)); }, done: function (s) { return s.seats.length >= 2; },
        wrong: function (a) { return a.indexOf('seat:') === 0 ? '그 자리도 괜찮아요. 연습에서는 맨 뒷줄 ‘E3’, ‘E4’를 골라 볼게요.' : null; },
        print: ['위쪽이 스크린, 자리 A~E줄 1~5번. ✕는 팔린 자리.', '‘E3’, ‘E4’를 차례로 누른다. 고른 자리는 색이 바뀐다.'] },
      { say: '자리 2개를 골랐어요. ‘선택 완료’를 눌러요.', target: 'seat-ok',
        apply: function (a, s) { s.screen = 'pay'; }, print: ['고른 자리: E3, E4.', '‘선택 완료’를 누른다.'] },
      { say: '영화·시간·자리·금액을 확인하고 ‘카드’를 눌러요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['결제 내용과 ‘카드 / 포인트·관람권’.', '내용을 확인하고 ‘카드’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '표가 나왔어요. 표와 카드를 챙겨요.', target: 'take',
        print: ['영화표: 3관 E3 E4.', '표와 카드를 챙기고, 몇 관인지 확인한다.'] },
    ],
    render: render,
  });
})();
