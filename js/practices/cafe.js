/* 카페 키오스크 — 가상 가게 '햇살다방' */
(function () {
  const MENU = {
    best: [
      { id: 'cake', name: '딸기 케이크', price: 5500, em: '🍰' },
      { id: 'cookie', name: '버터 쿠키', price: 2500, em: '🍪' },
    ],
    coffee: [
      { id: 'americano', name: '아메리카노', price: 3000, em: '☕' },
      { id: 'latte', name: '카페라떼', price: 3800, em: '🥛' },
      { id: 'mocha', name: '카페모카', price: 4300, em: '🍫' },
      { id: 'vanilla', name: '바닐라라떼', price: 4300, em: '🍨' },
    ],
    tea: [
      { id: 'yuja', name: '유자차', price: 3800, em: '🍋' },
      { id: 'green', name: '녹차', price: 3300, em: '🍵' },
    ],
  };
  const TABS = [['best', '추천'], ['coffee', '커피'], ['tea', '차']];
  const SIZE_ADD = { R: 0, L: 500 };
  function price(s) { return 3000 + SIZE_ADD[s.size || 'R']; }

  function render(s, ui) {
    const top = ui.top('☀️ 햇살다방', s.where ? (s.where === 'in' ? '먹고 가요' : '가져가요') : '');
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center">' +
        '<div class="k-icon">☀️☕</div><p class="k-title">햇살다방에 어서 오세요</p>' +
        ui.btn('start', '<span class="em">👆</span>주문하려면 여기를 누르세요', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'where') {
      return top + '<div class="k-body"><p class="k-title">어디에서 드시나요?</p><div class="k-grid">' +
        ui.btn('where:in', '<span class="em">🪑</span>먹고 가요<small>매장</small>', { cls: 'big' }) +
        ui.btn('where:out', '<span class="em">🛍️</span>가져가요<small>포장</small>', { cls: 'big' }) +
        '</div></div>';
    }
    if (s.screen === 'menu') {
      let h = top + '<div class="k-body"><div class="k-tabs">';
      TABS.forEach(function (t) { h += ui.btn('tab:' + t[0], t[1], { cls: s.tab === t[0] ? 'on' : '', free: true }); });
      h += '</div><div class="k-grid">';
      MENU[s.tab].forEach(function (m) {
        h += ui.btn('item:' + m.id, '<span class="em">' + m.em + '</span>' + m.name + '<small>' + ui.won(m.price) + '</small>');
      });
      h += '</div><div class="k-bottom">' + ui.btn('cart-empty', '🧺 담은 메뉴 0개', { cls: 'ghost', free: true }) + '</div></div>';
      return h;
    }
    if (s.screen === 'option') {
      return top + '<div class="k-body"><p class="k-title">☕ 아메리카노</p>' +
        '<p class="k-text">온도를 고르세요</p><div class="k-grid">' +
        ui.btn('temp:hot', '🔥 따뜻하게<small>HOT</small>', { cls: s.temp === 'hot' ? 'on' : '' }) +
        ui.btn('temp:ice', '🧊 차갑게<small>ICE</small>', { cls: s.temp === 'ice' ? 'on' : '' }) +
        '</div><p class="k-text">컵 크기를 고르세요</p><div class="k-grid">' +
        ui.btn('size:R', '보통 컵<small>+0원</small>', { cls: s.size === 'R' ? 'on' : '' }) +
        ui.btn('size:L', '큰 컵<small>+500원</small>', { cls: s.size === 'L' ? 'on' : '' }) +
        '</div><div class="k-bottom">' + ui.btn('cancel-item', '취소') +
        ui.btn('add', '🧺 담기 ' + ui.won(price(s)), { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'cart') {
      return top + '<div class="k-body"><p class="k-title">주문 내용을 확인하세요</p><div class="k-list">' +
        '<div class="k-line"><span>☕ 아메리카노 (따뜻하게, 큰 컵) × 1</span><b>' + ui.won(price(s)) + '</b></div></div>' +
        '<p class="k-total">합계 ' + ui.won(price(s)) + '</p>' +
        '<div class="k-bottom">' + ui.btn('more', '더 담기') + ui.btn('order', '주문하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">무엇으로 내시겠어요?</p><p class="k-total" style="text-align:center">' + ui.won(price(s)) + '</p><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>카드', { cls: 'big' }) +
        ui.btn('pay:mobile', '<span class="em">📱</span>휴대폰 결제', { cls: 'big' }) +
        '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div>' +
        '<p class="k-title">카드를 아래 구멍에 꽂아 주세요</p><p class="k-text">칩(금색 네모)이 위로, 안쪽으로 가게 꽂아요.</p>' +
        '<p class="k-note">연습에서는 아래 버튼을 누르면 카드를 꽂은 것으로 해요.</p>' +
        ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">주문이 끝났어요!</p>' +
      '<div class="k-ticket"><p class="k-text">주문 번호</p><div class="num">107</div><p class="k-text">화면에 107번이 뜨면 받으러 오세요.</p></div>' +
      '<p class="k-text">카드를 뽑고, 번호표를 받으세요.</p>' + ui.btn('take', '🧾 번호표 받기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'cafe',
    title: '카페 키오스크',
    place: '햇살다방',
    emoji: '☕',
    summary: '카페에서 따뜻한 아메리카노 큰 컵 한 잔을 주문해 봐요.',
    level: '쉬움',
    device: 'kiosk',
    theme: { brand: '#7a4a1e', ink: '#ffffff', soft: '#f6ece2' },
    tips: [
      '키오스크는 천천히 눌러도 기다려 줘요. 화면이 처음으로 돌아가면 다시 시작하면 돼요.',
      '‘먹고 가요’는 매장, ‘가져가요’는 포장이에요.',
      '잘못 담았으면 ‘취소’나 ‘빼기’로 지울 수 있어요.',
    ],
    init: function () { return { screen: 'start', where: null, tab: 'best', temp: null, size: 'R' }; },
    onFree: function (act, s) { if (act.indexOf('tab:') === 0) s.tab = act.slice(4); },
    steps: [
      { say: '카페 키오스크 첫 화면이에요. 화면 가운데 ‘주문하려면 여기를 누르세요’를 눌러 보세요.', target: 'start',
        apply: function (a, s) { s.screen = 'where'; }, print: ['가게 이름과 ‘주문하려면 여기를 누르세요’가 크게 보여요.', '화면 가운데 큰 버튼을 누른다.'] },
      { say: '가게 안에서 마시고 갈 거예요. ‘먹고 가요’를 눌러 보세요.', target: 'where:in',
        apply: function (a, s) { s.where = 'in'; s.screen = 'menu'; },
        wrong: function (a) { return a === 'where:out' ? '‘가져가요’는 포장이에요. 이번에는 가게에서 마셔요. ‘먹고 가요’를 눌러 보세요.' : null; },
        print: ['‘먹고 가요(매장)’와 ‘가져가요(포장)’ 두 버튼.', '‘먹고 가요’를 누른다.'] },
      { say: '메뉴판이 나왔어요. 위쪽 줄에서 ‘커피’를 눌러 커피 메뉴를 보세요.', target: 'tab:coffee',
        apply: function (a, s) { s.tab = 'coffee'; }, print: ['위쪽에 ‘추천·커피·차’ 메뉴 묶음 버튼이 있어요.', '‘커피’ 묶음을 누른다.'] },
      { say: '커피 메뉴예요. ‘아메리카노’를 눌러 보세요.',
        target: function (s) { return s.tab === 'coffee' ? 'item:americano' : 'tab:coffee'; },
        accept: function (a) { return a === 'item:americano' || a === 'tab:coffee'; },
        apply: function (a, s) { if (a === 'tab:coffee') s.tab = 'coffee'; else s.screen = 'option'; },
        done: function (s) { return s.screen === 'option'; },
        wrong: function (a) { return a.indexOf('item:') === 0 ? '그 메뉴도 맛있지요! 오늘은 ‘아메리카노’를 골라 볼까요?' : null; },
        print: ['커피 사진과 이름, 가격이 네모 칸으로 나와요.', '‘아메리카노’ 칸을 누른다.'] },
      { say: '따뜻하게 마실까요, 차갑게 마실까요? ‘따뜻하게’를 눌러 보세요.', target: 'temp:hot',
        apply: function (a, s) { s.temp = 'hot'; }, print: ['고른 메뉴의 온도·컵 크기를 고르는 화면.', '‘따뜻하게(HOT)’를 누른다.'] },
      { say: '이번에는 컵 크기예요. ‘큰 컵’을 눌러 보세요. 500원이 더 붙어요.', target: 'size:L',
        apply: function (a, s) { s.size = 'L'; }, print: ['‘보통 컵’과 ‘큰 컵(+500원)’.', '‘큰 컵’을 누른다. 값이 올라가는 것을 함께 본다.'] },
      { say: '다 골랐어요. 아래쪽 ‘담기’ 버튼을 눌러 장바구니에 넣어요.', target: 'add',
        apply: function (a, s) { s.screen = 'cart'; }, print: ['아래쪽에 ‘취소’와 ‘담기 3,500원’.', '‘담기’를 누른다.'] },
      { say: '고른 메뉴가 맞는지 확인하는 화면이에요. 맞으면 ‘주문하기’를 눌러요.', target: 'order',
        apply: function (a, s) { s.screen = 'pay'; }, print: ['담은 메뉴와 합계 금액이 보여요.', '내용을 소리 내어 읽고 ‘주문하기’를 누른다.'] },
      { say: '돈을 내는 방법을 골라요. ‘카드’를 눌러 보세요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['‘카드’와 ‘휴대폰 결제’.', '‘카드’를 누른다.'] },
      { say: '진짜 기계에서는 카드를 아래 구멍에 꽂아요. 연습에서는 ‘카드 꽂기’ 버튼을 눌러요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 그림과 글.', '카드를 칩이 안쪽으로 가게 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '주문 번호가 나왔어요. 카드를 뽑고 ‘번호표 받기’를 눌러요.', target: 'take',
        print: ['주문 번호(107)가 크게 보여요.', '카드를 뽑고 번호표를 받는다. 번호가 불리면 받으러 간다.'] },
    ],
    render: render,
  });
})();
