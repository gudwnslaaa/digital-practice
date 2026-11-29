/* 기차표 예매 — 가상 철도 '한빛철도' 승차권 발매기 */
(function () {
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const STATIONS = [['daejeon', '대전'], ['daegu', '동대구'], ['busan', '부산'], ['gwangju', '광주송정']];
  const TRAINS = [
    { id: '0830', dep: '08:30', arr: '11:10', soldOut: true },
    { id: '1000', dep: '10:00', arr: '12:40', soldOut: false },
    { id: '1230', dep: '12:30', arr: '15:12', soldOut: false },
  ];
  const FARES = { daejeon: 23700, daegu: 43500, busan: 59800, gwangju: 46800 };
  const ARRIVE = { daejeon: [60, 65, 58], daegu: [100, 105, 98], busan: [160, 160, 162], gwangju: [110, 115, 112] };
  function fare(s) { return FARES[s.to] || FARES.busan; }
  function seniorFare(s) { return Math.round(fare(s) * 0.7 / 100) * 100; }
  function pay(s) { return fare(s) * s.adult + seniorFare(s) * s.senior; }
  function station(id) { const x = STATIONS.find(function (t) { return t[0] === id; }); return x ? x[1] : ''; }
  function trainOf(id) { return TRAINS.find(function (t) { return t.id === id; }) || TRAINS[1]; }
  function arr(s, t) {
    const i = TRAINS.indexOf(t), mins = (ARRIVE[s.to] || ARRIVE.busan)[i];
    const d = Number(t.dep.slice(0, 2)) * 60 + Number(t.dep.slice(3)) + mins;
    return String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0');
  }
  function dayWord(i) { return i === 0 ? '오늘' : i === 1 ? '내일' : i === 2 ? '모레' : dateLabel(i).day + '요일'; }
  function isWindow(seat) { return /[AD]$/.test(seat || ''); }
  function who(s) { return [s.adult ? '어른 ' + s.adult + '명' : '', s.senior ? '경로 ' + s.senior + '명' : ''].filter(Boolean).join(' · '); }
  const TAKEN = ['1A', '1B', '2C', '3A', '3D', '4B', '6C', '6D'];

  function dateLabel(off) {
    const d = new Date(); d.setDate(d.getDate() + off);
    return { md: (d.getMonth() + 1) + '월 ' + d.getDate() + '일', day: DAYS[d.getDay()] };
  }

  const toPick = DP.pick('to', { 'to:daejeon': 'daejeon', 'to:daegu': 'daegu', 'to:busan': 'busan', 'to:gwangju': 'gwangju' });
  const datePick = DP.pick('date', { 'date:0': 0, 'date:1': 1, 'date:2': 2, 'date:3': 3, 'date:4': 4, 'date:5': 5 });
  const trainPick = DP.pick('train', { 'train:1000': '1000', 'train:1230': '1230' });
  function peopleTarget(s) {
    if (s.senior < s.m.senior) return 'senior:+';
    if (s.adult > s.m.adult) return 'adult:-';
    if (s.adult < s.m.adult) return 'adult:+';
    if (s.senior > s.m.senior) return 'senior:-';
    return 'search';
  }
  function seatTarget(s) {
    const want = s.m.seat || (isWindow(s.seat) ? s.seat : '2A');
    return s.seat === want ? 'seat-ok' : 'seat:' + want;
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
      let h = top + '<div class="k-body"><div class="k-sum"><p><span>서울 → ' + station(s.to) + '</span><b></b></p></div><p class="k-title">언제 가세요?</p><div class="k-grid three">';
      for (let i = 0; i < 6; i++) {
        const d = dateLabel(i);
        h += ui.btn('date:' + i, d.md + '<small>' + dayWord(i) + '</small>');
      }
      return h + '</div></div>';
    }
    if (s.screen === 'people') {
      function row(key, label, sub, n) {
        return '<div class="k-line"><span><b>' + label + '</b><br><small>' + sub + '</small></span><span class="k-qty">' +
          ui.btn(key + ':-', '−', { label: label + ' 한 명 빼기' }) + '<b>' + n + '</b>' + ui.btn(key + ':+', '+', { label: label + ' 한 명 더하기' }) + '</span></div>';
      }
      return top + '<div class="k-body"><div class="k-sum"><p><span>서울 → ' + station(s.to) + '</span><b>' + dateLabel(s.date).md + '</b></p></div>' +
        '<p class="k-title">몇 분이 타세요?</p><div class="k-list">' +
        row('adult', '어른', '만 13세 ~ 64세', s.adult) +
        row('senior', '경로', '만 65세 이상 (할인)', s.senior) +
        row('child', '어린이', '만 6세 ~ 12세', 0) + '</div>' +
        '<div class="k-bottom">' + ui.btn('search', '열차 찾기', { cls: 'primary', disabled: s.adult + s.senior === 0 }) + '</div></div>';
    }
    if (s.screen === 'trains') {
      let h = top + '<div class="k-body"><div class="k-sum"><p><span>서울 → ' + station(s.to) + '</span><b>' + dateLabel(s.date).md + ' · ' + who(s) + '</b></p></div><p class="k-title">기차 시간을 고르세요</p><div class="k-list">';
      TRAINS.forEach(function (t) {
        h += ui.btn('train:' + t.id, '<b>' + t.dep + ' 출발 → ' + arr(s, t) + ' 도착</b><small>' + (t.soldOut ? '자리 없음 (매진)' : '일반실 자리 있음 · ' + ui.won(fare(s))) + '</small>', { disabled: t.soldOut });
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
        '<p><span>구간</span><b>서울 → ' + station(s.to) + '</b></p><p><span>날짜</span><b>' + dateLabel(s.date).md + '</b></p>' +
        '<p><span>시간</span><b>' + trainOf(s.train).dep + ' 출발</b></p><p><span>자리</span><b>5호차 ' + s.seat + (isWindow(s.seat) ? ' (창가)' : ' (통로 쪽)') + '</b></p>' +
        '<p><span>원래 요금</span><span>' + ui.won(fare(s) * (s.adult + s.senior)) + '</span></p>' + (s.senior ? '<p><span>경로 할인 (30%)</span><span>− ' + ui.won((fare(s) - seniorFare(s)) * s.senior) + '</span></p>' : '') +
        '<p><b>내실 돈</b><b>' + ui.won(pay(s)) + '</b></p></div>' +
        '<p class="k-note">경로 할인은 표를 살 때 나이를 확인할 수 있는 신분증을 갖고 타야 해요.</p>' +
        '<div class="k-bottom">' + ui.btn('back', '이전') + ui.btn('pay', '결제하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">승차권이 나왔어요!</p>' +
      '<div class="k-ticket"><p class="k-text">' + dateLabel(s.date).md + ' · 서울 ' + trainOf(s.train).dep + ' → ' + station(s.to) + ' ' + arr(s, trainOf(s.train)) + '</p><div class="num">5호차 ' + s.seat + '</div><p class="k-text">' + who(s) + ' · ' + ui.won(pay(s)) + '</p></div>' +
      ui.btn('take', '승차권과 카드 챙기기', { cls: 'primary big' }) + '</div>';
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
    timer: 120,
    missions: [
      { id: 'm1', title: '내일 부산 경로 1명', text: '내일 부산 가는 표를 경로 1명(어른은 0명)으로 사요. 10:00 기차, 창가 자리 5A.',
        to: 'busan', date: 1, adult: 0, senior: 1, train: '1000', seat: '5A' },
      { id: 'm2', title: '오늘 동대구 12:30', text: '오늘 동대구 가는 표를 경로 1명(어른은 0명)으로 사요. 12:30 기차, 창가 자리면 아무 곳이나 괜찮아요.',
        to: 'daegu', date: 0, adult: 0, senior: 1, train: '1230', side: 'window' },
    ],
    check: [
      { key: 'to', label: '가는 곳', show: function (v) { return station(v) || '안 고름'; } },
      { key: 'date', label: '날짜', show: function (v) { return v == null ? '안 고름' : dayWord(v) + '(' + dateLabel(v).md + ')'; } },
      { key: 'adult', label: '어른', show: function (v) { return v + '명'; } },
      { key: 'senior', label: '경로', show: function (v) { return v + '명'; } },
      { key: 'train', label: '기차 시간', show: function (v) { return v ? trainOf(v).dep + ' 출발' : '안 고름'; } },
      { key: 'seat', label: '자리', show: function (v) { return v || '안 고름'; } },
      { key: 'side', label: '자리 위치', get: function (s) { return isWindow(s.seat) ? 'window' : 'aisle'; }, show: function (v) { return v === 'window' ? '창가' : '통로 쪽'; } },
    ],
    init: function () { return { screen: 'start', to: null, date: null, adult: 1, senior: 0, train: null, seat: null }; },
    steps: [
      { say: '역에 있는 기차표 발매기예요. ‘승차권 사기’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'to'; }, print: ['‘승차권 사기’와 ‘표 바꾸기·돌려주기’.', '‘승차권 사기’를 누른다.'] },
      { say: '출발은 서울이에요. 가는 곳 ‘부산’을 눌러요.', ask: '출발은 서울이에요. 가는 곳을 과제대로 골라요.',
        target: toPick.target, choose: toPick.choose, set: toPick.set,
        apply: function (a, s) { s.screen = 'date'; },
        print: ['출발: 서울, 도착역 목록(대전·동대구·부산·광주송정).', '‘부산’을 누른다.'] },
      { say: '날짜를 골라요. ‘내일’이라고 적힌 칸을 눌러요.', ask: '날짜를 골라요. 칸 아래 작은 글씨(오늘·내일·모레)를 보세요.',
        target: datePick.target, choose: datePick.choose, set: datePick.set,
        apply: function (a, s) { s.screen = 'people'; },
        print: ['오늘부터 6일치 날짜 칸. 칸마다 ‘오늘·내일·요일’이 적혀 있어요.', '‘내일’ 칸을 누른다.'] },
      { say: function (s) {
          const t = peopleTarget(s);
          if (t === 'senior:+') return '타는 사람 수예요. 만 65세 이상은 ‘경로’예요. 경로 줄의 ‘+’를 눌러요.';
          if (t === 'adult:-') return '지금 어른 1명, 경로 1명이에요. 혼자 가니까 어른 줄의 ‘−’를 눌러 0명으로 만들어요.';
          if (t === 'search') return '경로 1명만 남았어요. ‘열차 찾기’를 눌러요.';
          return '타는 사람 수를 맞춰요.';
        },
        ask: '타는 사람 수를 과제대로 맞추고 ‘열차 찾기’를 눌러요. 처음에는 어른 1명으로 되어 있어요.',
        target: peopleTarget,
        choose: function (a) { return /^(adult|senior):[+-]$/.test(a) || a === 'search'; },
        apply: function (a, s) {
          if (a === 'search') { s.screen = 'trains'; return; }
          const k = a.split(':')[0];
          s[k] = Math.max(0, Math.min(6, s[k] + (a.slice(-1) === '+' ? 1 : -1)));
        },
        done: function (s) { return s.screen === 'trains'; },
        print: function (s) {
          const t = peopleTarget(s);
          if (t === 'senior:+') return ['어른·경로·어린이 줄, 줄마다 − 숫자 + 버튼. 처음엔 어른 1명.', '경로 줄의 ‘+’를 누른다.'];
          if (t === 'adult:-') return ['어른 1명 + 경로 1명이 된 상태.', '어른 줄의 ‘−’를 눌러 어른을 0명으로 만든다.'];
          return ['경로 1명, 아래쪽 ‘열차 찾기’.', '‘열차 찾기’를 누른다.'];
        } },
      { say: '8시 30분 기차는 ‘매진’, 곧 자리가 다 팔렸어요. ‘10:00 출발’ 기차를 눌러요.', ask: '기차 시간을 과제대로 골라요. ‘매진’은 자리가 다 팔린 기차예요.',
        target: trainPick.target, choose: trainPick.choose, set: trainPick.set,
        apply: function (a, s) { s.screen = 'seat'; }, print: ['기차 시간 목록. 흐린 줄은 ‘매진’(자리 없음).', '‘10:00 출발’을 누른다.'] },
      { say: function (s) { return seatTarget(s) === 'seat-ok' ? '고른 자리가 파랗게 바뀌었어요. ‘선택 완료’를 눌러요.' : '자리를 골라요. 창가 자리 ‘5A’를 눌러요.'; },
        ask: '과제대로 자리를 골라 ‘선택 완료’를 눌러요. A·D는 창가, B·C는 통로 쪽이에요.',
        target: seatTarget,
        choose: function (a, s) { return /^seat:/.test(a) || (a === 'seat-ok' && !!s.seat); },
        apply: function (a, s) { if (a === 'seat-ok') s.screen = 'confirm'; else s.seat = a.slice(5); },
        done: function (s) { return s.screen === 'confirm'; },
        print: function (s) {
          return seatTarget(s) === 'seat-ok' ? ['고른 자리가 색칠되고 ‘선택 완료(5A)’가 켜져요.', '‘선택 완료’를 누른다.']
            : ['좌석 배치도. A·D 창가, B·C 통로, ✕는 팔린 자리.', '‘5A’를 누른다.'];
        } },
      { say: '요금을 보세요. 경로 할인으로 30% 싸졌어요. 맞으면 ‘결제하기’를 눌러요.', ask: '표 내용과 요금을 확인하고 결제해요.', target: 'pay',
        wrong: function (a) { return a === 'back' ? '‘이전’을 누르면 자리 고르기로 돌아가요. 내용이 맞으면 ‘결제하기’를 눌러요.' : null; },
        apply: function (a, s) { s.screen = 'card'; }, print: ['구간·날짜·시간·자리, 원래 요금과 경로 할인, 내실 돈.', '할인된 금액을 함께 확인하고 ‘결제하기’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '승차권이 나왔어요. 표와 카드를 꼭 챙겨요.', target: 'take',
        print: ['승차권에 날짜·시간·호차·자리.', '승차권과 카드를 챙긴다. 호차와 자리 번호를 소리 내어 읽어 본다.'] },
    ],
    render: render,
  });
})();
