/* 은행 ATM — 가상 은행 '누리은행' (모든 숫자는 가짜) */
(function () {
  const PIN = '1234';
  const BALANCE = 1234560;
  const AMOUNTS = [10000, 30000, 50000, 100000, 200000];

  const amount = DP.pick('amount', { 'amt:10000': 10000, 'amt:30000': 30000, 'amt:50000': 50000, 'amt:100000': 100000, 'amt:200000': 200000 });
  const receipt = DP.pick('receipt', { 'receipt:yes': true, 'receipt:no': false });
  function man(n) { return (n / 10000) + '만 원'; }

  function render(s, ui) {
    const top = ui.top('🏦 누리은행 ATM', '연습용');
    if (s.screen === 'menu' || s.screen === 'menu2') {
      return top + '<div class="k-body"><p class="k-title">' + (s.screen === 'menu' ? '원하시는 거래를 고르세요' : '이어서 할 거래를 고르세요') + '</p><div class="k-grid">' +
        ui.btn('menu:withdraw', '<span class="em">💵</span>돈 찾기<small>출금</small>', { cls: 'big' }) +
        ui.btn('menu:deposit', '<span class="em">📥</span>돈 넣기<small>입금</small>', { cls: 'big' }) +
        ui.btn('menu:balance', '<span class="em">🔎</span>남은 돈 보기<small>잔액 조회</small>', { cls: 'big' }) +
        ui.btn('menu:transfer', '<span class="em">↗️</span>돈 보내기<small>이체</small>', { cls: 'big' }) + '</div>' +
        (s.screen === 'menu2' ? '<div class="k-bottom">' + ui.btn('end', '거래 끝내기') + '</div>' : '') + '</div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳➡️</div><p class="k-title">카드나 통장을 넣어 주세요</p>' +
        '<p class="k-text">카드는 그림에 그려진 방향대로 넣어요.</p><p class="k-note">연습에서는 아래 버튼이 카드를 넣는 것과 같아요.</p>' +
        ui.btn('insert-card', '카드 넣기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'pin') {
      const shown = '●'.repeat(s.pin.length) + '_'.repeat(4 - s.pin.length);
      return top + '<div class="k-body"><p class="k-title">비밀번호 4자리를 눌러 주세요</p>' +
        '<p class="k-note">연습용 비밀번호: <b>1 2 3 4</b><br>진짜 비밀번호는 아무에게도 알려 주지 마세요.</p>' +
        '<div class="k-display" aria-label="입력한 비밀번호 ' + s.pin.length + '자리">' + shown + '</div>' + ui.keypad({ ok: 'pin-ok' }) + '</div>';
    }
    if (s.screen === 'balance') {
      return top + '<div class="k-body"><p class="k-title">남은 돈 (잔액)</p><div class="k-ticket"><p class="k-text">누리은행 123-****-5678</p><div class="num" style="font-size:2.2rem">' + ui.won(BALANCE) + '</div></div>' +
        '<p class="k-note">연습용 가짜 숫자예요.</p><div class="k-bottom">' + ui.btn('end', '거래 끝내기') + ui.btn('continue', '다른 거래 하기', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'amount') {
      let h = top + '<div class="k-body"><p class="k-title">얼마를 찾으시겠어요?</p><div class="k-grid">';
      AMOUNTS.forEach(function (a) { h += ui.btn('amt:' + a, (a / 10000) + '만 원', { cls: 'big' }); });
      h += ui.btn('amt:other', '다른 금액', { cls: 'big ghost' });
      return h + '</div><div class="k-bottom">' + ui.btn('cancel', '취소') + '</div></div>';
    }
    if (s.screen === 'amount-ok') {
      return top + '<div class="k-body"><p class="k-title">찾을 돈을 확인하세요</p><div class="k-sum">' +
        '<p><span>찾을 돈</span><b>' + ui.won(s.amount) + '</b></p><p><span>수수료 (돈 찾는 값)</span><b>0원</b></p>' +
        '<p><span>찾은 뒤 남는 돈</span><b>' + ui.won(BALANCE - s.amount) + '</b></p></div>' +
        '<div class="k-bottom">' + ui.btn('amt-fix', '고치기') + ui.btn('amt-ok', '확인', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'receipt') {
      return top + '<div class="k-body"><p class="k-title">거래 내용을 종이(명세표)로 받으시겠어요?</p><div class="k-grid">' +
        ui.btn('receipt:yes', '<span class="em">🧾</span>받을게요', { cls: 'big' }) +
        ui.btn('receipt:no', '<span class="em">🙅</span>안 받을게요', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'take-card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬅️</div><p class="k-title">카드를 먼저 받으세요</p>' +
        '<p class="k-text">카드를 뽑아야 돈이 나와요.</p>' + ui.btn('take-card', '카드 받기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💵💵</div><p class="k-title">돈이 나왔어요</p>' +
      '<p class="k-text">' + man(s.amount || 100000) + '을 꺼내서 세어 보세요.' + (s.receipt ? '<br>명세표도 함께 나왔어요.' : '') + '</p>' + ui.btn('take-cash', '돈 꺼내기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'atm',
    title: '은행 ATM',
    place: '누리은행',
    banner: '연습용 화면이에요. 진짜 돈이 오가지 않아요.',
    emoji: '🏦',
    summary: '은행 현금인출기에서 남은 돈을 확인하고 10만 원을 찾아요. 숫자는 모두 가짜예요.',
    level: '보통',
    device: 'kiosk',
    theme: { brand: '#1f4e9c', ink: '#ffffff', soft: '#e7eefa' },
    tips: [
      '비밀번호를 누를 때는 손으로 가리고 누르세요. 다른 사람에게 절대 알려 주지 마세요.',
      '돈을 찾은 뒤에는 카드를 꼭 챙기세요. 카드를 먼저 받아야 돈이 나오는 기계가 많아요.',
      '모르는 사람이 도와주겠다며 다가오면 거절하고 은행 직원을 부르세요.',
    ],
    timer: 60,
    missions: [
      { id: 'm1', title: '10만 원 찾기', text: '남은 돈을 먼저 보고, 10만 원을 찾아요. 명세표(거래 내용 종이)는 받지 않아요.', amount: 100000, receipt: false },
      { id: 'm2', title: '5만 원 찾고 명세표 받기', text: '남은 돈을 먼저 보고, 5만 원을 찾아요. 명세표는 받아요.', amount: 50000, receipt: true },
    ],
    check: [
      { key: 'amount', label: '찾은 돈', show: function (v) { return v ? man(v) : '안 고름'; } },
      { key: 'receipt', label: '명세표', show: function (v) { return v ? '받음' : '안 받음'; } },
    ],
    init: function () { return { screen: 'menu', pin: '', amount: null, receipt: null }; },
    steps: [
      { say: '은행 현금인출기(ATM) 첫 화면이에요. 먼저 남은 돈을 볼게요. ‘남은 돈 보기’를 눌러요.', ask: '먼저 남은 돈(잔액)을 봐요.', target: 'menu:balance',
        apply: function (a, s) { s.screen = 'card'; },
        wrong: function (a) { return a.indexOf('menu:') === 0 ? '그 거래는 나중에 해요. 먼저 ‘남은 돈 보기(잔액 조회)’를 눌러요.' : null; },
        print: ['거래 고르기: 돈 찾기 / 돈 넣기 / 남은 돈 보기 / 돈 보내기.', '‘남은 돈 보기(잔액 조회)’를 누른다.'] },
      { say: '카드를 넣으라고 해요. 연습에서는 ‘카드 넣기’를 눌러요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'pin'; }, print: ['카드나 통장을 넣으라는 그림.', '카드를 그림 방향대로 넣는다 (연습: ‘카드 넣기’).'] },
      DP.keyStep('pin', PIN, '비밀번호 4자리를 눌러요. 연습용 비밀번호는 <b>1 2 3 4</b>예요.',
        ['숫자판과 ●로 가려지는 입력 칸. 노란 칸에 연습용 비밀번호 1234.', '1·2·3·4를 차례로 누른다. 진짜 기계에서는 손으로 가리고 누른다.']),
      { say: '4자리를 다 눌렀어요. ‘확인’을 눌러요.', target: 'pin-ok',
        apply: function (a, s) { s.screen = 'balance'; }, print: ['입력 칸이 ●●●●로 채워져요.', '‘확인’을 누른다.'] },
      { say: '남은 돈이 보여요. 이어서 돈을 찾을 거예요. ‘다른 거래 하기’를 눌러요.', ask: '남은 돈을 봤어요. 이어서 돈을 찾으려면 어떤 버튼일까요?', target: 'continue',
        apply: function (a, s) { s.screen = 'menu2'; },
        wrong: function (a) { return a === 'end' ? '‘거래 끝내기’를 누르면 카드가 나와요. 오늘은 돈도 찾아 볼게요. ‘다른 거래 하기’를 눌러요.' : null; },
        print: ['잔액(연습용 1,234,560원).', '‘다른 거래 하기’를 누른다. (끝내려면 ‘거래 끝내기’)'] },
      { say: '이번에는 ‘돈 찾기’를 눌러요.', ask: '이어서 돈을 찾아요.', target: 'menu:withdraw',
        apply: function (a, s) { s.screen = 'amount'; }, print: ['다시 거래 고르기 화면.', '‘돈 찾기(출금)’를 누른다.'] },
      { say: '찾을 돈을 골라요. ‘10만 원’을 눌러요.', ask: '찾을 돈을 과제대로 골라요.',
        target: amount.target, choose: amount.choose, set: amount.set,
        apply: function (a, s) { s.screen = 'amount-ok'; },
        wrong: function (a) { return a === 'amt:other' ? '‘다른 금액’은 원하는 금액을 숫자로 넣을 때 써요. 오늘은 버튼에 있는 금액을 골라요.' : null; },
        print: ['1만·3만·5만·10만·20만 원, 다른 금액.', '‘10만 원’을 누른다.'] },
      { say: '찾을 돈과 수수료(돈 찾는 값)를 확인해요. 맞으면 ‘확인’을 눌러요.', ask: '찾을 돈과 수수료를 확인하고 ‘확인’을 눌러요.', target: 'amt-ok',
        wrong: function (a) { return a === 'amt-fix' ? '‘고치기’는 금액을 다시 고를 때 눌러요. 금액이 맞으면 ‘확인’을 눌러요.' : null; },
        apply: function (a, s) { s.screen = 'receipt'; }, print: ['찾을 돈, 수수료, 찾은 뒤 남는 돈.', '금액을 확인하고 ‘확인’을 누른다.'] },
      { say: '거래 내용을 종이로 받을지 물어요. 오늘은 ‘안 받을게요’를 눌러요.', ask: '명세표(거래 내용 종이)를 받을지 오늘의 과제를 보고 골라요.',
        target: receipt.target, choose: receipt.choose, set: receipt.set,
        apply: function (a, s) { s.screen = 'take-card'; },
        print: ['명세표(거래 내용 종이) 받을지 묻는 화면.', '필요하면 ‘받을게요’, 아니면 ‘안 받을게요’.'] },
      { say: '카드가 먼저 나왔어요. ‘카드 받기’를 눌러요.', target: 'take-card',
        apply: function (a, s) { s.screen = 'cash'; }, print: ['카드를 먼저 받으라는 안내.', '카드를 뽑는다. 그래야 돈이 나온다.'] },
      { say: '돈이 나왔어요. ‘돈 꺼내기’를 누르고, 받은 돈을 세어 봐요.', target: 'take-cash',
        print: ['돈 나오는 곳 그림.', '돈을 꺼내 센다. 카드와 돈을 모두 챙겼는지 확인한다.'] },
    ],
    render: render,
  });
})();
