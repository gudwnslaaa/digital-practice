/* 카페 키오스크 다른 모양 기계 — 가상 가게 '달빛커피'
 * 처음 기계(햇살다방)와 같은 과제를 쓰지만 화면 배치가 다르다:
 * 메뉴 묶음이 왼쪽 세로 줄, '장바구니' 대신 '주문 목록', 결제 버튼이 오른쪽 위,
 * 매장/포장은 처음이 아니라 결제 바로 앞에서 묻는다.
 */
(function () {
  const A = DP.byId.cafe;
  const MENU = {
    best: [{ id: 'cake', name: '딸기 케이크', price: 5500, em: '🍰' }, { id: 'cookie', name: '버터 쿠키', price: 2500, em: '🍪' }],
    coffee: [
      { id: 'americano', name: '아메리카노', price: 3000, em: '☕' },
      { id: 'latte', name: '카페라떼', price: 3800, em: '🥛' },
      { id: 'mocha', name: '카페모카', price: 4300, em: '🍫' },
      { id: 'vanilla', name: '바닐라라떼', price: 4300, em: '🍨' },
    ],
    tea: [{ id: 'yuja', name: '유자차', price: 3800, em: '🍋' }, { id: 'green', name: '녹차', price: 3300, em: '🍵' }],
  };
  const TABS = [['best', '오늘의 추천'], ['coffee', '커피'], ['tea', '차·음료']];
  const CAKE = 5500;
  function coffee(id) { return MENU.coffee.find(function (m) { return m.id === id; }) || MENU.coffee[0]; }
  function cup(s) { return coffee(s.item).price + (s.size === 'L' ? 500 : 0); }
  function count(s) { return s.inList ? s.qty + (s.cake ? 1 : 0) : 0; }
  function total(s) { return cup(s) * s.qty + (s.cake ? CAKE : 0); }

  const where = DP.pick('where', { 'where:in': 'in', 'where:out': 'out' });
  const temp = DP.pick('temp', { 'temp:hot': 'hot', 'temp:ice': 'ice' });
  const size = DP.pick('size', { 'size:R': 'R', 'size:L': 'L' });
  const cake = DP.pick('cake', { 'up:add': true, 'up:no': false });
  const receipt = DP.pick('receipt', { 'rc:yes': true, 'rc:no': false });

  // 위쪽 막대 오른쪽에 결제 버튼
  function top(s, ui) {
    const t = ui.top('🌙 달빛커피', '');
    if (s.screen !== 'menu') return t;
    return t.replace(/<\/div>$/, ui.btn('pay-top', '결제하기 (' + count(s) + ')', { cls: 'k-top-act', disabled: !s.inList }) + '</div>');
  }

  function render(s, ui) {
    if (s.screen === 'start') {
      return '<div class="k-body" style="justify-content:center;background:var(--brand-soft)">' +
        '<div class="k-icon">🌙</div><p class="k-title">달빛커피</p><p class="k-text">원하는 메뉴를 골라 주세요</p>' +
        ui.btn('start', '화면을 터치하세요', { cls: 'primary big' }) + '</div>';
    }
    const t = top(s, ui);
    if (s.screen === 'menu' || s.screen === 'option' || s.screen === 'upsell') {
      let h = t + '<div class="k-body k-split"><div class="k-vtabs">';
      TABS.forEach(function (x) { h += ui.btn('tab:' + x[0], x[1], { cls: s.tab === x[0] ? 'on' : '', free: true }); });
      h += '</div><div class="k-split-main"><div class="k-grid one">';
      MENU[s.tab].forEach(function (m) {
        h += ui.btn('item:' + m.id, '<span class="k-row-item"><span class="em">' + m.em + '</span><span>' + m.name + '<small>' + ui.won(m.price) + '</small></span></span>');
      });
      h += '</div>' + (s.inList ? '<p class="k-note">주문 목록에 ' + count(s) + '개가 있어요. 오른쪽 위 ‘결제하기’로 넘어가요.</p>' : '') + '</div></div>';
      if (s.screen === 'option') {
        const c = coffee(s.item);
        h += '<div class="k-sheet"><div class="k-sheet-card"><p class="k-title">' + c.em + ' ' + c.name + '</p>' +
          '<div class="k-seg">' + ui.btn('temp:hot', 'HOT 뜨겁게', { cls: s.temp === 'hot' ? 'on' : '' }) + ui.btn('temp:ice', 'ICE 아이스', { cls: s.temp === 'ice' ? 'on' : '' }) + '</div>' +
          '<div class="k-seg">' + ui.btn('size:R', '기본', { cls: s.size === 'R' ? 'on' : '' }) + ui.btn('size:L', '사이즈 업 +500원', { cls: s.size === 'L' ? 'on' : '' }) + '</div>' +
          '<div class="k-bottom">' + ui.btn('close', '닫기') + ui.btn('add', '주문 목록에 넣기', { cls: 'primary' }) + '</div></div></div>';
      }
      if (s.screen === 'upsell') {
        h += '<div class="k-sheet"><div class="k-sheet-card"><p class="k-title"><span class="em">🍰</span><br>딸기 케이크 함께 주문하시겠어요?</p><p class="k-text">' + ui.won(CAKE) + '</p>' +
          ui.btn('up:add', '함께 주문', { cls: 'primary big' }) + ui.btn('up:no', '괜찮아요', { cls: 'link', tiny: true }) + '</div></div>';
      }
      return h;
    }
    if (s.screen === 'list') {
      const c = coffee(s.item);
      return t + '<div class="k-body"><p class="k-title">주문 목록</p><div class="k-list">' +
        '<div class="k-line"><span>' + c.em + ' ' + c.name + '<br><small>' + (s.temp === 'ice' ? 'ICE' : 'HOT') + ' · ' + (s.size === 'L' ? '사이즈 업' : '기본') + '</small></span>' +
        '<span class="k-line-end">' + ui.qty('qty', s.qty, c.name, true) + '<b>' + ui.won(cup(s) * s.qty) + '</b></span></div>' +
        (s.cake ? '<div class="k-line"><span>🍰 딸기 케이크 × 1</span><b>' + ui.won(CAKE) + '</b></div>' : '') + '</div>' +
        '<p class="k-total">총 ' + ui.won(total(s)) + '</p><div class="k-bottom">' + ui.btn('list-back', '메뉴 더 보기') + ui.btn('list-ok', '다음', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'where') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">드시고 가세요, 가져가세요?</p><div class="k-grid one">' +
        ui.btn('where:out', '가지고 갈게요 (테이크아웃)', { cls: 'big' }) + ui.btn('where:in', '여기서 먹을게요 (매장)', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'point') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">달빛 멤버십</p><p class="k-text">번호를 넣으면 스탬프를 찍어 드려요.</p><div class="k-grid">' +
        ui.btn('point:no', '건너뛰기') + ui.btn('point:yes', '번호 입력하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'pay') {
      return t + '<div class="k-body"><p class="k-title">결제 수단</p><p class="k-total" style="text-align:center">' + ui.won(total(s)) + '</p><div class="k-grid one">' +
        ui.btn('pay:simple', '간편결제 (휴대폰)', { cls: 'big' }) + ui.btn('pay:card', '신용카드', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return t + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳</div><p class="k-title">카드를 오른쪽 아래 투입구에 넣어 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 넣는 것과 같아요.</p>' + ui.btn('insert-card', '카드 넣기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'receipt') {
      return t + '<div class="k-body" style="justify-content:center"><p class="k-title">영수증이 필요하세요?</p><div class="k-grid">' +
        ui.btn('rc:no', '안 받기', { cls: 'big' }) + ui.btn('rc:yes', '영수증 받기', { cls: 'big' }) + '</div></div>';
    }
    return t + '<div class="k-body" style="justify-content:center"><p class="k-title">주문 완료</p>' +
      '<div class="k-ticket"><p class="k-text">대기 번호</p><div class="num">A-58</div><p class="k-text">진동벨 대신 화면에 번호가 떠요.</p></div>' +
      ui.btn('take', '카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'cafe-b',
    variantOf: 'cafe',
    title: '카페 키오스크 (다른 모양 기계)',
    place: '달빛커피',
    summary: '처음 기계와 같은 주문을 버튼 자리가 다른 기계에서 해요. 메뉴가 왼쪽 세로 줄, 결제는 오른쪽 위, 매장/포장은 결제 바로 앞에서 물어요.',
    level: '보통',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#1f5f5b', ink: '#ffffff', soft: '#e4f1ef' },
    tips: [
      '기계마다 버튼 자리가 달라요. ‘장바구니’, ‘주문 목록’, ‘담은 메뉴’는 모두 같은 뜻이에요.',
      '결제 버튼이 아래가 아니라 오른쪽 위에 있는 기계도 있어요. 화면 네 모서리를 먼저 둘러보세요.',
      '‘매장/포장’은 처음에 묻기도 하고, 결제 바로 앞에서 묻기도 해요.',
    ],
    missions: A.missions,
    check: A.check,
    init: function () { return { screen: 'start', where: null, tab: 'best', item: null, temp: null, size: 'R', cake: false, qty: 1, inList: false, receipt: null }; },
    onFree: function (a, s) { if (a.indexOf('tab:') === 0) s.tab = a.slice(4); },
    steps: [
      { say: '달빛커피 키오스크예요. ‘화면을 터치하세요’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'menu'; }, print: ['가게 이름과 ‘화면을 터치하세요’.', '가운데 버튼을 누른다.'] },
      { say: '이 기계는 메뉴 묶음이 왼쪽에 세로로 있어요. 왼쪽 ‘커피’를 눌러요.', ask: '메뉴 묶음이 어디 있는지 찾아 과제에 나온 음료를 찾아요.', target: 'tab:coffee',
        apply: function (a, s) { s.tab = 'coffee'; }, print: ['왼쪽 세로 줄에 ‘오늘의 추천·커피·차·음료’.', '왼쪽 ‘커피’를 누른다.'] },
      { say: '커피 목록이에요. ‘아메리카노’를 눌러요.', ask: '과제에 나온 음료를 눌러요.',
        target: function (s) { return s.tab === 'coffee' ? 'item:' + s.m.item : 'tab:coffee'; },
        accept: function (a, s) { return a === 'item:' + s.m.item || a === 'tab:coffee'; },
        choose: function (a, s) { return s.tab === 'coffee' && /^item:/.test(a); },
        apply: function (a, s) { if (a === 'tab:coffee') s.tab = 'coffee'; else { s.item = a.slice(5); s.screen = 'option'; } },
        done: function (s) { return s.screen === 'option'; },
        print: ['오른쪽에 커피 목록이 한 줄씩.', '‘아메리카노’를 누른다.'] },
      { say: '아래에서 고르는 창이 올라왔어요. 이 기계는 ‘HOT 뜨겁게’라고 써 있어요. 눌러요.', ask: '온도를 과제대로 골라요. 이 기계는 HOT·ICE 라고 써 있어요.',
        target: temp.target, choose: temp.choose, set: temp.set,
        print: ['아래에서 올라오는 창: HOT 뜨겁게 / ICE 아이스.', '‘HOT 뜨겁게’를 누른다.'] },
      { say: '큰 컵을 이 기계는 ‘사이즈 업’이라고 해요. ‘사이즈 업’을 눌러요.', ask: '컵 크기를 과제대로 골라요. 큰 컵은 ‘사이즈 업’이에요.',
        target: size.target, choose: size.choose, set: size.set,
        print: ['기본 / 사이즈 업(+500원).', '‘사이즈 업’을 누른다. (큰 컵과 같은 뜻)'] },
      { say: '‘주문 목록에 넣기’를 눌러요. 다른 기계의 ‘담기’와 같아요.', ask: '다 골랐으면 주문 목록에 넣어요.', target: 'add',
        apply: function (a, s) { s.screen = 'upsell'; }, print: ['창 아래 ‘닫기’와 ‘주문 목록에 넣기’.', '‘주문 목록에 넣기’를 누른다.'] },
      { say: '케이크를 권해요. 큰 ‘함께 주문’ 말고 작은 글씨 ‘괜찮아요’를 눌러요.', ask: '케이크를 권하는 창이에요. 오늘의 과제를 보고 골라요. 작은 글씨도 버튼이에요.',
        target: cake.target, choose: cake.choose, set: cake.set,
        apply: function (a, s) { s.inList = true; s.screen = 'menu'; },
        print: ['케이크 권유 창. 큰 ‘함께 주문’, 아래 작은 글씨 ‘괜찮아요’.', '필요 없으면 작은 글씨 ‘괜찮아요’를 누른다.'] },
      { say: '이 기계는 결제 버튼이 오른쪽 위에 있어요. ‘결제하기 (1)’을 눌러요.', ask: '다 골랐으면 결제하러 가요. 결제 버튼이 어디 있는지 찾아보세요.', target: 'pay-top',
        apply: function (a, s) { s.screen = 'list'; }, print: ['메뉴 화면 오른쪽 위에 ‘결제하기 (1)’.', '오른쪽 위 ‘결제하기’를 누른다.'] },
      DP.countStep({ key: 'qty', next: 'list-ok', base: 1,
        say: '‘주문 목록’이에요. 장바구니와 같은 뜻이에요. 1잔이 맞으면 ‘다음’을 눌러요.',
        ask: '주문 목록이에요. 잔 수가 오늘의 과제와 같은지 보고 ‘다음’을 눌러요. ＋/− 버튼은 작아요.',
        onNext: function (s) { s.screen = 'where'; },
        print: ['‘주문 목록’: 메뉴, 작은 ‘− 1 +’, 총 금액.', '내용을 확인하고 ‘다음’을 누른다.'] }),
      { say: '이 기계는 결제 바로 앞에서 매장인지 물어요. ‘여기서 먹을게요’를 눌러요. 위아래 순서가 처음 기계와 반대예요.', ask: '드시고 갈지, 가져갈지 오늘의 과제를 보고 골라요.',
        target: where.target, choose: where.choose, set: where.set,
        apply: function (a, s) { s.screen = 'point'; },
        print: ['‘가지고 갈게요 / 여기서 먹을게요’ (처음 기계와 순서가 반대).', '‘여기서 먹을게요’를 누른다.'] },
      { say: '멤버십 적립을 물어요. 오늘은 왼쪽 ‘건너뛰기’를 눌러요.', ask: '멤버십 적립을 물어요. 연습에서는 적립하지 않아요.', target: 'point:no',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'point:yes' ? '연습에서는 전화번호를 넣지 않아요. ‘건너뛰기’를 눌러 주세요.' : null; },
        print: ['‘달빛 멤버십’ 건너뛰기 / 번호 입력하기.', '‘건너뛰기’를 누른다.'] },
      { say: '이번에는 카드가 아래쪽이에요. ‘신용카드’를 눌러요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['결제 수단: 간편결제 / 신용카드.', '‘신용카드’를 누른다.'] },
      { say: '연습에서는 ‘카드 넣기’ 버튼이 카드를 넣는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['카드 투입구 안내.', '카드를 넣는다 (연습: ‘카드 넣기’).'] },
      { say: '영수증이 필요한지 물어요. 오늘은 ‘안 받기’를 눌러요.', ask: '영수증을 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'done'; }, print: ['안 받기 / 영수증 받기.', '‘안 받기’를 누른다.'] },
      { say: '주문이 끝났어요. 카드를 챙겨요.', target: 'take', print: ['대기 번호 A-58.', '카드를 챙기고 번호가 뜨면 받으러 간다.'] },
    ],
    render: render,
  });
})();
