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
  const CAKE = 5500;
  const SIZE_ADD = { R: 0, L: 500 };
  function coffee(id) { return MENU.coffee.find(function (m) { return m.id === id; }) || MENU.coffee[0]; }
  function cup(s) { return coffee(s.item).price + SIZE_ADD[s.size || 'R']; }
  function total(s) { return cup(s) * s.qty + (s.cake ? CAKE : 0); }
  const TEMP = { hot: '따뜻하게', ice: '차갑게' };
  const SIZE = { R: '보통 컵', L: '큰 컵' };

  const where = DP.pick('where', { 'where:in': 'in', 'where:out': 'out' });
  const temp = DP.pick('temp', { 'temp:hot': 'hot', 'temp:ice': 'ice' });
  const size = DP.pick('size', { 'size:R': 'R', 'size:L': 'L' });
  const cake = DP.pick('cake', { 'up:add': true, 'up:no': false });
  const receipt = DP.pick('receipt', { 'rc:yes': true, 'rc:no': false });

  function render(s, ui) {
    const top = ui.top('☀️ 햇살다방', s.where ? (s.where === 'in' ? '먹고 가요' : '가져가요') : '');
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center">' +
        '<div class="k-icon">☀️☕</div><p class="k-title">햇살다방에 어서 오세요</p>' +
        ui.btn('start', '주문하려면 여기를 누르세요', { cls: 'primary big' }) + '</div>';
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
      h += '</div><div class="k-bottom">' + ui.btn('cart-empty', '담은 메뉴 0개', { cls: 'ghost', free: true }) + '</div></div>';
      return h;
    }
    if (s.screen === 'option') {
      const c = coffee(s.item);
      return top + '<div class="k-body"><p class="k-title">' + c.em + ' ' + c.name + '</p>' +
        '<p class="k-text">온도를 고르세요</p><div class="k-grid">' +
        ui.btn('temp:hot', '따뜻하게<small>HOT</small>', { cls: s.temp === 'hot' ? 'on' : '' }) +
        ui.btn('temp:ice', '차갑게<small>ICE</small>', { cls: s.temp === 'ice' ? 'on' : '' }) +
        '</div><p class="k-text">컵 크기를 고르세요</p><div class="k-grid">' +
        ui.btn('size:R', '보통 컵<small>+0원</small>', { cls: s.size === 'R' ? 'on' : '' }) +
        ui.btn('size:L', '큰 컵<small>+500원</small>', { cls: s.size === 'L' ? 'on' : '' }) +
        '</div><div class="k-bottom">' + ui.btn('cancel-item', '취소') +
        ui.btn('add', '담기 ' + ui.won(cup(s)), { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'upsell') {
      return top + ui.popup('<span class="em">🍰</span><br>딸기 케이크도 함께 드실래요?', '커피와 잘 어울려요. ' + ui.won(CAKE),
        ['up:add', '추가하기'], ['up:no', '추가 안 함']);
    }
    if (s.screen === 'cart') {
      const c = coffee(s.item);
      return top + '<div class="k-body"><p class="k-title">주문 내용을 확인하세요</p><div class="k-list">' +
        '<div class="k-line"><span>' + c.em + ' ' + c.name + '<br><small>' + (TEMP[s.temp] || '') + ' · ' + SIZE[s.size] + '</small></span>' +
        '<span class="k-line-end">' + ui.qty('qty', s.qty, c.name, true) + '<b>' + ui.won(cup(s) * s.qty) + '</b></span></div>' +
        (s.cake ? '<div class="k-line"><span>🍰 딸기 케이크 × 1</span><b>' + ui.won(CAKE) + '</b></div>' : '') + '</div>' +
        '<p class="k-total">합계 ' + ui.won(total(s)) + '</p>' +
        '<div class="k-bottom">' + ui.btn('more', '더 담기') + ui.btn('order', '주문하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'point') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">포인트를 적립하시겠어요?</p>' +
        '<p class="k-text">휴대폰 번호를 넣으면 100원당 1점이 쌓여요.</p><div class="k-grid one">' +
        ui.btn('point:yes', '휴대폰 번호로 적립하기', { cls: 'primary big' }) +
        ui.btn('point:no', '적립 안 함') + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">무엇으로 내시겠어요?</p><p class="k-total" style="text-align:center">' + ui.won(total(s)) + '</p><div class="k-grid">' +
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
    if (s.screen === 'receipt') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">결제됐어요. 영수증을 출력할까요?</p><div class="k-grid">' +
        ui.btn('rc:yes', '<span class="em">🧾</span>출력', { cls: 'big' }) +
        ui.btn('rc:no', '출력 안 함', { cls: 'big' }) + '</div></div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">주문이 끝났어요!</p>' +
      '<div class="k-ticket"><p class="k-text">주문 번호</p><div class="num">107</div><p class="k-text">화면에 107번이 뜨면 받으러 오세요.</p></div>' +
      '<p class="k-text">카드를 뽑고, ' + (s.receipt ? '영수증과 ' : '') + '번호표를 받으세요.</p>' + ui.btn('take', '번호표 받기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'cafe',
    title: '카페 키오스크',
    place: '햇살다방',
    emoji: '☕',
    summary: '카페에서 따뜻한 아메리카노 큰 컵 한 잔을 주문해 봐요. 케이크 권유·포인트 적립·영수증 물음도 나와요.',
    level: '쉬움',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#7a4a1e', ink: '#ffffff', soft: '#f6ece2' },
    tips: [
      '키오스크는 가만히 있으면 남은 시간이 줄고, 0초가 되면 처음 화면으로 돌아가요. ‘계속하기’를 누르면 돼요.',
      '‘더 드실래요?’ 같은 권유 창은 큰 버튼이 ‘추가하기’예요. 필요 없으면 작은 글씨 ‘추가 안 함’을 찾아 누르세요.',
      '포인트 적립은 안 해도 돼요. 잘못 담았으면 작은 ‘−’ 버튼이나 ‘취소’로 고칠 수 있어요.',
    ],
    missions: [
      { id: 'm1', title: '따뜻한 아메리카노', text: '매장에서 마실 따뜻한 아메리카노 큰 컵 1잔. 케이크 권유는 거절하고, 영수증은 받지 않아요.',
        where: 'in', item: 'americano', temp: 'hot', size: 'L', cake: false, qty: 1, receipt: false },
      { id: 'm2', title: '아메리카노와 케이크 포장', text: '따뜻한 아메리카노 보통 컵 1잔과 딸기 케이크 1개를 포장해요. 영수증은 받아요.',
        where: 'out', item: 'americano', temp: 'hot', size: 'R', cake: true, qty: 1, receipt: true },
      { id: 'm3', title: '차가운 라떼 2잔', text: '차가운 카페라떼 보통 컵 2잔을 포장해요. 케이크는 거절하고, 영수증은 받지 않아요.',
        where: 'out', item: 'latte', temp: 'ice', size: 'R', cake: false, qty: 2, receipt: false },
    ],
    check: [
      { key: 'where', label: '먹는 곳', show: function (v) { return v === 'in' ? '먹고 가요(매장)' : v === 'out' ? '가져가요(포장)' : '안 고름'; } },
      { key: 'item', label: '메뉴', show: function (v) { return v ? coffee(v).name : '안 고름'; } },
      { key: 'temp', label: '온도', show: function (v) { return TEMP[v] || '안 고름'; } },
      { key: 'size', label: '컵 크기', show: function (v) { return SIZE[v]; } },
      { key: 'qty', label: '잔 수', show: function (v) { return v + '잔'; } },
      { key: 'cake', label: '딸기 케이크', show: function (v) { return v ? '추가함' : '추가 안 함'; } },
      { key: 'receipt', label: '영수증', show: function (v) { return v ? '출력' : '출력 안 함'; } },
    ],
    init: function () { return { screen: 'start', where: null, tab: 'best', item: null, temp: null, size: 'R', cake: false, qty: 1, receipt: null }; },
    onFree: function (act, s) { if (act.indexOf('tab:') === 0) s.tab = act.slice(4); },
    steps: [
      { say: '카페 키오스크 첫 화면이에요. 화면 가운데 ‘주문하려면 여기를 누르세요’를 눌러 보세요.', target: 'start',
        apply: function (a, s) { s.screen = 'where'; }, print: ['가게 이름과 ‘주문하려면 여기를 누르세요’가 크게 보여요.', '화면 가운데 큰 버튼을 누른다.'] },
      { say: '가게 안에서 마시고 갈 거예요. ‘먹고 가요’를 눌러 보세요.', ask: '어디에서 드실지 오늘의 과제를 보고 골라요.',
        target: where.target, choose: where.choose, set: where.set,
        apply: function (a, s) { s.screen = 'menu'; },
        print: ['‘먹고 가요(매장)’와 ‘가져가요(포장)’ 두 버튼.', '‘먹고 가요’를 누른다.'] },
      { say: '메뉴판이 나왔어요. 위쪽 줄에서 ‘커피’를 눌러 커피 메뉴를 보세요.', ask: '메뉴판이에요. 위쪽 줄에서 메뉴 묶음을 골라 과제에 나온 음료를 찾아요.', target: 'tab:coffee',
        apply: function (a, s) { s.tab = 'coffee'; }, print: ['위쪽에 ‘추천·커피·차’ 메뉴 묶음 버튼이 있어요.', '‘커피’ 묶음을 누른다.'] },
      { say: '커피 메뉴예요. ‘아메리카노’를 눌러 보세요.', ask: '과제에 나온 음료를 눌러요.',
        target: function (s) { return s.tab === 'coffee' ? 'item:' + s.m.item : 'tab:coffee'; },
        accept: function (a, s) { return a === 'item:' + s.m.item || a === 'tab:coffee'; },
        choose: function (a, s) { return s.tab === 'coffee' && /^item:/.test(a); },
        apply: function (a, s) { if (a === 'tab:coffee') s.tab = 'coffee'; else { s.item = a.slice(5); s.screen = 'option'; } },
        done: function (s) { return s.screen === 'option'; },
        print: ['커피 사진과 이름, 가격이 네모 칸으로 나와요.', '‘아메리카노’ 칸을 누른다.'] },
      { say: '따뜻하게 마실까요, 차갑게 마실까요? ‘따뜻하게’를 눌러 보세요.', ask: '온도를 과제대로 골라요.',
        target: temp.target, choose: temp.choose, set: temp.set,
        print: ['고른 메뉴의 온도·컵 크기를 고르는 화면.', '‘따뜻하게(HOT)’를 누른다.'] },
      { say: '이번에는 컵 크기예요. ‘큰 컵’을 눌러 보세요. 500원이 더 붙어요.', ask: '컵 크기를 과제대로 골라요.',
        target: size.target, choose: size.choose, set: size.set,
        print: ['‘보통 컵’과 ‘큰 컵(+500원)’.', '‘큰 컵’을 누른다. 값이 올라가는 것을 함께 본다.'] },
      { say: '다 골랐어요. 아래쪽 ‘담기’ 버튼을 눌러 장바구니에 넣어요.', ask: '다 골랐으면 장바구니에 넣어요.', target: 'add',
        apply: function (a, s) { s.screen = 'upsell'; }, print: ['아래쪽에 ‘취소’와 ‘담기 3,500원’.', '‘담기’를 누른다.'] },
      { say: '‘케이크도 드실래요?’ 하고 물어요. 크게 보이는 ‘추가하기’ 말고, 아래 작은 글씨 ‘추가 안 함’을 눌러요.',
        ask: '케이크를 권하는 창이 떴어요. 오늘의 과제를 보고 골라요. 작은 글씨 버튼도 잘 보세요.',
        target: cake.target, choose: cake.choose, set: cake.set,
        apply: function (a, s) { s.screen = 'cart'; },
        print: ['‘딸기 케이크도 함께 드실래요?’ 권유 창. 큰 ‘추가하기’ 아래에 작은 글씨 ‘추가 안 함’.', '필요 없으면 작은 글씨 ‘추가 안 함’을 찾아 누른다.'] },
      DP.countStep({ key: 'qty', next: 'order', base: 1,
        say: '고른 메뉴가 맞는지 확인해요. 1잔이 맞으면 ‘주문하기’를 눌러요. 잔 수는 작은 ‘−’ ‘+’ 버튼으로 바꿀 수 있어요.',
        ask: '주문 내용을 확인해요. 잔 수가 오늘의 과제와 같은지 보고 주문해요. 잔 수 버튼은 작아요.',
        onNext: function (s) { s.screen = 'point'; },
        print: ['담은 메뉴와 합계. 잔 수 옆 작은 ‘− 1 +’ 버튼.', '내용을 소리 내어 읽고 ‘주문하기’를 누른다. 잔 수는 작은 ‘+’ ‘−’로 바꾼다.'] }),
      { say: '포인트를 적립할지 물어요. 적립은 안 해도 돼요. ‘적립 안 함’을 눌러요.', ask: '포인트 적립을 물어요. 연습에서는 적립하지 않아요.', target: 'point:no',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'point:yes' ? '연습에서는 전화번호를 넣지 않아요. ‘적립 안 함’을 눌러 주세요.' : null; },
        print: ['‘포인트를 적립하시겠어요?’ 큰 ‘적립하기’와 ‘적립 안 함’.', '적립하지 않을 거면 ‘적립 안 함’을 누른다. (적립하려면 휴대폰 번호를 넣는다)'] },
      { say: '돈을 내는 방법을 골라요. ‘카드’를 눌러 보세요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['‘카드’와 ‘휴대폰 결제’.', '‘카드’를 누른다.'] },
      { say: '진짜 기계에서는 카드를 아래 구멍에 꽂아요. 연습에서는 ‘카드 꽂기’ 버튼을 눌러요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['카드를 꽂으라는 그림과 글.', '카드를 칩이 안쪽으로 가게 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '영수증을 출력할지 물어요. 오늘은 ‘출력 안 함’을 눌러요.', ask: '영수증을 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'done'; },
        print: ['‘영수증을 출력할까요?’ 출력 / 출력 안 함.', '필요하면 ‘출력’, 아니면 ‘출력 안 함’.'] },
      { say: '주문 번호가 나왔어요. 카드를 뽑고 ‘번호표 받기’를 눌러요.', target: 'take',
        print: ['주문 번호(107)가 크게 보여요.', '카드를 뽑고 번호표를 받는다. 번호가 불리면 받으러 간다.'] },
    ],
    render: render,
  });
})();
