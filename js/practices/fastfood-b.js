/* 햄버거 키오스크 다른 모양 기계 — 가상 가게 '하늘버거'
 * 처음 기계(번개버거)와 같은 과제, 다른 배치: 왼쪽 세로 메뉴, 세트 구성은 '바꾸기' 없이 한 화면에서 바로 고르기,
 * '주문 목록', 결제 버튼은 오른쪽 위, 매장/포장은 결제 바로 앞.
 */
(function () {
  const A = DP.byId.fastfood;
  const BURGERS = [
    { id: 'bulgogi', name: '불고기버거', price: 4500, em: '🍔' },
    { id: 'chicken', name: '치킨버거', price: 4800, em: '🍗' },
    { id: 'shrimp', name: '새우버거', price: 4700, em: '🦐' },
    { id: 'cheese', name: '치즈버거', price: 4300, em: '🧀' },
  ];
  const SIDES = { fries: ['감자튀김', 0], cheese: ['치즈스틱', 500], salad: ['샐러드', 800] };
  const DRINKS = { cola: ['콜라', 0], cider: ['사이다', 0], coffee: ['커피', 300] };
  const SET_ADD = 2000, ICE = 1500;
  function burger(id) { return BURGERS.find(function (b) { return b.id === id; }) || BURGERS[0]; }
  function one(s) { return burger(s.burger).price + (s.set ? SET_ADD + SIDES[s.side][1] + DRINKS[s.drink][1] + (s.dsize === 'L' ? 500 : 0) : 0); }
  function total(s) { return one(s) * s.qty + (s.dessert ? ICE : 0); }
  function count(s) { return s.inList ? s.qty + (s.dessert ? 1 : 0) : 0; }

  const where = DP.pick('where', { 'where:in': 'in', 'where:out': 'out' });
  const setPick = DP.pick('set', { single: false, set: true });
  const dessert = DP.pick('dessert', { 'up:add': true, 'up:no': false });
  const receipt = DP.pick('receipt', { 'rc:yes': true, 'rc:no': false });

  function setTarget(s) {
    const m = s.m;
    if (m.side && s.side !== m.side) return 'side:' + m.side;
    if (m.drink && s.drink !== m.drink) return 'drink:' + m.drink;
    if (m.dsize && s.dsize !== m.dsize) return 'dsize:' + m.dsize;
    return 'add';
  }
  const SET_SAY = {
    'side:cheese': '이 기계는 ‘바꾸기’ 없이 바로 골라요. 곁들임 줄에서 ‘치즈스틱’을 눌러요.',
    'drink:cider': '음료 줄에서 ‘사이다’를 눌러요.',
    'dsize:L': '음료 크기 줄에서 ‘라지’를 눌러요. 큰 컵과 같은 뜻이에요.',
    add: '세트 구성이 맞는지 보고 ‘주문 목록에 넣기’를 눌러요.',
  };
  const SET_PRINT = {
    'side:cheese': ['세트 구성이 한 화면에: 곁들임 / 음료 / 음료 크기 줄.', '곁들임 줄 ‘치즈스틱’을 누른다.'],
    'drink:cider': ['음료 줄: 콜라·사이다·커피.', '‘사이다’를 누른다.'],
    'dsize:L': ['음료 크기 줄: 레귤러 / 라지.', '‘라지(큰 컵)’를 누른다.'],
    add: ['아래 ‘주문 목록에 넣기’.', '‘주문 목록에 넣기’를 누른다.'],
  };

  function top(s, ui) {
    const t = ui.top('☁️ 하늘버거', '');
    if (s.screen !== 'menu') return t;
    return t.replace(/<\/div>$/, ui.btn('pay-top', '결제하기 (' + count(s) + ')', { cls: 'k-top-act', disabled: !s.inList }) + '</div>');
  }
  function radios(key, map, cur, ui, fmt) {
    return '<div class="k-seg">' + Object.keys(map).map(function (k) {
      return ui.btn(key + ':' + k, fmt(k), { cls: cur === k ? 'on' : '' });
    }).join('') + '</div>';
  }

  function render(s, ui) {
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center;background:var(--brand-soft)"><div class="k-icon">☁️🍔</div>' +
        '<p class="k-title">하늘버거</p>' + ui.btn('start', '주문 시작', { cls: 'primary big' }) + '</div>';
    }
    const t = top(s, ui);
    if (s.screen === 'menu') {
      let h = t + '<div class="k-body k-split"><div class="k-vtabs">';
      [['burger', '버거'], ['side', '사이드'], ['drink', '음료']].forEach(function (x) { h += ui.btn('tab:' + x[0], x[1], { cls: s.tab === x[0] ? 'on' : '', free: true }); });
      h += '</div><div class="k-split-main"><div class="k-grid one">';
      if (s.tab === 'burger') BURGERS.forEach(function (b) { h += ui.btn('item:' + b.id, '<span class="k-row-item"><span class="em">' + b.em + '</span><span>' + b.name + '<small>' + ui.won(b.price) + '</small></span></span>'); });
      else if (s.tab === 'side') Object.keys(SIDES).forEach(function (k) { h += ui.btn('sideitem:' + k, SIDES[k][0] + '<small>' + ui.won(2000 + SIDES[k][1]) + '</small>'); });
      else Object.keys(DRINKS).forEach(function (k) { h += ui.btn('drinkitem:' + k, DRINKS[k][0] + '<small>' + ui.won(1800 + DRINKS[k][1]) + '</small>'); });
      h += '</div>' + (s.inList ? '<p class="k-note">주문 목록에 ' + count(s) + '개. 오른쪽 위 ‘결제하기’를 누르세요.</p>' : '') + '</div></div>';
      return h;
    }
    if (s.screen === 'setq') {
      const b = burger(s.burger);
      return t + '<div class="k-body"><p class="k-title">' + b.em + ' ' + b.name + '</p><div class="k-grid one">' +
        ui.btn('set', '세트로 바꾸기<small>+' + ui.won(SET_ADD) + ' · 사이드와 음료 포함</small>', { cls: 'primary big' }) +
        ui.btn('single', '단품 그대로<small>' + ui.won(b.price) + '</small>', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'set') {
      const b = burger(s.burger);
      return t + '<div class="k-body"><p class="k-title">' + b.name + ' 세트 구성</p>' +
        '<p class="k-text">곁들임</p>' + radios('side', SIDES, s.side, ui, function (k) { return SIDES[k][0] + (SIDES[k][1] ? '<small>+' + ui.won(SIDES[k][1]) + '</small>' : ''); }) +
        '<p class="k-text">음료</p>' + radios('drink', DRINKS, s.drink, ui, function (k) { return DRINKS[k][0] + (DRINKS[k][1] ? '<small>+' + ui.won(DRINKS[k][1]) + '</small>' : ''); }) +
        '<p class="k-text">음료 크기</p>' + radios('dsize', { M: 1, L: 1 }, s.dsize, ui, function (k) { return k === 'M' ? '레귤러' : '라지<small>+500원</small>'; }) +
        '<div class="k-bottom">' + ui.btn('add', '주문 목록에 넣기 ' + ui.won(one(s)), { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'upsell') {
      return t + '<div class="k-body k-pop"><div class="k-pop-card"><p class="k-title"><span class="em">🍨</span><br>디저트 추가하시겠어요?</p><p class="k-text">소프트 아이스크림 ' + ui.won(ICE) + '</p>' +
        ui.btn('up:add', '디저트 추가', { cls: 'primary big' }) + ui.btn('up:no', '다음에 할게요', { cls: 'link', tiny: true }) + '</div></div>';
    }
    if (s.screen === 'list') {
      const b = burger(s.burger);
      return t + '<div class="k-body"><p class="k-title">주문 목록</p><div class="k-list">' +
        '<div class="k-line"><span>' + b.em + ' ' + b.name + (s.set ? ' 세트<br><small>' + SIDES[s.side][0] + ' · ' + DRINKS[s.drink][0] + ' ' + (s.dsize === 'L' ? '라지' : '레귤러') + '</small>' : ' 단품') + '</span>' +
        '<span class="k-line-end">' + ui.qty('qty', s.qty, b.name, true) + '<b>' + ui.won(one(s) * s.qty) + '</b></span></div>' +
        (s.dessert ? '<div class="k-line"><span>🍨 아이스크림 × 1</span><b>' + ui.won(ICE) + '</b></div>' : '') + '</div>' +
        '<p class="k-total">총 ' + ui.won(total(s)) + '</p><div class="k-bottom">' + ui.btn('list-ok', '다음', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'where') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">어디서 드시나요?</p><div class="k-grid">' +
        ui.btn('where:out', '포장<small>테이크아웃</small>', { cls: 'big' }) + ui.btn('where:in', '매장 식사', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'point') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">하늘 포인트</p><p class="k-text">적립하시겠어요?</p><div class="k-grid">' +
        ui.btn('point:yes', '적립', { cls: 'primary' }) + ui.btn('point:no', '적립 안 함') + '</div></div>';
    }
    if (s.screen === 'pay') {
      return t + '<div class="k-body"><p class="k-title">결제 수단</p><p class="k-total" style="text-align:center">' + ui.won(total(s)) + '</p><div class="k-grid">' +
        ui.btn('pay:gift', '모바일 상품권', { cls: 'big' }) + ui.btn('pay:card', '카드 결제', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return t + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'receipt') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">영수증을 드릴까요?</p><div class="k-grid">' +
        ui.btn('rc:yes', '예, 주세요', { cls: 'big' }) + ui.btn('rc:no', '아니요', { cls: 'big' }) + '</div></div>';
    }
    return t + '<div class="k-body" style="justify-content:center"><p class="k-title">주문이 접수됐어요</p>' +
      '<div class="k-ticket"><p class="k-text">주문 번호</p><div class="num">312</div><p class="k-text">' + (s.where === 'in' ? '매장' : '포장') + ' · 번호가 불리면 받아 가세요.</p></div>' +
      ui.btn('take', s.receipt ? '영수증과 카드 챙기기' : '카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'fastfood-b',
    variantOf: 'fastfood',
    title: '햄버거 키오스크 (다른 모양 기계)',
    place: '하늘버거',
    summary: '처음 기계와 같은 주문을 다른 기계에서 해요. 세트 구성을 한 화면에서 고르고, 결제는 오른쪽 위, 매장/포장은 결제 바로 앞이에요.',
    level: '어려움',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#2b4c9b', ink: '#ffffff', soft: '#e6ecf8' },
    tips: [
      '‘라지’는 큰 컵, ‘레귤러’는 보통 컵, ‘사이드’는 곁들임이에요. 기계마다 말이 달라요.',
      '세트 구성을 ‘바꾸기’로 여는 기계도 있고, 한 화면에 다 보여 주는 기계도 있어요.',
      '결제 버튼이 오른쪽 위에 있으면 화면 아래만 보다가 놓치기 쉬워요.',
    ],
    missions: A.missions,
    check: A.check,
    init: function () { return { screen: 'start', where: null, tab: 'burger', burger: null, set: false, side: 'fries', drink: 'cola', dsize: 'M', dessert: false, qty: 1, inList: false, receipt: null }; },
    onFree: function (a, s) { if (a.indexOf('tab:') === 0) s.tab = a.slice(4); },
    steps: [
      { say: '하늘버거 키오스크예요. ‘주문 시작’을 눌러요. 이 기계는 매장/포장을 처음에 묻지 않아요.', ask: '주문을 시작해요.', target: 'start',
        apply: function (a, s) { s.screen = 'menu'; }, print: ['가게 이름과 ‘주문 시작’.', '‘주문 시작’을 누른다. (매장/포장은 나중에 묻는다)'] },
      { say: '메뉴 묶음은 왼쪽 세로 줄이에요. 오른쪽 목록에서 ‘불고기버거’를 눌러요.', ask: '과제에 나온 버거를 찾아 눌러요. 메뉴 묶음은 왼쪽에 있어요.',
        target: function (s) { return s.tab === 'burger' ? 'item:' + s.m.burger : 'tab:burger'; },
        accept: function (a, s) { return a === 'item:' + s.m.burger || a === 'tab:burger'; },
        choose: function (a, s) { return s.tab === 'burger' && /^item:/.test(a); },
        apply: function (a, s) { if (a === 'tab:burger') s.tab = 'burger'; else { s.burger = a.slice(5); s.screen = 'setq'; } },
        done: function (s) { return s.screen === 'setq'; },
        print: ['왼쪽 세로 줄 ‘버거·사이드·음료’, 오른쪽 버거 목록.', '‘불고기버거’를 누른다.'] },
      { say: '이 기계는 ‘세트로 바꾸기’가 위에, 크게 있어요. ‘세트로 바꾸기’를 눌러요.', ask: '단품인지 세트인지 오늘의 과제를 보고 골라요.',
        target: setPick.target, choose: setPick.choose, set: setPick.set,
        apply: function (a, s) { s.screen = a === 'set' ? 'set' : 'upsell'; },
        print: ['‘세트로 바꾸기(+2,000원)’ 위, ‘단품 그대로’ 아래.', '‘세트로 바꾸기’를 누른다.'] },
      { skip: function (s) { return !s.set; },
        say: function (s) { return SET_SAY[setTarget(s)] || '세트 구성을 고르고 ‘주문 목록에 넣기’를 눌러요.'; },
        ask: '곁들임·음료·음료 크기를 과제대로 고르고 ‘주문 목록에 넣기’를 눌러요. 그대로면 바로 넣어요.',
        target: setTarget,
        choose: function (a) { return /^(side|drink|dsize):/.test(a) || a === 'add'; },
        apply: function (a, s) {
          const k = a.split(':')[0], v = a.split(':')[1];
          if (a === 'add') s.screen = 'upsell'; else s[k] = v;
        },
        done: function (s) { return s.screen === 'upsell'; },
        print: function (s) { return SET_PRINT[setTarget(s)] || SET_PRINT.add; } },
      { say: '디저트를 권해요. 큰 ‘디저트 추가’ 말고 작은 글씨 ‘다음에 할게요’를 눌러요.', ask: '디저트를 권하는 창이에요. 오늘의 과제를 보고 골라요.',
        target: dessert.target, choose: dessert.choose, set: dessert.set,
        apply: function (a, s) { s.inList = true; s.screen = 'menu'; },
        print: ['디저트 권유 창. 큰 ‘디저트 추가’, 작은 글씨 ‘다음에 할게요’.', '필요 없으면 ‘다음에 할게요’를 누른다.'] },
      { say: '메뉴 화면으로 돌아왔어요. 결제 버튼은 오른쪽 위 ‘결제하기 (1)’이에요.', ask: '결제하러 가요. 결제 버튼을 찾아보세요.', target: 'pay-top',
        apply: function (a, s) { s.screen = 'list'; }, print: ['메뉴 화면 오른쪽 위 ‘결제하기 (1)’.', '오른쪽 위 ‘결제하기’를 누른다.'] },
      DP.countStep({ key: 'qty', next: 'list-ok', base: 1,
        say: '‘주문 목록’을 확인해요. 1개가 맞으면 ‘다음’을 눌러요.', ask: '주문 목록과 개수가 오늘의 과제와 같은지 보고 ‘다음’을 눌러요.',
        onNext: function (s) { s.screen = 'where'; },
        print: ['주문 목록과 작은 ‘− 1 +’.', '확인하고 ‘다음’을 누른다.'] }),
      { say: '결제 바로 앞에서 어디서 먹을지 물어요. 왼쪽 ‘포장’을 눌러요.', ask: '어디서 먹을지 오늘의 과제를 보고 골라요.',
        target: where.target, choose: where.choose, set: where.set,
        apply: function (a, s) { s.screen = 'point'; }, print: ['‘포장(테이크아웃) / 매장 식사’.', '‘포장’을 누른다.'] },
      { say: '포인트 적립을 물어요. ‘적립 안 함’을 눌러요.', ask: '포인트 적립을 물어요. 연습에서는 적립하지 않아요.', target: 'point:no',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'point:yes' ? '연습에서는 전화번호를 넣지 않아요. ‘적립 안 함’을 눌러 주세요.' : null; },
        print: ['‘하늘 포인트’ 적립 / 적립 안 함.', '‘적립 안 함’을 누른다.'] },
      { say: '카드가 오른쪽에 있어요. ‘카드 결제’를 눌러요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['모바일 상품권 / 카드 결제.', '‘카드 결제’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '영수증을 받을게요. ‘예, 주세요’를 눌러요.', ask: '영수증을 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'done'; }, print: ['‘영수증을 드릴까요?’ 예, 주세요 / 아니요.', '‘예, 주세요’를 누른다.'] },
      { say: '주문이 접수됐어요. 챙길 것을 챙겨요.', target: 'take', print: ['주문 번호 312.', '영수증과 카드를 챙긴다.'] },
    ],
    render: render,
  });
})();
