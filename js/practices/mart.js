/* 마트 셀프 계산대 — 가상 가게 '솔빛마트'
 * 바코드 찍기(연습 버튼) → 무게 상품(채소·과일)은 저울 옆 번호표를 보고 번호로 찾기 → 결제하기
 * → 봉투 몇 장 → 할인 쿠폰 건너뛰기 → 카드 → 영수증
 */
(function () {
  const GOODS = {
    milk: { name: '우유 900mL', price: 2980, em: '🥛' },
    ramen: { name: '라면 5개 묶음', price: 4480, em: '🍜' },
    tofu: { name: '두부 한 모', price: 1680, em: '🧈' },
  };
  const PRODUCE = {
    5012: { name: '양파', unit: '1봉', price: 2400, em: '🧅' },
    3104: { name: '사과', unit: '0.9kg', price: 5850, em: '🍎' },
    5020: { name: '대파', unit: '1단', price: 2900, em: '🥬' },
    3110: { name: '바나나', unit: '1.2kg', price: 3960, em: '🍌' },
  };
  const BAG = 100;
  function produce(s) { return PRODUCE[s.code] || null; }
  function total(s) {
    return (s.scanned ? GOODS[s.scanned].price : 0) + (s.added && produce(s) ? produce(s).price : 0) + s.bags * BAG;
  }
  const scan = DP.pick('scanned', { 'scan:milk': 'milk', 'scan:ramen': 'ramen', 'scan:tofu': 'tofu' });
  const receipt = DP.pick('receipt', { 'rc:yes': true, 'rc:no': false });

  function list(s, ui) {
    let h = '<div class="k-list">';
    if (s.scanned) h += '<div class="k-line"><span>' + GOODS[s.scanned].em + ' ' + GOODS[s.scanned].name + '</span><b>' + ui.won(GOODS[s.scanned].price) + '</b></div>';
    if (s.added && produce(s)) h += '<div class="k-line"><span>' + produce(s).em + ' ' + produce(s).name + ' ' + produce(s).unit + '</span><b>' + ui.won(produce(s).price) + '</b></div>';
    if (s.bags) h += '<div class="k-line"><span>봉투 × ' + s.bags + '</span><b>' + ui.won(s.bags * BAG) + '</b></div>';
    if (!s.scanned && !s.added) h += '<p class="k-text">아직 찍은 물건이 없어요.</p>';
    return h + '</div>';
  }

  function render(s, ui) {
    const top = ui.top('🛒 솔빛마트 셀프 계산대', '');
    if (s.screen === 'start') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🛒</div><p class="k-title">셀프 계산대</p>' +
        '<p class="k-text">물건을 직접 찍고 계산해요.</p>' + ui.btn('start', '계산 시작', { cls: 'primary big' }) +
        ui.btn('staff', '직원 부르기') + '</div>';
    }
    if (s.screen === 'scan') {
      let h = top + '<div class="k-body"><p class="k-title">물건의 바코드를 찍어 주세요</p>' +
        '<p class="k-note">진짜 계산대에서는 물건 뒤의 줄무늬(바코드)를 빨간 불빛에 대요. 연습에서는 아래 물건 버튼을 누르면 찍은 것으로 해요.</p>' +
        '<p class="k-text" style="text-align:left"><b>바구니 속 물건</b></p><div class="k-grid three">';
      Object.keys(GOODS).forEach(function (k) {
        h += ui.btn('scan:' + k, '<span class="em">' + GOODS[k].em + '</span>' + GOODS[k].name + '<small>바코드 찍기</small>', { disabled: !!s.scanned });
      });
      h += '</div>' + list(s, ui) + '<div class="k-bottom">' +
        ui.btn('produce', '무게 상품 (채소·과일)', { disabled: !s.scanned }) + ui.btn('pay-start', '결제하기 ' + ui.won(total(s)), { cls: 'primary', disabled: !s.added }) + '</div></div>';
      return h;
    }
    if (s.screen === 'produce') {
      let sign = '<div class="k-sum"><p><b>저울 옆 번호표</b></p>';
      Object.keys(PRODUCE).forEach(function (c) { sign += '<p><span>' + PRODUCE[c].em + ' ' + PRODUCE[c].name + '</span><b>' + c + '</b></p>'; });
      sign += '</div>';
      return top + '<div class="k-body"><p class="k-title">무게 상품 번호를 눌러 주세요</p>' + sign +
        '<div class="k-display" aria-label="입력한 번호">' + ((s.code || '') + '____').slice(0, 4) + '</div>' + ui.keypad({ ok: 'code-ok' }) + '</div>';
    }
    if (s.screen === 'weigh') {
      const p = produce(s);
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">' + p.em + '</div><p class="k-title">' + p.name + ' — 저울에 올려 주세요</p>' +
        '<div class="k-sum"><p><span>무게·수량</span><b>' + p.unit + '</b></p><p><span>값</span><b>' + ui.won(p.price) + '</b></p></div>' +
        '<p class="k-note">연습에서는 아래 버튼이 저울에 올리는 것과 같아요.</p>' +
        '<div class="k-bottom">' + ui.btn('weigh-back', '번호 다시 넣기') + ui.btn('weigh-ok', '저울에 올리고 담기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'bag') {
      return top + '<div class="k-body"><p class="k-title">봉투가 필요하세요?</p><p class="k-text">한 장에 ' + ui.won(BAG) + '이에요. 필요 없으면 0장으로 두세요.</p>' +
        '<div class="k-line"><b>봉투</b>' + ui.qty('bags', s.bags, '봉투', false) + '</div>' + list(s, ui) +
        '<p class="k-total">합계 ' + ui.won(total(s)) + '</p><div class="k-bottom">' + ui.btn('bag-ok', '다음', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'coupon') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">할인 쿠폰이나 멤버십이 있으세요?</p>' +
        '<p class="k-text">휴대폰 쿠폰 바코드를 찍으면 할인돼요.</p><div class="k-grid one">' +
        ui.btn('coupon:scan', '쿠폰 바코드 찍기', { cls: 'primary big' }) + ui.btn('coupon:skip', '건너뛰기') + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">결제 방법</p><p class="k-total" style="text-align:center">' + ui.won(total(s)) + '</p><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>신용·체크카드', { cls: 'big' }) + ui.btn('pay:simple', '<span class="em">📱</span>간편결제', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳</div><p class="k-title">카드를 단말기에 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'receipt') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">영수증을 출력할까요?</p><div class="k-grid">' +
        ui.btn('rc:yes', '출력', { cls: 'big' }) + ui.btn('rc:no', '출력 안 함', { cls: 'big' }) + '</div></div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">계산이 끝났어요</p>' +
      '<p class="k-text">카드를 뽑고, 물건' + (s.bags ? '·봉투' : '') + (s.receipt ? '·영수증' : '') + '을 챙기세요.</p>' +
      ui.btn('take', '물건과 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'mart',
    title: '마트 셀프 계산대',
    place: '솔빛마트',
    summary: '마트 셀프 계산대에서 바코드를 찍고, 채소는 번호로 찾아 무게를 달아요. 봉투·쿠폰·영수증 물음도 지나가요.',
    level: '보통',
    device: 'kiosk',
    timer: 120,
    theme: { brand: '#2f6b2a', ink: '#ffffff', soft: '#e7f2e5' },
    tips: [
      '바코드가 안 찍히면 물건을 천천히 돌려 줄무늬가 불빛에 닿게 해 보세요. 그래도 안 되면 ‘직원 부르기’.',
      '채소·과일처럼 바코드가 없는 물건은 저울 옆 번호표에서 번호를 찾아 눌러요.',
      '쿠폰이 없으면 ‘건너뛰기’, 봉투가 필요 없으면 0장으로 두면 돼요.',
    ],
    missions: [
      { id: 'm1', title: '우유와 양파', text: '우유 1개(바코드)와 양파 1봉(무게 상품)을 계산해요. 봉투 1장, 쿠폰은 건너뛰고, 영수증은 받지 않아요.',
        scanned: 'milk', code: '5012', bags: 1, receipt: false },
      { id: 'm2', title: '두부와 사과', text: '두부 1모(바코드)와 사과(무게 상품)를 계산해요. 봉투는 필요 없고(0장), 쿠폰은 건너뛰고, 영수증은 받아요.',
        scanned: 'tofu', code: '3104', bags: 0, receipt: true },
    ],
    check: [
      { key: 'scanned', label: '바코드로 찍은 물건', show: function (v) { return v ? GOODS[v].name : '안 찍음'; } },
      { key: 'code', label: '무게 상품', show: function (v) { return PRODUCE[v] ? PRODUCE[v].name + '(' + v + ')' : '안 고름'; } },
      { key: 'bags', label: '봉투', show: function (v) { return v + '장'; } },
      { key: 'receipt', label: '영수증', show: function (v) { return v ? '출력' : '출력 안 함'; } },
    ],
    init: function () { return { screen: 'start', scanned: null, code: '', added: false, bags: 0, receipt: null }; },
    steps: [
      { say: '마트 셀프 계산대예요. ‘계산 시작’을 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'scan'; },
        wrong: function (a) { return a === 'staff' ? '‘직원 부르기’는 막힐 때 써요. 오늘은 혼자 해 볼게요. ‘계산 시작’을 눌러요.' : null; },
        print: ['‘계산 시작’과 ‘직원 부르기’.', '‘계산 시작’을 누른다.'] },
      { say: '바코드를 찍을 차례예요. 연습에서는 ‘우유’ 버튼을 누르면 찍은 것으로 해요.', ask: '과제에 나온 물건 바코드를 찍어요. 연습에서는 물건 버튼을 눌러요.',
        target: scan.target, choose: scan.choose, set: scan.set,
        print: ['바구니 속 물건(우유·라면·두부)과 찍은 목록.', '우유를 찍는다 (연습: ‘우유’ 버튼). 목록에 우유가 생긴다.'] },
      { say: '양파는 바코드가 없어요. 아래 ‘무게 상품 (채소·과일)’을 눌러요.', ask: '채소는 바코드가 없어요. 무게 상품 버튼을 찾아 눌러요.', target: 'produce',
        apply: function (a, s) { s.screen = 'produce'; },
        wrong: function (a) { return a === 'pay-start' ? '아직 양파를 안 담았어요. 먼저 ‘무게 상품’을 눌러요.' : null; },
        print: ['아래 ‘무게 상품(채소·과일)’과 ‘결제하기’.', '‘무게 상품’을 누른다.'] },
      DP.keyStep('code', function (s) { return s.m.code; },
        '저울 옆 번호표에서 양파 번호를 찾아요. 양파는 <b>5 0 1 2</b>예요. 차례로 눌러요.',
        ['저울 옆 번호표(양파 5012·사과 3104·대파 5020·바나나 3110)와 숫자판.', '양파 번호 5·0·1·2를 차례로 누른다. 틀리면 ‘지우기’.'],
        '번호표에서 과제에 나온 채소·과일 번호를 찾아 차례로 눌러요.'),
      { say: '번호를 다 넣었어요. ‘확인’을 눌러요.', ask: '번호를 다 넣었으면 확인해요.', target: 'code-ok',
        apply: function (a, s) { s.screen = 'weigh'; }, print: ['입력 칸에 5012.', '‘확인’을 누른다.'] },
      { say: '양파 1봉이 나왔어요. 연습에서는 ‘저울에 올리고 담기’를 눌러요.', ask: '맞는 물건이면 저울에 올리고 담아요.', target: 'weigh-ok',
        apply: function (a, s) { s.added = true; s.screen = 'scan'; },
        wrong: function (a) { return a === 'weigh-back' ? '번호를 잘못 넣었을 때 쓰는 버튼이에요. 맞으면 ‘저울에 올리고 담기’를 눌러요.' : null; },
        print: ['찾은 물건 이름·무게·값.', '저울에 올리고 ‘저울에 올리고 담기’를 누른다.'] },
      { say: '다 담았어요. 오른쪽 아래 ‘결제하기’를 눌러요.', ask: '물건을 다 찍었으면 결제하러 가요.', target: 'pay-start',
        apply: function (a, s) { s.screen = 'bag'; }, print: ['목록에 우유·양파, ‘결제하기’.', '‘결제하기’를 누른다.'] },
      DP.countStep({ key: 'bags', next: 'bag-ok', base: 0, min: 0, max: 5,
        say: function (s) { return s.bags < 1 ? '봉투가 1장 필요해요. 봉투 줄의 ‘+’를 한 번 눌러요.' : '봉투 1장이 됐어요. ‘다음’을 눌러요.'; },
        ask: '봉투가 몇 장 필요한지 과제대로 맞추고 ‘다음’을 눌러요.',
        onNext: function (s) { s.screen = 'coupon'; },
        print: ['‘봉투가 필요하세요?’ 봉투 − 0 +, 합계.', '‘+’를 눌러 1장으로 만들고 ‘다음’.'] }),
      { say: '할인 쿠폰을 물어요. 쿠폰이 없으니 ‘건너뛰기’를 눌러요.', ask: '할인 쿠폰을 물어요. 연습에서는 건너뛰어요.', target: 'coupon:skip',
        apply: function (a, s) { s.screen = 'pay'; },
        wrong: function (a) { return a === 'coupon:scan' ? '오늘은 쿠폰이 없어요. 아래 ‘건너뛰기’를 눌러요.' : null; },
        print: ['큰 ‘쿠폰 바코드 찍기’와 ‘건너뛰기’.', '쿠폰이 없으면 ‘건너뛰기’를 누른다.'] },
      { say: '카드로 낼게요. ‘신용·체크카드’를 눌러요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['신용·체크카드 / 간편결제.', '‘신용·체크카드’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '영수증을 물어요. 오늘은 ‘출력 안 함’을 눌러요.', ask: '영수증을 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'done'; }, print: ['출력 / 출력 안 함.', '‘출력 안 함’을 누른다.'] },
      { say: '계산이 끝났어요. 카드를 뽑고 물건을 챙겨요.', target: 'take', print: ['계산 끝.', '카드를 뽑고 물건·봉투를 챙긴다.'] },
    ],
    render: render,
  });
})();
