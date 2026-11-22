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
  function total(s) {
    return 4500 + (s.set ? 2000 + SIDES[s.side][1] + DRINKS[s.drink][1] + (s.dsize === 'L' ? 500 : 0) : 0);
  }

  function setScreen(s, ui) {
    let h = '<p class="k-title">🍔 불고기버거 세트</p><p class="k-text">세트 안에 든 것을 바꿀 수 있어요.</p><div class="k-list">';
    h += '<div class="k-line"><span>🍔 불고기버거</span><b>그대로</b></div>';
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
    h += '</div><div class="k-bottom">' + ui.btn('cancel-item', '취소') + ui.btn('add', '🧺 담기 ' + ui.won(total(s)), { cls: 'primary' }) + '</div>';
    return h;
  }

  function render(s, ui) {
    const top = ui.top('⚡ 번개버거', s.where ? (s.where === 'in' ? '매장에서 먹어요' : '포장해 가요') : '');
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center"><div class="k-icon">⚡🍔</div>' +
        '<p class="k-title">번개버거</p><p class="k-text">빠르고 맛있게!</p>' +
        ui.btn('start', '<span class="em">👆</span>화면을 눌러 주문을 시작하세요', { cls: 'primary big' }) + '</div>';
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
      return top + '<div class="k-body"><p class="k-title">🍔 불고기버거</p><p class="k-text">버거만 드릴까요, 세트로 드릴까요?</p><div class="k-grid one">' +
        ui.btn('single', '버거만 (단품)<small>' + ui.won(4500) + '</small>', { cls: 'big' }) +
        ui.btn('set', '세트로 (버거 + 곁들임 + 음료)<small>' + ui.won(6500) + '</small>', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'set') return top + '<div class="k-body">' + setScreen(s, ui) + '</div>';
    if (s.screen === 'cart') {
      return top + '<div class="k-body"><p class="k-title">주문 내용을 확인하세요</p><div class="k-list">' +
        '<div class="k-line"><span>🍔 불고기버거 세트<br><small>치즈스틱 · 사이다 큰 컵</small></span><b>' + ui.won(total(s)) + '</b></div></div>' +
        '<p class="k-total">합계 ' + ui.won(total(s)) + '</p><div class="k-bottom">' +
        ui.btn('more', '더 담기') + ui.btn('order', '결제하기', { cls: 'primary' }) + '</div></div>';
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
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">결제가 끝났어요!</p>' +
      '<div class="k-ticket"><p class="k-text">주문 번호</p><div class="num">A-23</div><p class="k-text">포장 · 화면에 번호가 뜨면 받아 가세요.</p></div>' +
      ui.btn('take', '🧾 영수증과 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'fastfood',
    title: '햄버거 키오스크',
    place: '번개버거',
    emoji: '🍔',
    summary: '햄버거 세트를 포장 주문해요. 곁들임과 음료를 바꾸고 음료 크기도 골라요.',
    level: '보통',
    device: 'kiosk',
    theme: { brand: '#b3261e', ink: '#ffffff', soft: '#fdeceb' },
    tips: [
      '‘세트’는 버거 + 곁들임(감자튀김 등) + 음료가 함께 나오는 묶음이에요.',
      '세트 안의 곁들임·음료는 ‘바꾸기’로 다른 것으로 바꿀 수 있어요. 값이 더 붙기도 해요.',
      '‘포장’을 고르면 봉투에 담아 줘요.',
    ],
    init: function () { return { screen: 'start', where: null, tab: 'burger', set: false, side: 'fries', drink: 'cola', dsize: 'M', change: null }; },
    onFree: function (a, s) { if (a.indexOf('tab:') === 0) s.tab = a.slice(4); },
    steps: [
      { say: '햄버거 가게 키오스크예요. 화면 가운데 버튼을 눌러 주문을 시작해요.', target: 'start',
        apply: function (a, s) { s.screen = 'where'; }, print: ['가게 이름과 ‘화면을 눌러 주문을 시작하세요’.', '가운데 큰 버튼을 누른다.'] },
      { say: '오늘은 집에 가져가서 먹을 거예요. ‘포장해 가요’를 눌러요.', target: 'where:out',
        apply: function (a, s) { s.where = 'out'; s.screen = 'menu'; },
        wrong: function (a) { return a === 'where:in' ? '‘매장’은 가게 안에서 먹는 거예요. 이번에는 ‘포장해 가요’를 눌러 볼까요?' : null; },
        print: ['‘매장에서 먹어요’와 ‘포장해 가요’.', '‘포장해 가요’를 누른다.'] },
      { say: '버거 메뉴가 나왔어요. ‘불고기버거’를 눌러요.',
        target: function (s) { return s.tab === 'burger' ? 'item:bulgogi' : 'tab:burger'; },
        accept: function (a) { return a === 'item:bulgogi' || a === 'tab:burger'; },
        apply: function (a, s) { if (a === 'tab:burger') s.tab = 'burger'; else s.screen = 'setq'; },
        done: function (s) { return s.screen === 'setq'; },
        wrong: function (a) { return a.indexOf('item:') === 0 ? '그 버거도 좋아요! 오늘은 ‘불고기버거’를 골라 볼까요?' : null; },
        print: ['위쪽에 ‘버거·곁들임·음료’ 묶음, 아래에 버거 사진 칸.', '‘불고기버거’를 누른다.'] },
      { say: '버거만 살지, 세트로 살지 물어봐요. ‘세트로’를 눌러요.', target: 'set',
        apply: function (a, s) { s.set = true; s.screen = 'set'; },
        print: ['‘버거만(단품)’과 ‘세트로’ 두 버튼.', '‘세트로’를 누른다. 세트는 곁들임과 음료가 함께 나온다.'] },
      { say: '세트에는 감자튀김이 들어 있어요. 치즈스틱으로 바꿔 볼게요. 곁들임 줄의 ‘바꾸기’를 눌러요.', target: 'change:side',
        apply: function (a, s) { s.change = 'side'; }, print: ['세트 구성: 버거 / 곁들임 / 음료, 줄마다 ‘바꾸기’.', '곁들임 줄의 ‘바꾸기’를 누른다.'] },
      { say: '곁들임 목록이 펼쳐졌어요. ‘치즈스틱’을 눌러요. 500원이 더 붙어요.', target: 'side:cheese',
        apply: function (a, s) { s.side = 'cheese'; s.change = null; }, print: ['감자튀김·치즈스틱·샐러드 칸.', '‘치즈스틱’을 누른다.'] },
      { say: '이번에는 음료를 바꿔요. 음료 줄의 ‘바꾸기’를 눌러요.', target: 'change:drink',
        apply: function (a, s) { s.change = 'drink'; }, print: ['음료 줄: 콜라 보통 컵.', '음료 줄의 ‘바꾸기’를 누른다.'] },
      { say: '콜라 대신 ‘사이다’를 눌러요.', target: 'drink:cider',
        apply: function (a, s) { s.drink = 'cider'; }, print: ['콜라·사이다·커피 칸.', '‘사이다’를 누른다.'] },
      { say: '음료 크기도 고를 수 있어요. ‘큰 컵’을 눌러요.', target: 'dsize:L',
        apply: function (a, s) { s.dsize = 'L'; s.change = null; }, print: ['음료 크기: 보통 컵 / 큰 컵(+500원).', '‘큰 컵’을 누른다.'] },
      { say: '바꾼 내용이 맞는지 보고, 아래 ‘담기’를 눌러요.', target: 'add',
        apply: function (a, s) { s.screen = 'cart'; }, print: ['바뀐 세트 구성과 ‘담기 7,500원’.', '‘담기’를 누른다.'] },
      { say: '주문 내용을 확인해요. 맞으면 ‘결제하기’를 눌러요.', target: 'order',
        apply: function (a, s) { s.screen = 'pay'; }, print: ['담은 메뉴와 합계.', '‘결제하기’를 누른다.'] },
      { say: '카드로 낼게요. ‘신용·체크카드’를 눌러요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['결제 방법: 카드 / 상품권.', '‘신용·체크카드’를 누른다.'] },
      { say: '카드를 꽂을 차례예요. 연습에서는 ‘카드 꽂기’를 눌러요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '주문 번호 A-23이 나왔어요. 영수증과 카드를 챙겨요.', target: 'take',
        print: ['주문 번호가 크게 보여요.', '영수증과 카드를 챙기고, 번호가 화면에 뜨면 받으러 간다.'] },
    ],
    render: render,
  });
})();
