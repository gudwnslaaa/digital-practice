/* 배달 앱 주문 — 가상 앱 '배달모아' (결제 직전에서 멈춤) */
(function () {
  const PRICE = 9000, FEE = 2000;
  const CATS = [['korean', '🍚', '한식'], ['chinese', '🥟', '중식'], ['chicken', '🍗', '치킨'], ['pizza', '🍕', '피자'], ['snack', '🍢', '분식'], ['cafe', '🧁', '카페']];
  function total(s) { return PRICE * s.qty + FEE; }

  const req = DP.pick('req', { 'req:door': 'door', 'req:call': 'call', 'req:none': 'none' });
  const REQ = { door: '문 앞에 두고 벨 눌러 주세요', call: '도착하면 전화 주세요', none: '요청 없음' };

  function render(s, ui) {
    const top = ui.top('🛵 배달모아', s.screen === 'home' ? '📍 꽃길로 12' : '');
    if (s.screen === 'home') {
      let h = top + '<div class="k-body"><p class="k-title" style="text-align:left">무엇을 드시고 싶으세요?</p><div class="k-grid three">';
      CATS.forEach(function (c) { h += ui.btn('cat:' + c[0], '<span class="em">' + c[1] + '</span>' + c[2]); });
      return h + '</div><p class="k-note">음식 종류를 누르면 가게 목록이 나와요.</p></div>';
    }
    if (s.screen === 'list') {
      return top + '<div class="k-body">' + ui.btn('back', '← 뒤로', { cls: 'ghost', style: 'align-self:flex-start' }) +
        '<p class="k-title" style="text-align:left">🍚 한식 가게</p><div class="k-list">' +
        ui.btn('store:kal', '<b>할머니손칼국수</b><small>⭐ 4.8 · 배달 30~40분 · 배달비 2,000원</small>') +
        ui.btn('store:bap', '<b>정다운 백반집</b><small>⭐ 4.6 · 배달 40~50분 · 배달비 3,000원</small>') +
        ui.btn('store:soup', '<b>뜨끈 국밥</b><small>⭐ 4.7 · 배달 25~35분 · 배달비 2,500원</small>') + '</div></div>';
    }
    if (s.screen === 'store') {
      return top + '<div class="k-body">' + ui.btn('back', '← 뒤로', { cls: 'ghost', style: 'align-self:flex-start' }) +
        '<p class="k-title" style="text-align:left">할머니손칼국수</p><p class="k-text" style="text-align:left">최소 주문 9,000원 · 배달비 2,000원</p><div class="k-list">' +
        ui.btn('menu:kal', '<b>🍜 바지락 칼국수</b><small>' + ui.won(PRICE) + '</small>') +
        ui.btn('menu:sujebi', '<b>🥣 감자 수제비</b><small>' + ui.won(8500) + '</small>') +
        ui.btn('menu:mandu', '<b>🥟 김치 만두 (6개)</b><small>' + ui.won(6000) + '</small>') + '</div>' +
        (s.inCart ? '<div class="k-bottom">' + ui.btn('cart', '🧺 장바구니 보기 (' + s.qty + '개)', { cls: 'primary' }) + '</div>' : '') + '</div>';
    }
    if (s.screen === 'option') {
      return top + '<div class="k-body"><div class="k-icon">🍜</div><p class="k-title">바지락 칼국수</p><p class="k-text">' + ui.won(PRICE) + '</p>' +
        '<div class="k-line"><b>수량</b><span class="k-qty">' + ui.btn('qty:-', '−', { label: '하나 빼기' }) + '<b>' + s.qty + '</b>' + ui.btn('qty:+', '+', { label: '하나 더하기' }) + '</span></div>' +
        '<div class="k-bottom">' + ui.btn('add', '🧺 ' + ui.won(PRICE * s.qty) + ' 장바구니에 담기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'cart') {
      return top + '<div class="k-body"><p class="k-title">장바구니</p><div class="k-list">' +
        '<div class="k-line"><span>🍜 바지락 칼국수 × ' + s.qty + '</span><b>' + ui.won(PRICE * s.qty) + '</b></div>' +
        '<div class="k-line"><span>배달비</span><b>' + ui.won(FEE) + '</b></div></div>' +
        '<p class="k-total">합계 ' + ui.won(total(s)) + '</p><div class="k-bottom">' + ui.btn('checkout', '주문하러 가기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'checkout' || s.screen === 'stop') {
      const reqs = [['door', '문 앞에 두고 벨 눌러 주세요'], ['call', '도착하면 전화 주세요'], ['none', '요청 없음']];
      let h = top + '<div class="k-body k-scroll"><p class="k-title">주문하기</p>' +
        '<div class="k-sum"><p><b>📍 배달 주소</b></p><p>행복시 꽃길로 12, 101동 202호</p></div>';
      if (!s.addrOk) {
        h += '<p class="k-text">이 주소가 맞나요?</p><div class="k-grid">' + ui.btn('addr-change', '바꿀래요') + ui.btn('addr-ok', '✔ 맞아요', { cls: 'primary' }) + '</div>';
      } else {
        h += '<p class="k-text" style="color:#156b3b;font-weight:800">✔ 주소를 확인했어요</p><p class="k-text" style="text-align:left;font-weight:800">배달 기사님께 부탁할 말</p><div class="k-grid one">';
        reqs.forEach(function (r) { h += ui.btn('req:' + r[0], r[1], { cls: s.req === r[0] ? 'on' : '' }); });
        h += '</div>';
      }
      h += '<div class="k-sum"><p><span>💳 내는 방법</span><b>등록된 카드 (연습용)</b></p><p><span>음식값</span><span>' + ui.won(PRICE * s.qty) + '</span></p><p><span>배달비</span><span>' + ui.won(FEE) + '</span></p><p><b>내실 돈</b><b>' + ui.won(total(s)) + '</b></p></div>';
      if (s.screen === 'stop') {
        h += '<p class="k-note"><b>연습은 여기까지!</b><br>진짜 앱에서는 이 버튼을 누르면 바로 돈이 나가요. 금액과 주소를 꼭 다시 보고 누르세요.</p>';
      } else {
        h += ui.btn('pay', ui.won(total(s)) + ' 결제하기', { cls: 'primary big', disabled: !s.addrOk || !s.req });
      }
      return h + '</div>';
    }
    return top;
  }

  DP.register({
    id: 'delivery',
    title: '배달 앱 주문',
    place: '배달모아',
    emoji: '🛵',
    banner: '연습용 화면이에요. 진짜 주문·결제는 되지 않아요.',
    summary: '휴대폰 배달 앱으로 칼국수 2그릇을 주문해요. 주소를 확인하고, 결제 버튼 바로 앞에서 멈춰요.',
    level: '어려움',
    device: 'phone',
    theme: { brand: '#0f7a6c', ink: '#ffffff', soft: '#e2f4f1' },
    tips: [
      '배달 앱은 음식값에 ‘배달비’가 더 붙어요. 마지막 금액을 꼭 확인하세요.',
      '주소가 틀리면 음식이 다른 집으로 가요. 결제 전에 주소를 꼭 확인하세요.',
      '‘결제하기’를 누르면 바로 돈이 나가요. 연습에서는 그 직전에서 멈춰요.',
    ],
    missions: [
      { id: 'm1', title: '칼국수 2그릇', text: '바지락 칼국수 2그릇. 부탁 말은 ‘문 앞에 두고 벨 눌러 주세요’. 결제 버튼 바로 앞까지 가요.', qty: 2, req: 'door' },
      { id: 'm2', title: '칼국수 3그릇, 전화 부탁', text: '바지락 칼국수 3그릇. 부탁 말은 ‘도착하면 전화 주세요’. 결제 버튼 바로 앞까지 가요.', qty: 3, req: 'call' },
    ],
    check: [
      { key: 'qty', label: '그릇 수', show: function (v) { return v + '그릇'; } },
      { key: 'req', label: '부탁 말', show: function (v) { return REQ[v] || '안 고름'; } },
    ],
    init: function () { return { screen: 'home', qty: 1, inCart: false, addrOk: false, req: null }; },
    steps: [
      { say: '휴대폰 배달 앱이에요. 칼국수를 시키려고 해요. 음식 종류 중 ‘한식’을 눌러요.', target: 'cat:korean',
        apply: function (a, s) { s.screen = 'list'; },
        wrong: function (a) { return a.indexOf('cat:') === 0 ? '칼국수는 ‘한식’에 있어요. ‘한식’을 눌러요.' : null; },
        print: ['음식 종류 칸(한식·중식·치킨·피자·분식·카페).', '‘한식’을 누른다.'] },
      { say: '한식 가게 목록이에요. ‘할머니손칼국수’를 눌러요.', target: 'store:kal',
        apply: function (a, s) { s.screen = 'store'; },
        wrong: function (a) { return a === 'back' ? '앞 화면으로 돌아가는 버튼이에요. 이번에는 ‘할머니손칼국수’를 눌러요.' : null; },
        print: ['가게 이름, 별점, 배달 시간, 배달비가 적힌 목록.', '‘할머니손칼국수’를 누른다.'] },
      { say: '가게 메뉴예요. ‘바지락 칼국수’를 눌러요.', target: 'menu:kal',
        apply: function (a, s) { s.screen = 'option'; },
        wrong: function (a) { return a.indexOf('menu:') === 0 ? '오늘은 ‘바지락 칼국수’를 시켜 볼게요.' : null; },
        print: ['메뉴 목록과 값. 위에 최소 주문 금액·배달비.', '‘바지락 칼국수’를 누른다.'] },
      Object.assign(DP.countStep({ key: 'qty', next: 'add', base: 1,
        say: function (s) { return s.qty < 2 ? '두 그릇을 시킬 거예요. 수량 옆 ‘+’를 한 번 눌러 2로 만들어요.' : '2그릇이 됐어요. 아래 ‘장바구니에 담기’를 눌러요.'; },
        ask: '그릇 수를 미션대로 맞추고 ‘장바구니에 담기’를 눌러요.',
        onNext: function (s) { s.inCart = true; s.screen = 'store'; } }), {
        print: function (s) { return s.qty < 2 ? ['메뉴 사진과 수량 − 1 +.', '‘+’를 눌러 2그릇으로 만든다.'] : ['수량 2, 아래 ‘18,000원 장바구니에 담기’.', '‘장바구니에 담기’를 누른다.']; } }),
      { say: '가게 화면 아래에 ‘장바구니 보기’가 생겼어요. 눌러 보세요.', target: 'cart',
        apply: function (a, s) { s.screen = 'cart'; }, print: ['가게 메뉴 화면, 맨 아래 ‘장바구니 보기(2개)’.', '‘장바구니 보기’를 누른다.'] },
      { say: '음식값에 배달비 2,000원이 더해졌어요. ‘주문하러 가기’를 눌러요.', target: 'checkout',
        apply: function (a, s) { s.screen = 'checkout'; }, print: ['담은 음식, 배달비, 합계 20,000원.', '배달비가 붙은 것을 확인하고 ‘주문하러 가기’를 누른다.'] },
      { say: '배달 주소를 꼭 확인해요. 주소가 맞으면 ‘맞아요’를 눌러요.', target: 'addr-ok',
        apply: function (a, s) { s.addrOk = true; },
        wrong: function (a) { return a === 'addr-change' ? '주소가 틀렸을 땐 ‘바꿀래요’를 눌러 고쳐요. 연습에서는 주소가 맞으니 ‘맞아요’를 눌러요.' : null; },
        print: ['배달 주소와 ‘이 주소가 맞나요? 바꿀래요 / 맞아요’.', '주소를 소리 내어 읽고, 맞으면 ‘맞아요’를 누른다.'] },
      { say: '배달 기사님께 부탁할 말을 골라요. ‘문 앞에 두고 벨 눌러 주세요’를 눌러요.', ask: '배달 기사님께 부탁할 말을 미션대로 골라요.',
        target: req.target, choose: req.choose, set: req.set,
        print: ['부탁할 말 세 가지.', '원하는 것을 하나 누른다 (예: 문 앞에 두고 벨).'] },
      { say: '맨 아래 금액을 확인해요. 진짜 앱이라면 이제 ‘결제하기’를 눌러요. 연습에서는 눌러도 돈이 나가지 않아요.', target: 'pay',
        apply: function (a, s) { s.screen = 'stop'; },
        print: ['내는 방법(카드), 음식값·배달비·내실 돈, 맨 아래 ‘20,000원 결제하기’.', '연습은 여기서 멈춘다. 실제로는 금액·주소를 다시 보고 누른다.'] },
    ],
    render: render,
  });
})();
