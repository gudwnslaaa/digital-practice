/* 무인 민원 발급기 — 가상 '행복동 행정복지센터' (주민등록 등본 발급 흉내) */
(function () {
  const ID = '4503152'; // 연습용 번호 (앞 6자리 + 뒷자리 첫 숫자)
  const FEE = 200;

  const doc = DP.pick('doc', { 'doc:deungbon': 'deungbon', 'doc:chobon': 'chobon' });
  const DOC = { deungbon: '주민등록표 등본', chobon: '주민등록표 초본' };

  function render(s, ui) {
    const top = ui.top('🏛️ 무인 민원 발급기', '행복동 행정복지센터');
    if (s.screen === 'home') {
      return top + '<div class="k-body"><p class="k-title">뽑을 서류 종류를 고르세요</p><div class="k-grid">' +
        ui.btn('cat:resident', '<span class="em">🏠</span>주민등록<small>등본·초본</small>', { cls: 'big' }) +
        ui.btn('cat:family', '<span class="em">👨‍👩‍👧</span>가족관계<small>증명서</small>', { cls: 'big' }) +
        ui.btn('cat:land', '<span class="em">🗺️</span>토지·건물<small>대장</small>', { cls: 'big' }) +
        ui.btn('cat:health', '<span class="em">🩺</span>건강보험<small>자격 확인서</small>', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'doc') {
      return top + '<div class="k-body"><p class="k-title">어떤 서류인가요?</p><div class="k-grid one">' +
        ui.btn('doc:deungbon', '<b>주민등록표 등본</b><small>같이 사는 가족(세대)이 함께 나와요</small>', { cls: 'big' }) +
        ui.btn('doc:chobon', '<b>주민등록표 초본</b><small>나 한 사람의 주소가 바뀐 기록이 나와요</small>', { cls: 'big' }) + '</div>' +
        '<div class="k-bottom">' + ui.btn('back', '← 이전') + '</div></div>';
    }
    if (s.screen === 'id') {
      const shown = (s.idnum.slice(0, 6) + '______').slice(0, 6);
      const back = (s.idnum.slice(6) || '_') + '●●●●●●';
      return top + '<div class="k-body"><p class="k-title">주민등록번호를 눌러 주세요</p>' +
        '<p class="k-note">연습용 번호: <b>450315 - 2</b> (연습이라 뒷자리는 첫 숫자만)<br>진짜 내 번호는 넣지 마세요.</p>' +
        '<div class="k-display"><span>' + shown + '</span> <span>- ' + back + '</span></div>' + ui.keypad({ ok: 'id-ok' }) + '</div>';
    }
    if (s.screen === 'finger') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">👍🟩</div><p class="k-title">지문으로 본인 확인을 해요</p>' +
        '<p class="k-text">오른손 엄지를 기계 아래 초록 불빛 유리판에 꾹 올려 주세요. 불빛이 꺼질 때까지 떼지 마세요.</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 엄지를 올리는 것과 같아요.</p>' + ui.btn('finger', '엄지 올리기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'option') {
      return top + '<div class="k-body"><p class="k-title">어떻게 뽑을까요?</p>' +
        '<div class="k-sum"><p><span>지난 주소 기록</span><b>빼고</b></p><p><span>가족 이름</span><b>모두 보이게</b></p><p><span>주민번호 뒷자리</span><b>가리고</b></p></div>' +
        '<p class="k-text">잘 모르겠으면 ‘이대로 뽑기’를 누르세요.<br>은행·병원에 내는 서류는 대부분 이대로 괜찮아요.</p><div class="k-grid one">' +
        ui.btn('opt-default', '✔ 이대로 뽑기 (기본)', { cls: 'primary big' }) + ui.btn('opt-custom', '하나씩 골라서 뽑기') + '</div></div>';
    }
    if (s.screen === 'copies') {
      return top + '<div class="k-body"><p class="k-title">몇 장 뽑을까요?</p>' +
        '<div class="k-line"><b>' + (DOC[s.doc] || DOC.deungbon) + '</b><span class="k-qty">' + ui.btn('copies:-', '−', { label: '한 장 빼기' }) + '<b>' + s.copies + '</b>' + ui.btn('copies:+', '+', { label: '한 장 더하기' }) + '</span></div>' +
        '<p class="k-total">수수료 ' + ui.won(FEE * s.copies) + '</p><p class="k-note">수수료는 연습용 금액이에요.</p>' +
        '<div class="k-bottom">' + ui.btn('copies-ok', '다음', { cls: 'primary' }) + '</div></div>';
    }
    if (s.screen === 'pay') {
      return top + '<div class="k-body"><p class="k-title">수수료 ' + ui.won(FEE * s.copies) + '을 내 주세요</p><div class="k-grid">' +
        ui.btn('pay:card', '<span class="em">💳</span>카드', { cls: 'big' }) + ui.btn('pay:cash', '<span class="em">🪙</span>동전·지폐', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💳⬇️</div><p class="k-title">카드를 꽂아 주세요</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 카드를 꽂는 것과 같아요.</p>' + ui.btn('insert-card', '카드 꽂기', { cls: 'primary big' }) + '</div>';
    }
    return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">📄🖨️</div><p class="k-title">서류가 나왔어요!</p>' +
      '<p class="k-text">아래 꺼내는 곳에서 ' + (DOC[s.doc] || DOC.deungbon) + ' ' + s.copies + '장을 꺼내세요.<br>카드도 잊지 말고 뽑으세요.</p>' +
      ui.btn('take', '서류와 카드 챙기기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'civil',
    title: '무인 민원 발급기',
    place: '행복동 행정복지센터',
    emoji: '🏛️',
    banner: '연습용 화면이에요. 진짜 서류가 나오지 않아요.',
    summary: '주민센터 무인 발급기에서 주민등록 등본 1장을 뽑아요. 번호 입력과 지문 확인을 흉내 내요.',
    level: '어려움',
    device: 'kiosk',
    theme: { brand: '#24507a', ink: '#ffffff', soft: '#e6eef6' },
    tips: [
      '‘등본’은 같이 사는 가족이 함께 나오고, ‘초본’은 나 한 사람의 주소 기록이 나와요.',
      '무인 발급기는 지문으로 본인 확인을 해요. 손가락을 꾹, 불빛이 꺼질 때까지 올려 두세요.',
      '어디에 낼 서류인지 모르면 ‘이대로 뽑기(기본)’를 고르면 대부분 괜찮아요.',
    ],
    timer: 90,
    missions: [
      { id: 'm1', title: '등본 1장', text: '주민등록표 등본 1장을 뽑아요. 기본 설정(이대로 뽑기)으로 해요.', doc: 'deungbon', copies: 1 },
      { id: 'm2', title: '초본 2장', text: '주민등록표 초본 2장을 뽑아요. 기본 설정(이대로 뽑기)으로 해요.', doc: 'chobon', copies: 2 },
    ],
    check: [
      { key: 'doc', label: '서류', show: function (v) { return DOC[v] || '안 고름'; } },
      { key: 'copies', label: '장 수', show: function (v) { return v + '장'; } },
    ],
    init: function () { return { screen: 'home', doc: null, idnum: '', copies: 1 }; },
    steps: [
      { say: '주민센터 무인 민원 발급기예요. 등본은 ‘주민등록’에 있어요. ‘주민등록’을 눌러요.', target: 'cat:resident',
        apply: function (a, s) { s.screen = 'doc'; },
        wrong: function (a) { return a.indexOf('cat:') === 0 ? '등본은 ‘주민등록’ 칸 안에 있어요.' : null; },
        print: ['서류 종류 칸: 주민등록 / 가족관계 / 토지·건물 / 건강보험.', '‘주민등록(등본·초본)’을 누른다.'] },
      { say: '같이 사는 가족이 함께 나오는 서류가 ‘등본’이에요. ‘주민등록표 등본’을 눌러요.', ask: '과제에 나온 서류를 골라요. 등본은 가족이 함께, 초본은 나 한 사람의 주소 기록이 나와요.',
        target: doc.target, choose: doc.choose, set: doc.set,
        apply: function (a, s) { s.screen = 'id'; },
        print: ['‘주민등록표 등본’과 ‘주민등록표 초본’, 각각 짧은 설명.', '‘주민등록표 등본’을 누른다.'] },
      DP.keyStep('idnum', ID, '주민번호를 넣어요. 노란 칸의 연습용 번호 <b>4 5 0 3 1 5</b>, 그리고 <b>2</b>를 차례로 눌러요.',
        ['숫자판과 입력 칸. 노란 칸에 연습용 번호 450315-2.', '4·5·0·3·1·5·2를 차례로 누른다. 틀리면 ‘지우기’.']),
      { say: '번호를 다 넣었어요. ‘확인’을 눌러요.', target: 'id-ok',
        apply: function (a, s) { s.screen = 'finger'; }, print: ['입력 칸이 채워져요.', '‘확인’을 누른다.'] },
      { say: '지문으로 본인인지 확인해요. 연습에서는 ‘엄지 올리기’를 눌러요.', target: 'finger',
        apply: function (a, s) { s.screen = 'option'; }, print: ['엄지를 유리판에 올리라는 그림.', '오른손 엄지를 초록 불빛 유리판에 꾹 올린다 (연습: ‘엄지 올리기’).'] },
      { say: '서류에 무엇을 넣을지 묻는 화면이에요. 잘 모르면 ‘이대로 뽑기’를 눌러요.', target: 'opt-default',
        apply: function (a, s) { s.screen = 'copies'; },
        wrong: function (a) { return a === 'opt-custom' ? '하나씩 고르는 건 어려워요. 연습에서는 ‘이대로 뽑기(기본)’를 눌러요.' : null; },
        print: ['지난 주소 기록·가족 이름·주민번호 뒷자리 표시 방법.', '‘이대로 뽑기(기본)’를 누른다.'] },
      DP.countStep({ key: 'copies', next: 'copies-ok', base: 1, max: 5,
        say: '한 장이면 돼요. 숫자가 1인지 보고 ‘다음’을 눌러요.', ask: '몇 장 뽑을지 과제대로 맞추고 ‘다음’을 눌러요.',
        onNext: function (s) { s.screen = 'pay'; },
        print: ['몇 장 뽑을지 − 1 +, 수수료.', '1장인지 확인하고 ‘다음’을 누른다.'] }),
      { say: '서류 값(수수료)을 내요. ‘카드’를 눌러요.', target: 'pay:card',
        apply: function (a, s) { s.screen = 'card'; }, print: ['수수료와 ‘카드 / 동전·지폐’.', '‘카드’를 누른다. 동전으로 내도 된다.'] },
      { say: '연습에서는 ‘카드 꽂기’ 버튼이 카드를 꽂는 것과 같아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'done'; }, print: ['카드를 꽂으라는 안내.', '카드를 꽂는다 (연습: ‘카드 꽂기’).'] },
      { say: '서류가 나왔어요. 서류와 카드를 챙겨요.', target: 'take',
        print: ['서류가 나왔다는 안내.', '아래에서 서류를 꺼내고 카드도 뽑는다.'] },
    ],
    render: render,
  });
})();
