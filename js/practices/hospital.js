/* 병원 접수 키오스크 — 가상 병원 '새봄내과의원' */
(function () {
  const BIRTH = '450315';  // 연습용 생년월일 (진짜 번호 아님)
  const BACK1 = '2';

  const visit = DP.pick('visit', { 'visit:first': 'first', 'visit:again': 'again' });
  const sym = DP.pick('sym', { 'sym:cold': 'cold', 'sym:stomach': 'stomach', 'sym:bp': 'bp', 'sym:etc': 'etc' });
  const SYM = { cold: '감기·기침', stomach: '배 아픔·소화', bp: '혈압·당뇨 약', etc: '그 밖에' };

  function render(s, ui) {
    const top = ui.top('🌱 새봄내과의원 접수', s.visit ? (s.visit === 'first' ? '초진' : '재진') : '');
    if (s.screen === 'start') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🏥</div><p class="k-title">어서 오세요, 새봄내과의원입니다</p><div class="k-grid one">' +
        ui.btn('start', '<span class="em">📝</span>진료 접수하기', { cls: 'primary big' }) +
        ui.btn('payment', '<span class="em">💳</span>진료비 내기', { cls: 'big' }) +
        ui.btn('paper', '<span class="em">📄</span>서류 뽑기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'visit') {
      return top + '<div class="k-body"><p class="k-title">우리 병원에 와 보신 적 있나요?</p><div class="k-grid one">' +
        ui.btn('visit:first', '<span class="em">🙋</span>처음 왔어요<small>초진</small>', { cls: 'big' }) +
        ui.btn('visit:again', '<span class="em">🔁</span>전에 와 봤어요<small>재진</small>', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'agree') {
      return top + '<div class="k-body"><p class="k-title">개인정보 이용 안내</p>' +
        '<div class="k-sum"><p>진료 접수를 위해 이름·생년월일·연락처를 병원에서만 써요.</p><p>진료가 끝나면 법에 정한 기간만 보관해요.</p></div>' +
        '<p class="k-text">동의해야 접수할 수 있어요.</p><div class="k-bottom">' +
        ui.btn('disagree', '동의하지 않음') + ui.btn('agree', '동의합니다', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'id') {
      const front = (s.birth + '______').slice(0, 6);
      const back = (s.back || '_') + '●●●●●●';
      return top + '<div class="k-body"><p class="k-title">주민등록번호를 눌러 주세요</p>' +
        '<p class="k-note">연습용 번호: <b>450315 - 2</b><br>진짜 내 번호는 넣지 마세요.</p>' +
        '<div class="k-display" aria-label="입력한 번호">' + '<span>' + front + '</span> <span>- ' + back + '</span></div>' +
        ui.keypad({ ok: 'id-ok' }) + '</div>';
    }
    if (s.screen === 'symptom') {
      return top + '<div class="k-body"><p class="k-title">어디가 불편하세요?</p><p class="k-text">가장 비슷한 것을 하나 고르세요.</p><div class="k-grid">' +
        ui.btn('sym:cold', '<span class="em">🤧</span>감기·기침') +
        ui.btn('sym:stomach', '<span class="em">🤢</span>배 아픔·소화') +
        ui.btn('sym:bp', '<span class="em">🩺</span>혈압·당뇨 약') +
        ui.btn('sym:etc', '<span class="em">💬</span>그 밖에') + '</div></div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><p class="k-title">접수가 끝났어요!</p>' +
      '<div class="k-ticket"><p class="k-text">대기 번호</p><div class="num">12</div><p class="k-text">앞에 3명이 기다리고 있어요.<br>이름이 불리면 1진료실로 들어가세요.</p></div>' +
      ui.btn('take', '번호표 받기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'hospital',
    title: '병원 접수',
    place: '새봄내과의원',
    emoji: '🏥',
    summary: '병원 접수 기계에서 처음 온 환자(초진)로 접수해요. 주민번호 입력도 연습용 숫자로 해 봐요.',
    level: '보통',
    device: 'kiosk',
    theme: { brand: '#2e7d5b', ink: '#ffffff', soft: '#e5f3ec' },
    tips: [
      '‘초진’은 그 병원에 처음 온 것, ‘재진’은 전에 와 본 적이 있는 것이에요.',
      '주민등록번호는 앞 6자리(생년월일)와 뒤 첫 자리만 넣는 기계가 많아요. 연습 때는 화면의 연습용 번호만 쓰세요.',
      '숫자를 잘못 누르면 ‘지우기’로 한 글자씩 지울 수 있어요.',
    ],
    timer: 90,
    missions: [
      { id: 'm1', title: '처음 온 병원, 감기', text: '이 병원은 처음이에요(초진). 감기·기침으로 접수해요.', visit: 'first', sym: 'cold' },
      { id: 'm2', title: '다시 온 병원, 배 아픔', text: '전에 와 본 병원이에요(재진). 배가 아파서 왔어요. 배 아픔·소화로 접수해요.', visit: 'again', sym: 'stomach' },
    ],
    check: [
      { key: 'visit', label: '처음/다시', show: function (v) { return v === 'first' ? '처음 왔어요(초진)' : v === 'again' ? '전에 와 봤어요(재진)' : '안 고름'; } },
      { key: 'sym', label: '불편한 곳', show: function (v) { return SYM[v] || '안 고름'; } },
    ],
    init: function () { return { screen: 'start', visit: null, sym: null, birth: '', back: '' }; },
    steps: [
      { say: '병원 접수 기계예요. ‘진료 접수하기’를 눌러요.', target: 'start',
        apply: function (a, s) { s.screen = 'visit'; }, print: ['‘진료 접수하기·진료비 내기·서류 뽑기’ 세 버튼.', '‘진료 접수하기’를 누른다.'] },
      { say: '이 병원은 처음이에요. 처음 오면 ‘초진’이라고 해요. ‘처음 왔어요’를 눌러요.', ask: '이 병원에 와 본 적이 있는지 오늘의 과제를 보고 골라요. 처음이면 ‘초진’, 다시 왔으면 ‘재진’이에요.',
        target: visit.target, choose: visit.choose, set: visit.set,
        apply: function (a, s) { s.screen = a === 'visit:first' ? 'agree' : 'id'; },
        print: ['‘처음 왔어요(초진)’와 ‘전에 와 봤어요(재진)’.', '처음 가는 병원이면 ‘처음 왔어요’를 누른다.'] },
      { skip: function (s) { return s.visit === 'again'; },
        say: '개인정보를 병원에서 쓴다는 안내예요. 읽어 보고 ‘동의합니다’를 눌러요.', ask: '개인정보 이용 안내예요. 읽어 보고 동의해요.', target: 'agree',
        apply: function (a, s) { s.screen = 'id'; },
        wrong: function (a) { return a === 'disagree' ? '동의하지 않으면 기계로 접수할 수 없어요. 이럴 땐 창구에 말씀하시면 돼요. 연습에서는 ‘동의합니다’를 눌러요.' : null; },
        print: ['개인정보 이용 안내 글과 ‘동의하지 않음 / 동의합니다’.', '안내를 읽고 ‘동의합니다’를 누른다.'] },
      DP.keyStep('birth', BIRTH, '주민번호 앞 6자리는 생년월일이에요. 노란 칸의 연습용 번호 <b>4 5 0 3 1 5</b>를 차례로 눌러요.',
        ['숫자판과 입력 칸. 노란 칸에 연습용 번호 450315-2.', '앞 6자리 4·5·0·3·1·5를 차례로 누른다. 틀리면 ‘지우기’.']),
      DP.keyStep('back', BACK1, '이번에는 뒷자리 첫 숫자예요. 연습용 번호의 ‘2’를 눌러요.',
        ['앞 6자리가 채워지고 뒷자리 첫 칸이 비어 있어요.', '뒷자리 첫 숫자 ‘2’를 누른다. 나머지는 ●로 가려져 있다.']),
      { say: '번호를 다 넣었어요. 오른쪽 아래 ‘확인’을 눌러요.', target: 'id-ok',
        apply: function (a, s) { s.screen = 'symptom'; }, print: ['입력 칸에 450315 - 2●●●●●●.', '숫자판 오른쪽 아래 ‘확인’을 누른다.'] },
      { say: '어디가 아픈지 골라요. ‘감기·기침’을 눌러요.', ask: '어디가 불편한지 오늘의 과제를 보고 골라요.',
        target: sym.target, choose: sym.choose, set: sym.set,
        apply: function (a, s) { s.screen = 'done'; },
        print: ['증상 칸 네 개(감기·기침 / 배 아픔 / 혈압·당뇨 약 / 그 밖에).', '‘감기·기침’을 누른다.'] },
      { say: '접수가 끝났어요. 대기 번호가 적힌 ‘번호표 받기’를 눌러요.', target: 'take',
        print: ['대기 번호 12번, 앞에 3명.', '번호표를 받고, 이름이 불리면 진료실로 들어간다.'] },
    ],
    render: render,
  });
})();
