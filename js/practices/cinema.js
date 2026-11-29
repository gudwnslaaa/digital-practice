/* 영화관 키오스크 — 가상 영화관 '별빛시네마' (영화 제목도 모두 가상) */
(function () {
  const MOVIES = [
    { id: 'spring', title: '봄날의 기차', age: '전체 관람가', min: 118, em: '🚂', hall: 3 },
    { id: 'sea', title: '바다의 노래', age: '12세 이상', min: 105, em: '🌊', hall: 5 },
    { id: 'space', title: '우주 탐험대', age: '전체 관람가', min: 96, em: '🚀', hall: 2 },
  ];
  const TIMES = [['1120', '11:20', '여유'], ['1430', '14:30', '여유'], ['1710', '17:10', '매진']];
  const PRICE = { adult: 12000, senior: 7000 };
  const POPCORN = 9000;
  const TAKEN = ['A1', 'A2', 'B3', 'C2', 'C3', 'D5', 'E1'];
  const EASY = ['D2', 'D3', 'D4', 'B4', 'B5']; // 오늘의 과제에 자리가 정해지지 않았을 때 힌트로 보여 줄 자리
  function movie(id) { return MOVIES.find(function (m) { return m.id === id; }) || MOVIES[0]; }
  function timeLabel(id) { const t = TIMES.find(function (x) { return x[0] === id; }); return t ? t[1] : ''; }
  function people(s) { return s.adult + s.senior; }
  function total(s) { return s.adult * PRICE.adult + s.senior * PRICE.senior + (s.popcorn ? POPCORN : 0); }

  const moviePick = DP.pick('movie', { 'movie:spring': 'spring', 'movie:sea': 'sea', 'movie:space': 'space' });
  const timePick = DP.pick('time', { 'time:1120': '1120', 'time:1430': '1430' });
  const popcorn = DP.pick('popcorn', { 'up:add': true, 'up:no': false });

  function peopleTarget(s) {
    if (s.adult < s.m.adult) return 'adult:+';
    if (s.adult > s.m.adult) return 'adult:-';
    if (s.senior < s.m.senior) return 'senior:+';
    if (s.senior > s.m.senior) return 'senior:-';
    return 'people-ok';
  }
  function wantSeats(s) {
    if (s.m.seats) return s.m.seats;
    return EASY.slice(0, people(s));
  }
  function seatTarget(s) {
    const want = s.m.seats ? wantSeats(s) : null;
    if (want) {
      const extra = s.seats.find(function (x) { return want.indexOf(x) < 0; });
      if (extra) return 'seat:' + extra;
      if (s.seats.length < want.length) return 'seat:' + want.find(function (x) { return s.seats.indexOf(x) < 0; });
      return 'seat-ok';
    }
    if (s.seats.length > people(s)) return 'seat:' + s.seats[s.seats.length - 1];
    if (s.seats.length < people(s)) return 'seat:' + wantSeats(s).find(function (x) { return s.seats.indexOf(x) < 0; });
    return 'seat-ok';
  }

  function render(s, ui) {
    const top = ui.top('🌟 별빛시네마', '');
    const mv = movie(s.movie);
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
      let h = top + '<div class="k-body"><p class="k-title">' + mv.em + ' ' + mv.title + '</p><p class="k-text">오늘 상영 시간을 고르세요</p><div class="k-grid three">';
      TIMES.forEach(function (t) {
        h += ui.btn('time:' + t[0], t[1] + '<small>' + (t[2] === '매진' ? '자리 없음' : mv.hall + '관 · 자리 있음') + '</small>', { disabled: t[2] === '매진' });
      });
      return h + '</div></div>';
    }
    if (s.screen === 'people') {
      function row(key, label, sub, n) {
        return '<div class="k-line"><span><b>' + label + '</b><br><small>' + sub + '</small></span><span class="k-qty">' +
          ui.btn(key + ':-', '−', { label: label + ' 한 명 빼기' }) + '<b>' + n + '</b>' + ui.btn(key + ':+', '+', { label: label + ' 한 명 더하기' }) + '</span></div>';
      }
      return top + '<div class="k-body"><p class="k-title">몇 분이 보세요?</p><div class="k-list">' +
        row('adult', '일반', ui.won(PRICE.adult), s.adult) + row('teen', '청소년', ui.won(9000), 0) + row('senior', '경로·우대', ui.won(PRICE.senior) + ' · 만 65세 이상', s.senior) + '</div>' +
        '<div class="k-bottom">' + ui.btn('people-ok', '자리 고르러 가기', { cls: 'primary', disabled: people(s) === 0 }) + '</div></div>';
    }
    if (s.screen === 'seat') {
      const n = people(s);
      let h = top + '<div class="k-body"><p class="k-title">자리 ' + n + '개를 고르세요</p>' +
        '<div style="background:#3b3f47;color:#fff;text-align:center;border-radius:6px;padding:4px;font-weight:800">스크린 (화면)</div>' +
        '<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;max-width:360px;margin:6px auto 0;width:100%">';
      ['A', 'B', 'C', 'D', 'E'].forEach(function (r) {
        for (let c = 1; c <= 5; c++) {
          const id = r + c, taken = TAKEN.indexOf(id) >= 0, mine = s.seats.indexOf(id) >= 0;
          h += ui.btn('seat:' + id, taken ? '✕' : id, { cls: mine ? 'primary' : '', disabled: taken, label: taken ? id + ' 이미 팔린 자리' : id + ' 자리' });
        }
      });
      h += '</div><p class="k-text">✕는 이미 팔린 자리 · 고른 자리를 한 번 더 누르면 취소돼요<br>고른 자리: <b>' + (s.seats.join(', ') || '없음') + '</b></p>' +
        '<div class="k-bottom">' + ui.btn('seat-ok', '선택 완료', { cls: 'primary', disabled: s.seats.length !== n }) + '</div></div>';
      return h;
    }
    if (s.screen === 'upsell') {
      return top + ui.popup('<span class="em">🍿</span><br>팝콘 세트도 함께 하시겠어요?', '팝콘 1개 + 음료 2잔 ' + ui.won(POPCORN),
        ['up:add', '팝콘 세트 추가하기'], ['up:no', '추가 안 함']);
    }
    if (s.screen === 'point') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">별빛 포인트를 적립하시겠어요?</p>' +
        '<p class="k-text">휴대폰 번호를 넣으면 포인트가 쌓여요.</p><div class="k-grid one">' +
        ui.btn('point:yes', '적립하기', { cls: 'primary big' }) + ui.btn('point:no', '적립 안 함') + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">결제할 내용을 확인하세요</p><div class="k-sum">' +
        '<p><span>영화</span><b>' + mv.title + '</b></p><p><span>시간</span><b>오늘 ' + timeLabel(s.time) + ' · ' + mv.hall + '관</b></p><p><span>자리</span><b>' + s.seats.join(', ') + '</b></p>' +
        (s.adult ? '<p><span>일반 ' + s.adult + '명</span><b>' + ui.won(PRICE.adult * s.adult) + '</b></p>' : '') +
        (s.senior ? '<p><span>경로 ' + s.senior + '명</span><b>' + ui.won(PRICE.senior * s.senior) + '</b></p>' : '') +
        (s.popcorn ? '<p><span>팝콘 세트</span><b>' + ui.won(POPCORN) + '</b></p>' : '') +
        '<p><b>합계</b><b>' + ui.won(total(s)) + '</b></p></div><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>카드', { cls: 'big' }) + ui.btn('pay:point', '<span class="em">🎁</span>포인트·관람권', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">표가 나왔어요!</p>' +
      '<div class="k-ticket"><p class="k-text">' + mv.title + ' · 오늘 ' + timeLabel(s.time) + '</p><div class="num">' + mv.hall + '관 ' + s.seats.join(' ') + '</div><p class="k-text">상영 10분 전부터 들어갈 수 있어요.' + (s.popcorn ? '<br>팝콘은 매점에서 표를 보여 주고 받아요.' : '') + '</p></div>' +
      ui.btn('take', '표와 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'cinema',
    title: '영화관 키오스크',
    place: '별빛시네마',
    emoji: '🎬',
    summary: '영화관 기계에서 오후 2시 30분 영화 표 2장을 사요. 시간과 나란한 자리 2개를 골라요.',
    level: '보통',
    device: 'kiosk',
    timer: 120,
    theme: { brand: '#5b2a86', ink: '#ffffff', soft: '#f0e8f7' },
    tips: [
      '자리 배치도에서 ‘스크린’ 쪽이 영화 화면이 있는 앞쪽이에요. 너무 앞자리는 목이 아파요.',
      '함께 보는 사람 수만큼 자리를 골라야 ‘선택 완료’가 켜져요. 잘못 고른 자리는 한 번 더 누르면 취소돼요.',
      '경로·우대 요금이 있는 영화관이 많아요. 신분증을 챙기세요.',
    ],
    missions: [
      { id: 'm1', title: '봄날의 기차 2명', text: '‘봄날의 기차’ 오후 2시 30분(14:30), 일반 2명. 자리는 맨 뒷줄 E3·E4. 팝콘 세트는 거절해요.',
        movie: 'spring', time: '1430', adult: 2, senior: 0, seats: ['E3', 'E4'], popcorn: false },
      { id: 'm2', title: '우주 탐험대 경로 할인', text: '‘우주 탐험대’ 오전 11시 20분(11:20), 일반 1명과 경로 1명. 자리는 비어 있는 곳 아무 데나 2개. 팝콘 세트는 추가해요.',
        movie: 'space', time: '1120', adult: 1, senior: 1, popcorn: true },
      { id: 'm3', title: '바다의 노래 3명', text: '‘바다의 노래’ 오후 2시 30분(14:30), 일반 3명. 자리는 아무 데나 3개. 팝콘 세트는 거절해요.',
        movie: 'sea', time: '1430', adult: 3, senior: 0, popcorn: false },
    ],
    check: [
      { key: 'movie', label: '영화', show: function (v) { return v ? movie(v).title : '안 고름'; } },
      { key: 'time', label: '상영 시간', show: function (v) { return timeLabel(v) || '안 고름'; } },
      { key: 'adult', label: '일반', show: function (v) { return v + '명'; } },
      { key: 'senior', label: '경로', show: function (v) { return v + '명'; } },
      { key: 'seats', label: '자리', get: function (s) { return s.seats.slice().sort(); }, show: function (v) { return v.join(', ') || '없음'; } },
      { key: 'popcorn', label: '팝콘 세트', show: function (v) { return v ? '추가함' : '추가 안 함'; } },
    ],
    init: function () { return { screen: 'start', movie: null, time: null, adult: 0, senior: 0, seats: [], popcorn: false }; },
    steps: [
      { say: '영화관 키오스크예요. ‘영화 표 사기’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'movie'; },
        wrong: function (a) { return a === 'print' ? '‘미리 산 표 뽑기’는 휴대폰으로 미리 예매했을 때 써요. 이번에는 ‘영화 표 사기’를 눌러요.' : null; },
        print: ['‘영화 표 사기 / 미리 산 표 뽑기 / 팝콘·음료 사기’.', '‘영화 표 사기’를 누른다.'] },
      { say: '볼 영화를 골라요. ‘봄날의 기차’를 눌러요.', ask: '과제에 나온 영화를 골라요.',
        target: moviePick.target, choose: moviePick.choose, set: moviePick.set,
        apply: function (a, s) { s.screen = 'time'; },
        print: ['영화 목록: 제목, 관람 나이, 상영 시간(분).', '‘봄날의 기차’를 누른다.'] },
      { say: '상영 시간을 골라요. 오후 ‘14:30’을 눌러요. 14시 30분은 오후 2시 30분이에요.', ask: '상영 시간을 골라요. 시간은 24시간으로 써 있어요(14:30 = 오후 2시 30분).',
        target: timePick.target, choose: timePick.choose, set: timePick.set,
        apply: function (a, s) { s.screen = 'people'; },
        print: ['상영 시간 칸. 흐린 칸은 매진. 시간은 24시간으로 써요(14:30 = 오후 2시 30분).', '‘14:30’을 누른다.'] },
      { say: function (s) {
          const t = peopleTarget(s);
          return t === 'people-ok' ? '2명이 됐어요. ‘자리 고르러 가기’를 눌러요.' : '두 명이 볼 거예요. 일반 줄의 ‘+’를 눌러 2명으로 만들어요.';
        },
        ask: '보는 사람 수를 과제대로 맞추고 ‘자리 고르러 가기’를 눌러요.',
        target: peopleTarget,
        choose: function (a) { return /^(adult|senior):[+-]$/.test(a) || a === 'people-ok'; },
        apply: function (a, s) {
          const k = a.split(':')[0];
          if (a === 'people-ok') { s.screen = 'seat'; return; }
          s[k] = Math.max(0, Math.min(6, s[k] + (a.slice(-1) === '+' ? 1 : -1)));
        },
        done: function (s) { return s.screen === 'seat'; },
        print: function (s) {
          return peopleTarget(s) === 'people-ok' ? ['일반 2명, 아래 ‘자리 고르러 가기’.', '‘자리 고르러 가기’를 누른다.']
            : ['일반·청소년·경로우대 줄, 줄마다 − 숫자 +.', '일반 줄 ‘+’를 두 번 눌러 2명으로 만든다.'];
        } },
      { say: function (s) {
          const t = seatTarget(s);
          if (t === 'seat-ok') return '자리 ' + s.seats.length + '개를 골랐어요. ‘선택 완료’를 눌러요.';
          if (s.seats.indexOf(t.slice(5)) >= 0) return '그 자리를 한 번 더 누르면 취소돼요.';
          return '뒷줄 가운데가 보기 편해요. ‘E3’과 ‘E4’를 차례로 눌러요.';
        },
        ask: function (s) { return '자리 ' + people(s) + '개를 골라 ‘선택 완료’를 눌러요. 고른 자리를 한 번 더 누르면 취소돼요.'; },
        target: seatTarget,
        choose: function (a, s) { return /^seat:/.test(a) || (a === 'seat-ok' && s.seats.length === people(s)); },
        apply: function (a, s) {
          if (a === 'seat-ok') { s.screen = 'upsell'; return; }
          const id = a.slice(5), i = s.seats.indexOf(id);
          if (i >= 0) s.seats.splice(i, 1); else if (s.seats.length < people(s)) s.seats.push(id);
        },
        done: function (s) { return s.screen === 'upsell'; },
        print: function (s) {
          return seatTarget(s) === 'seat-ok' ? ['고른 자리: E3, E4.', '‘선택 완료’를 누른다.']
            : ['위쪽이 스크린, 자리 A~E줄 1~5번. ✕는 팔린 자리.', '‘E3’, ‘E4’를 차례로 누른다. 고른 자리는 색이 바뀐다.'];
        } },
      { say: '팝콘 세트를 권하는 창이에요. 오늘은 필요 없어요. 아래 작은 글씨 ‘추가 안 함’을 눌러요.',
        ask: '팝콘을 권하는 창이에요. 오늘의 과제를 보고 골라요. 작은 글씨 버튼도 잘 보세요.',
        target: popcorn.target, choose: popcorn.choose, set: popcorn.set,
        apply: function (a, s) { s.screen = 'point'; },
        print: ['팝콘 세트 권유 창. 큰 ‘추가하기’ 아래 작은 글씨 ‘추가 안 함’.', '필요 없으면 ‘추가 안 함’을 누른다.'] },
      { say: '포인트를 적립할지 물어요. ‘적립 안 함’을 눌러요.', ask: '포인트 적립을 물어요. 연습에서는 적립하지 않아요.', target: 'point:no',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'point:yes' ? '연습에서는 전화번호를 넣지 않아요. ‘적립 안 함’을 눌러 주세요.' : null; },
        print: ['‘별빛 포인트를 적립하시겠어요?’', '‘적립 안 함’을 누른다.'] },
      { say: '영화·시간·자리·금액을 확인하고 ‘카드’를 눌러요.', ask: '내용을 확인하고 카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['결제 내용과 ‘카드 / 포인트·관람권’.', '내용을 확인하고 ‘카드’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '표가 나왔어요. 표와 카드를 챙겨요.', target: 'take',
        print: ['영화표: 3관 E3 E4.', '표와 카드를 챙기고, 몇 관인지 확인한다.'] },
    ],
    render: render,
  });
})();
