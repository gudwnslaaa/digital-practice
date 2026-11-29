/* 패스트푸드 키오스크 — 가상 가게 '번개버거' */
(function () {
  const BURGERS = [
    { id: 'bulgogi', name: '불고기버거', price: 4500, em: '🍔' },
    { id: 'chicken', name: '치킨버거', price: 4800, em: '🍗' },
    { id: 'shrimp', name: '새우버거', price: 4700, em: '🦐' },
    { id: 'cheese', name: '치즈버거', price: 4300, em: '🧀' },
  ];
  const SIDES = { fries: ['감자튀김', 0, '🍟'], cheese: ['치즈스틱', 500, '🧀'], salad: ['샐러드', 800, '🥗'] };
  const DRINKS = { cola: ['콜라', 0, '🥤'], cider: ['사이다', 0, '🫧'], coffee: ['커피', 300, '☕'] };
  const SET_ADD = 2000, ICE = 1500;
  function burger(id) { return BURGERS.find(function (b) { return b.id === id; }) || BURGERS[0]; }
  function one(s) {
    return burger(s.burger).price + (s.set ? SET_ADD + SIDES[s.side][1] + DRINKS[s.drink][1] + (s.dsize === 'L' ? 500 : 0) : 0);
  }
  function total(s) { return one(s) * s.qty + (s.dessert ? ICE : 0); }
  function setText(s) { return SIDES[s.side][0] + ' · ' + DRINKS[s.drink][0] + ' ' + (s.dsize === 'L' ? '큰 컵' : '보통 컵'); }

  const where = DP.pick('where', { 'where:in': 'in', 'where:out': 'out' });
  const setPick = DP.pick('set', { single: false, set: true });
  const dessert = DP.pick('dessert', { 'up:add': true, 'up:no': false });
  const receipt = DP.pick('receipt', { 'rc:yes': true, 'rc:no': false });

  // 세트 구성 화면에서 다음에 누를 곳 (오늘의 과제와 다른 것부터 차례로)
  function setTarget(s) {
    const m = s.m;
    if (m.side && s.side !== m.side) return s.change === 'side' ? 'side:' + m.side : 'change:side';
    if ((m.drink && s.drink !== m.drink) || (m.dsize && s.dsize !== m.dsize)) {
      if (s.change !== 'drink') return 'change:drink';
      return s.drink !== m.drink ? 'drink:' + m.drink : 'dsize:' + m.dsize;
    }
    return 'add';
  }
  const SET_SAY = {
    'change:side': '세트에는 감자튀김이 들어 있어요. 치즈스틱으로 바꿔 볼게요. 곁들임 줄의 ‘바꾸기’를 눌러요.',
    'side:cheese': '곁들임 목록이 펼쳐졌어요. ‘치즈스틱’을 눌러요. 500원이 더 붙어요.',
    'change:drink': '이번에는 음료를 바꿔요. 음료 줄의 ‘바꾸기’를 눌러요.',
    'drink:cider': '콜라 대신 ‘사이다’를 눌러요.',
    'dsize:L': '음료 크기도 고를 수 있어요. ‘큰 컵’을 눌러요.',
    add: '바꾼 내용이 맞는지 보고, 아래 ‘담기’를 눌러요.',
  };
  const SET_PRINT = {
    'change:side': ['세트 구성: 버거 / 곁들임 / 음료, 줄마다 ‘바꾸기’.', '곁들임 줄의 ‘바꾸기’를 누른다.'],
    'side:cheese': ['감자튀김·치즈스틱·샐러드 칸.', '‘치즈스틱’을 누른다.'],
    'change:drink': ['음료 줄: 콜라 보통 컵.', '음료 줄의 ‘바꾸기’를 누른다.'],
    'drink:cider': ['콜라·사이다·커피 칸.', '‘사이다’를 누른다.'],
    'dsize:L': ['음료 크기: 보통 컵 / 큰 컵(+500원).', '‘큰 컵’을 누른다.'],
    add: ['바뀐 세트 구성과 ‘담기’.', '‘담기’를 누른다.'],
  };

  function setScreen(s, ui) {
    const b = burger(s.burger);
    let h = '<p class="k-title">' + b.em + ' ' + b.name + ' 세트</p><p class="k-text">세트 안에 든 것을 바꿀 수 있어요.</p><div class="k-list">';
    h += '<div class="k-line"><span>' + b.em + ' ' + b.name + '</span><b>그대로</b></div>';
    h += '<div class="k-line"><span>' + SIDES[s.side][2] + ' 곁들임: <b>' + SIDES[s.side][0] + '</b></span>' + ui.btn('change:side', '바꾸기', { cls: s.change === 'side' ? 'on' : '' }) + '</div>';
    if (s.change === 'side') {
      h += '<div class="k-grid three">';
      Object.keys(SIDES).forEach(function (k) {
        h += ui.btn('side:' + k, SIDES[k][2] + ' ' + SIDES[k][0] + '<small>+' + ui.won(SIDES[k][1]) + '</small>', { cls: s.side === k ? 'on' : '' });
      });
      h += '</div>';
    }
    h += '<div class="k-line"><span>' + DRINKS[s.drink][2] + ' 음료: <b>' + DRINKS[s.drink][0] + ' ' + (s.dsize === 'L' ? '큰 컵' : '보통 컵') + '</b></span>' + ui.btn('change:drink', '바꾸기', { cls: s.change === 'drink' ? 'on' : '' }) + '</div>';
    if (s.change === 'drink') {
      h += '<div class="k-grid three">';
      Object.keys(DRINKS).forEach(function (k) {
        h += ui.btn('drink:' + k, DRINKS[k][2] + ' ' + DRINKS[k][0] + '<small>+' + ui.won(DRINKS[k][1]) + '</small>', { cls: s.drink === k ? 'on' : '' });
      });
      h += '</div><p class="k-text">음료 크기</p><div class="k-grid">' +
        ui.btn('dsize:M', '보통 컵<small>+0원</small>', { cls: s.dsize === 'M' ? 'on' : '' }) +
        ui.btn('dsize:L', '큰 컵<small>+500원</small>', { cls: s.dsize === 'L' ? 'on' : '' }) + '</div>';
    }
    h += '</div><div class="k-bottom">' + ui.btn('cancel-item', '취소') + ui.btn('add', '담기 ' + ui.won(one(s)), { cls: 'primary' }) + '</div>';
    return h;
  }

  function render(s, ui) {
    const top = ui.top('⚡ 번개버거', s.where ? (s.where === 'in' ? '매장에서 먹어요' : '포장해 가요') : '');
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center"><div class="k-icon">⚡🍔</div>' +
        '<p class="k-title">번개버거</p><p class="k-text">빠르고 맛있게!</p>' +
        ui.btn('start', '화면을 눌러 주문을 시작하세요', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'where') {
      return top + '<div class="k-body"><p class="k-title">어디에서 드시나요?</p><div class="k-grid">' +
        ui.btn('where:in', '<span class="em">🍽️</span>매장에서 먹어요', { cls: 'big' }) +
        ui.btn('where:out', '<span class="em">🛍️</span>포장해 가요', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'menu') {
      let h = top + '<div class="k-body"><div class="k-tabs">';
      [['burger', '버거'], ['side', '곁들임'], ['drink', '음료']].forEach(function (t) {
        h += ui.btn('tab:' + t[0], t[1], { cls: s.tab === t[0] ? 'on' : '', free: true });
      });
      h += '</div><div class="k-grid">';
      if (s.tab === 'burger') {
        BURGERS.forEach(function (b) { h += ui.btn('item:' + b.id, '<span class="em">' + b.em + '</span>' + b.name + '<small>' + ui.won(b.price) + '</small>'); });
      } else if (s.tab === 'side') {
        Object.keys(SIDES).forEach(function (k) { h += ui.btn('sideitem:' + k, '<span class="em">' + SIDES[k][2] + '</span>' + SIDES[k][0] + '<small>' + ui.won(2000 + SIDES[k][1]) + '</small>'); });
      } else {
        Object.keys(DRINKS).forEach(function (k) { h += ui.btn('drinkitem:' + k, '<span class="em">' + DRINKS[k][2] + '</span>' + DRINKS[k][0] + '<small>' + ui.won(1800 + DRINKS[k][1]) + '</small>'); });
      }
      return h + '</div></div>';
    }
    if (s.screen === 'setq') {
      const b = burger(s.burger);
      return top + '<div class="k-body"><p class="k-title">' + b.em + ' ' + b.name + '</p><p class="k-text">버거만 드릴까요, 세트로 드릴까요?</p><div class="k-grid one">' +
        ui.btn('single', '버거만 (단품)<small>' + ui.won(b.price) + '</small>', { cls: 'big' }) +
        ui.btn('set', '세트로 (버거 + 곁들임 + 음료)<small>' + ui.won(b.price + SET_ADD) + '</small>', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'set') return top + '<div class="k-body">' + setScreen(s, ui) + '</div>';
    if (s.screen === 'upsell') {
      return top + ui.popup('<span class="em">🍦</span><br>아이스크림도 함께 드실래요?', '오늘만 ' + ui.won(ICE) + '!',
        ['up:add', '추가하기'], ['up:no', '추가 안 함']);
    }
    if (s.screen === 'cart') {
      const b = burger(s.burger);
      return top + '<div class="k-body"><p class="k-title">주문 내용을 확인하세요</p><div class="k-list">' +
        '<div class="k-line"><span>' + b.em + ' ' + b.name + (s.set ? ' 세트' : ' (단품)') + (s.set ? '<br><small>' + setText(s) + '</small>' : '') + '</span>' +
        '<span class="k-line-end">' + ui.qty('qty', s.qty, b.name, true) + '<b>' + ui.won(one(s) * s.qty) + '</b></span></div>' +
        (s.dessert ? '<div class="k-line"><span>🍦 아이스크림 × 1</span><b>' + ui.won(ICE) + '</b></div>' : '') + '</div>' +
        '<p class="k-total">합계 ' + ui.won(total(s)) + '</p><div class="k-bottom">' +
        ui.btn('more', '더 담기') + ui.btn('order', '결제하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'point') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">번개 포인트를 적립할까요?</p>' +
        '<p class="k-text">휴대폰 번호를 넣으면 5% 적립돼요.</p><div class="k-grid one">' +
        ui.btn('point:yes', '적립하기', { cls: 'primary big' }) + ui.btn('point:no', '적립 안 함') + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">결제 방법을 고르세요</p><p class="k-total" style="text-align:center">' + ui.won(total(s)) + '</p><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>신용·체크카드', { cls: 'big' }) +
        ui.btn('pay:gift', '<span class="em">🎁</span>상품권', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'receipt') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">영수증을 출력할까요?</p><div class="k-grid">' +
        ui.btn('rc:yes', '<span class="em">🧾</span>출력', { cls: 'big' }) + ui.btn('rc:no', '출력 안 함', { cls: 'big' }) + '</div></div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">결제가 끝났어요!</p>' +
      '<div class="k-ticket"><p class="k-text">주문 번호</p><div class="num">A-23</div><p class="k-text">' + (s.where === 'in' ? '매장' : '포장') + ' · 화면에 번호가 뜨면 받아 가세요.</p></div>' +
      ui.btn('take', s.receipt ? '영수증과 카드 챙기기' : '카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'fastfood',
    title: '햄버거 키오스크',
    place: '번개버거',
    emoji: '🍔',
    summary: '햄버거 세트를 포장 주문해요. 곁들임과 음료를 바꾸고, 디저트 권유와 포인트 적립 물음도 지나가요.',
    level: '보통',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#b3261e', ink: '#ffffff', soft: '#fdeceb' },
    tips: [
      '‘세트’는 버거 + 곁들임(감자튀김 등) + 음료가 함께 나오는 묶음이에요. ‘단품’은 버거만이에요.',
      '세트 안의 곁들임·음료는 ‘바꾸기’로 다른 것으로 바꿀 수 있어요. 값이 더 붙기도 해요.',
      '‘아이스크림도 드실래요?’ 같은 권유는 거절해도 돼요. 작은 글씨 ‘추가 안 함’을 찾으세요.',
    ],
    missions: [
      { id: 'm1', title: '불고기버거 세트 포장', text: '불고기버거 세트 1개 포장. 곁들임은 치즈스틱, 음료는 사이다 큰 컵으로 바꿔요. 아이스크림은 거절, 영수증은 받아요.',
        where: 'out', burger: 'bulgogi', set: true, side: 'cheese', drink: 'cider', dsize: 'L', dessert: false, qty: 1, receipt: true },
      { id: 'm2', title: '치즈버거 단품', text: '매장에서 먹을 치즈버거 1개만(단품) 사요. 아이스크림은 거절하고, 영수증은 받지 않아요.',
        where: 'in', burger: 'cheese', set: false, dessert: false, qty: 1, receipt: false },
      { id: 'm3', title: '새우버거 세트 2개', text: '새우버거 세트 2개 포장. 곁들임·음료는 그대로(감자튀김·콜라 보통 컵). 아이스크림은 추가하고, 영수증은 받아요.',
        where: 'out', burger: 'shrimp', set: true, side: 'fries', drink: 'cola', dsize: 'M', dessert: true, qty: 2, receipt: true },
    ],
    check: [
      { key: 'where', label: '먹는 곳', show: function (v) { return v === 'in' ? '매장' : v === 'out' ? '포장' : '안 고름'; } },
      { key: 'burger', label: '버거', show: function (v) { return v ? burger(v).name : '안 고름'; } },
      { key: 'set', label: '세트/단품', show: function (v) { return v ? '세트' : '단품'; } },
      { key: 'side', label: '곁들임', get: function (s) { return s.set ? s.side : null; }, show: function (v) { return v ? SIDES[v][0] : '없음(단품)'; } },
      { key: 'drink', label: '음료', get: function (s) { return s.set ? s.drink : null; }, show: function (v) { return v ? DRINKS[v][0] : '없음(단품)'; } },
      { key: 'dsize', label: '음료 크기', get: function (s) { return s.set ? s.dsize : null; }, show: function (v) { return v ? (v === 'L' ? '큰 컵' : '보통 컵') : '없음(단품)'; } },
      { key: 'qty', label: '개수', show: function (v) { return v + '개'; } },
      { key: 'dessert', label: '아이스크림', show: function (v) { return v ? '추가함' : '추가 안 함'; } },
      { key: 'receipt', label: '영수증', show: function (v) { return v ? '출력' : '출력 안 함'; } },
    ],
    init: function () { return { screen: 'start', where: null, tab: 'burger', burger: null, set: false, side: 'fries', drink: 'cola', dsize: 'M', change: null, dessert: false, qty: 1, receipt: null }; },
    onFree: function (a, s) { if (a.indexOf('tab:') === 0) s.tab = a.slice(4); },
    steps: [
      { say: '햄버거 가게 키오스크예요. 화면 가운데 버튼을 눌러 주문을 시작해요.', target: 'start',
        apply: function (a, s) { s.screen = 'where'; }, print: ['가게 이름과 ‘화면을 눌러 주문을 시작하세요’.', '가운데 큰 버튼을 누른다.'] },
      { say: '오늘은 집에 가져가서 먹을 거예요. ‘포장해 가요’를 눌러요.', ask: '어디에서 먹을지 오늘의 과제를 보고 골라요.',
        target: where.target, choose: where.choose, set: where.set,
        apply: function (a, s) { s.screen = 'menu'; },
        print: ['‘매장에서 먹어요’와 ‘포장해 가요’.', '‘포장해 가요’를 누른다.'] },
      { say: '버거 메뉴가 나왔어요. ‘불고기버거’를 눌러요.', ask: '과제에 나온 버거를 찾아 눌러요.',
        target: function (s) { return s.tab === 'burger' ? 'item:' + s.m.burger : 'tab:burger'; },
        accept: function (a, s) { return a === 'item:' + s.m.burger || a === 'tab:burger'; },
        choose: function (a, s) { return s.tab === 'burger' && /^item:/.test(a); },
        apply: function (a, s) { if (a === 'tab:burger') s.tab = 'burger'; else { s.burger = a.slice(5); s.screen = 'setq'; } },
        done: function (s) { return s.screen === 'setq'; },
        print: ['위쪽에 ‘버거·곁들임·음료’ 묶음, 아래에 버거 사진 칸.', '‘불고기버거’를 누른다.'] },
      { say: '버거만 살지, 세트로 살지 물어봐요. ‘세트로’를 눌러요.', ask: '단품(버거만)인지 세트인지 오늘의 과제를 보고 골라요.',
        target: setPick.target, choose: setPick.choose, set: setPick.set,
        apply: function (a, s) { s.screen = a === 'set' ? 'set' : 'upsell'; },
        print: ['‘버거만(단품)’과 ‘세트로’ 두 버튼.', '‘세트로’를 누른다. 세트는 곁들임과 음료가 함께 나온다.'] },
      { skip: function (s) { return !s.set; },
        say: function (s) { return SET_SAY[setTarget(s)] || '세트 구성을 바꾸고 ‘담기’를 눌러요.'; },
        ask: '세트 안의 곁들임·음료를 과제대로 맞추고 ‘담기’를 눌러요. 그대로면 바로 ‘담기’.',
        target: setTarget,
        choose: function (a) { return /^(change|side|drink|dsize):/.test(a) || a === 'add'; },
        apply: function (a, s) {
          const k = a.split(':')[0], v = a.split(':')[1];
          if (k === 'change') s.change = s.change === v ? null : v;
          else if (k === 'side') { s.side = v; s.change = null; }
          else if (k === 'drink') s.drink = v;
          else if (k === 'dsize') { s.dsize = v; s.change = null; }
          else if (a === 'add') { s.change = null; s.screen = 'upsell'; }
        },
        done: function (s) { return s.screen === 'upsell'; },
        print: function (s) { return SET_PRINT[setTarget(s)] || SET_PRINT.add; } },
      { say: '‘아이스크림도 드실래요?’ 하고 물어요. 필요 없으니 아래 작은 글씨 ‘추가 안 함’을 눌러요.',
        ask: '디저트를 권하는 창이에요. 오늘의 과제를 보고 골라요. 작은 글씨 버튼도 잘 보세요.',
        target: dessert.target, choose: dessert.choose, set: dessert.set,
        apply: function (a, s) { s.screen = 'cart'; },
        print: ['아이스크림 권유 창. 큰 ‘추가하기’, 그 아래 작은 글씨 ‘추가 안 함’.', '필요 없으면 작은 글씨 ‘추가 안 함’을 누른다.'] },
      DP.countStep({ key: 'qty', next: 'order', base: 1,
        say: '주문 내용을 확인해요. 1개가 맞으면 ‘결제하기’를 눌러요. 개수 버튼은 작으니 잘 보고 눌러요.',
        ask: '주문 내용과 개수가 오늘의 과제와 같은지 보고 ‘결제하기’를 눌러요. 개수 버튼은 작아요.',
        onNext: function (s) { s.screen = 'point'; },
        print: ['담은 메뉴와 합계. 개수 옆 작은 ‘− 1 +’.', '내용을 확인하고 ‘결제하기’를 누른다.'] }),
      { say: '포인트를 적립할지 물어요. 오늘은 ‘적립 안 함’을 눌러요.', ask: '포인트 적립을 물어요. 연습에서는 적립하지 않아요.', target: 'point:no',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'point:yes' ? '연습에서는 전화번호를 넣지 않아요. ‘적립 안 함’을 눌러 주세요.' : null; },
        print: ['‘번개 포인트를 적립할까요?’ 적립하기 / 적립 안 함.', '‘적립 안 함’을 누른다.'] },
      { say: '카드로 낼게요. ‘신용·체크카드’를 눌러요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['결제 방법: 카드 / 상품권.', '‘신용·체크카드’를 누른다.'] },
      { say: '카드를 꽂을 차례예요. 연습에서는 ‘카드 꽂기’를 눌러요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '영수증을 받을게요. ‘출력’을 눌러요.', ask: '영수증을 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'done'; },
        print: ['‘영수증을 출력할까요?’ 출력 / 출력 안 함.', '‘출력’을 누른다.'] },
      { say: '주문 번호 A-23이 나왔어요. 영수증과 카드를 챙겨요.', ask: '주문 번호가 나왔어요. 챙길 것을 챙겨요.', target: 'take',
        print: ['주문 번호가 크게 보여요.', '영수증과 카드를 챙기고, 번호가 화면에 뜨면 받으러 간다.'] },
    ],
    render: render,
  });
})();
