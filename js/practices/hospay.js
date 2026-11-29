/* 병원 무인 수납기 — 가상 병원 '새봄내과의원' (진료가 끝난 뒤 진료비 내기)
 * 접수번호(번호표의 연습용 번호) 입력 → 진료비 확인 → 처방전 출력 묻기 → 카드 결제
 */
(function () {
  const BILLS = {
    12: { name: '김순자', dept: '내과', items: [['진찰료', 3600], ['검사료', 1200]], self: 4800 },
    27: { name: '박영호', dept: '내과', items: [['진찰료', 3600], ['주사료', 2700]], self: 6300 },
  };
  function bill(s) { return BILLS[s.ticket] || BILLS[12]; }
  const presc = DP.pick('presc', { 'presc:yes': true, 'presc:no': false });

  function render(s, ui) {
    const top = ui.top('🌱 새봄내과의원 수납', '');
    if (s.screen === 'start') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🏥</div><p class="k-title">무인 수납기</p><div class="k-grid one">' +
        ui.btn('menu:reception', '<span class="em">📝</span>진료 접수', { cls: 'big' }) +
        ui.btn('menu:pay', '<span class="em">💳</span>진료비 수납', { cls: 'primary big' }) +
        ui.btn('menu:paper', '<span class="em">📄</span>서류 발급', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'how') {
      return top + '<div class="k-body"><p class="k-title">어떻게 찾을까요?</p><div class="k-grid one">' +
        ui.btn('by:ticket', '접수번호로 찾기<small>접수할 때 받은 번호표의 번호</small>', { cls: 'big' }) +
        ui.btn('by:id', '주민등록번호로 찾기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'ticket') {
      return top + '<div class="k-body"><p class="k-title">접수번호를 눌러 주세요</p>' +
        '<p class="k-note">연습용 번호표: <b>' + s.m.ticket + '번</b><br>진짜 내 번호는 번호표에 적혀 있어요.</p>' +
        '<div class="k-display" aria-label="입력한 접수번호">' + ((s.ticket || '') + '__').slice(0, 2) + '</div>' + ui.keypad({ ok: 'ticket-ok' }) + '</div>';
    }
    if (s.screen === 'bill') {
      const b = bill(s);
      let h = top + '<div class="k-body"><p class="k-title">진료비를 확인하세요</p><div class="k-sum">' +
        '<p><span>환자</span><b>' + b.name + ' 님 (' + b.dept + ')</b></p>';
      b.items.forEach(function (it) { h += '<p><span>' + it[0] + '</span><span>' + ui.won(it[1]) + '</span></p>'; });
      return h + '<p><b>내실 돈 (본인 부담금)</b><b>' + ui.won(b.self) + '</b></p></div>' +
        '<p class="k-note">이름이 내 이름과 같은지 꼭 보세요. 연습용 이름·금액이에요.</p>' +
        '<div class="k-bottom">' + ui.btn('bill-back', '이전') + ui.btn('bill-ok', '확인', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'presc') {
      return top + '<div class="k-body" style="justify-content:center"><p class="k-title">처방전을 출력할까요?</p>' +
        '<p class="k-text">처방전은 약국에 내는 종이예요. 약을 받으려면 필요해요.</p><div class="k-grid">' +
        ui.btn('presc:yes', '<span class="em">📄</span>출력', { cls: 'big' }) + ui.btn('presc:no', '출력 안 함', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">결제 방법을 고르세요</p><p class="k-total" style="text-align:center">' + ui.won(bill(s).self) + '</p><div class="k-grid one">' +
        ui.btn('pay:card', '<span class="em">💳</span>카드', { cls: 'big' }) + ui.btn('pay:cash', '현금 (창구에서 내기)', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">수납이 끝났어요</p>' +
      '<p class="k-text">카드와 영수증' + (s.presc ? ', 처방전' : '') + '을 챙기세요.' + (s.presc ? '<br>처방전은 약국에 내요.' : '') + '</p>' +
      ui.btn('take', '카드와 종이 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'hospay',
    title: '병원 무인 수납기',
    place: '새봄내과의원',
    summary: '진료가 끝난 뒤 무인 수납기에서 진료비를 내요. 접수번호를 넣고, 진료비를 확인하고, 처방전 출력도 골라요.',
    level: '쉬움',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#1f6b5b', ink: '#ffffff', soft: '#e3f2ee' },
    tips: [
      '접수할 때 받은 번호표를 버리지 마세요. 수납할 때 그 번호를 넣어요.',
      '진료비 화면에서 이름이 내 이름인지 꼭 확인하세요.',
      '약을 받아야 하면 처방전을 꼭 출력해 약국에 내요.',
    ],
    missions: [
      { id: 'm1', title: '12번 수납, 처방전 받기', text: '접수번호 12번으로 진료비를 내요. 약을 받아야 하니 처방전을 출력하고, 카드로 내요.', ticket: '12', presc: true },
      { id: 'm2', title: '27번 수납, 처방전 없음', text: '접수번호 27번으로 진료비를 내요. 오늘은 약이 없어서 처방전은 출력하지 않아요. 카드로 내요.', ticket: '27', presc: false },
    ],
    check: [
      { key: 'ticket', label: '접수번호', show: function (v) { return v ? v + '번' : '안 넣음'; } },
      { key: 'presc', label: '처방전', show: function (v) { return v ? '출력' : '출력 안 함'; } },
    ],
    init: function () { return { screen: 'start', ticket: '', presc: null }; },
    steps: [
      { say: '진료가 끝나서 돈을 낼 차례예요. ‘진료비 수납’을 눌러요.', ask: '진료가 끝났어요. 돈을 내는 메뉴를 찾아요.', target: 'menu:pay',
        apply: function (a, s) { s.screen = 'how'; },
        wrong: function (a) { return a === 'menu:reception' ? '‘진료 접수’는 진료 전에 써요. 진료가 끝났으니 ‘진료비 수납’을 눌러요.' : null; },
        print: ['진료 접수 / 진료비 수납 / 서류 발급.', '‘진료비 수납’을 누른다.'] },
      { say: '번호표에 적힌 접수번호로 찾을게요. ‘접수번호로 찾기’를 눌러요.', ask: '번호표의 번호로 찾아요.', target: 'by:ticket',
        apply: function (a, s) { s.screen = 'ticket'; },
        wrong: function (a) { return a === 'by:id' ? '주민등록번호로도 찾을 수 있지만, 연습에서는 번호표로 찾아요.' : null; },
        print: ['접수번호로 찾기 / 주민등록번호로 찾기.', '‘접수번호로 찾기’를 누른다.'] },
      DP.keyStep('ticket', function (s) { return s.m.ticket; },
        '노란 칸의 연습용 번호표는 <b>1 2</b>번이에요. 차례로 눌러요.',
        ['숫자판과 연습용 번호표(12번).', '1·2를 차례로 누른다. 틀리면 ‘지우기’.'],
        '노란 칸의 연습용 번호표 번호를 차례로 눌러요.'),
      { say: '번호를 다 넣었어요. ‘확인’을 눌러요.', ask: '번호를 다 넣었으면 확인해요.', target: 'ticket-ok',
        apply: function (a, s) { s.screen = 'bill'; }, print: ['입력 칸에 12.', '‘확인’을 누른다.'] },
      { say: '이름과 내실 돈을 확인해요. 김순자 님, 4,800원이 맞으면 ‘확인’을 눌러요.', ask: '이름과 내실 돈을 확인하고 ‘확인’을 눌러요.', target: 'bill-ok',
        apply: function (a, s) { s.screen = 'presc'; },
        wrong: function (a) { return a === 'bill-back' ? '이름이 다르면 ‘이전’으로 돌아가요. 맞으니 ‘확인’을 눌러요.' : null; },
        print: ['환자 이름, 진찰료·검사료, 내실 돈 4,800원.', '이름과 금액을 확인하고 ‘확인’을 누른다.'] },
      { say: '약을 받아야 하니 처방전이 필요해요. ‘출력’을 눌러요.', ask: '처방전이 필요한지 오늘의 과제를 보고 골라요.',
        target: presc.target, choose: presc.choose, set: presc.set,
        apply: function (a, s) { s.screen = 'pay'; }, print: ['처방전 출력 / 출력 안 함.', '약을 받아야 하면 ‘출력’을 누른다.'] },
      { say: '카드로 낼게요. ‘카드’를 눌러요.', ask: '카드로 내요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; },
        wrong: function (a) { return a === 'pay:cash' ? '현금은 창구에서 내요. 오늘은 카드로 내요.' : null; },
        print: ['카드 / 현금(창구에서).', '‘카드’를 누른다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '수납이 끝났어요. 카드와 영수증, 처방전을 챙겨요.', ask: '수납이 끝났어요. 챙길 것을 챙겨요.', target: 'take',
        print: ['수납 끝 안내.', '카드·영수증·처방전을 챙기고, 처방전은 약국에 낸다.'] },
    ],
    render: render,
  });
})();
