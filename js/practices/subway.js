/* 지하철 우대용 1회권 — 가상 '누리지하철' 햇빛역의 1회용 발매기와 보증금 환급기
 * 우대용 1회권 고르기(일반 1회권 버튼이 나란히) → 신분증 올려놓기(처음엔 못 읽음 → 다시 올리기)
 * → 도착역 고르기(노선도 / 가나다순) → 보증금 500원 넣기 → 카드 받기 → 타고 내리기
 * → 보증금 환급기에 카드 넣고 500원 돌려받기
 * 사실 확인(서울시 공식 안내, README '출처'): 무임 대상은 만 65세 이상·장애인·유공자,
 * 1회용은 발매할 때 신분증 확인, 보증금 500원은 쓴 뒤 '보증금 환급기'에서 돌려받음,
 * 우대용 1회권은 발급 당일 발급받은 역에서만 탈 수 있음, 본인 부주의로 잃어버리거나 망가지면 못 돌려받음.
 * 실제 번호(신분증 번호 등)는 어디에도 넣지 않는다.
 */
(function () {
  const LINES = {
    green: { name: '초록선', color: '#2f7d32', stations: [['kkot', '꽃마을'], ['haet', '햇빛'], ['eun', '은행나무'], ['gang', '강변공원']] },
    purple: { name: '보라선', color: '#6a3fa0', stations: [['dal', '달맞이'], ['haet', '햇빛'], ['byeol', '별빛시장'], ['saebom', '새봄공원']] },
  };
  const NAMES = { kkot: '꽃마을', eun: '은행나무', gang: '강변공원', dal: '달맞이', byeol: '별빛시장', saebom: '새봄공원' };
  function stationName(id) { return NAMES[id] || ''; }
  const toPick = DP.pick('to', { 'to:kkot': 'kkot', 'to:eun': 'eun', 'to:gang': 'gang', 'to:dal': 'dal', 'to:byeol': 'byeol', 'to:saebom': 'saebom' });

  function render(s, ui) {
    const top = ui.top('🚇 누리지하철 1회용 발매기', '햇빛역');
    if (s.screen === 'start') {
      return top + '<div class="k-body"><p class="k-title">원하시는 메뉴를 누르세요</p><div class="k-grid">' +
        ui.btn('menu:normal', '<span class="em">🎫</span>일반 1회권 발급<small>돈을 내고 타는 표</small>', { cls: 'big' }) +
        ui.btn('menu:senior', '<span class="em">🎫</span>우대용 1회권 발급<small>무료로 타는 분</small>', { cls: 'big' }) + '</div>' +
        '<div class="k-grid">' + ui.btn('menu:charge', '교통카드 충전') + ui.btn('menu:refund', '보증금 환급 안내') + '</div></div>';
    }
    if (s.screen === 'id' || s.screen === 'idfail') {
      const fail = s.screen === 'idfail';
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">' + (fail ? '⚠️' : '🪪') + '</div>' +
        '<p class="k-title">' + (fail ? '신분증을 읽지 못했어요' : '신분증을 올려 주세요') + '</p>' +
        '<p class="k-text">' + (fail ? '사진이 있는 앞면이 위로 오게, 인식기 칸에 맞춰 반듯하게 다시 올려 주세요.' : '아래 신분증 인식기에 사진이 있는 앞면이 위로 오게 올려 주세요.') + '</p>' +
        '<p class="k-note">연습에서는 아래 버튼이 신분증을 올려놓는 것과 같아요. 번호는 넣지 않아요.</p>' +
        ui.btn(fail ? 'id-retry' : 'id-place', fail ? '신분증 다시 올리기' : '신분증 올려놓기', { cls: 'primary big' }) +
        '<div class="k-bottom">' + ui.btn('id-cancel', '취소') + '</div></div>';
    }
    if (s.screen === 'how') {
      return top + '<div class="k-body"><div class="k-sum"><p><span>확인 결과</span><b>우대용 (무료) 확인됐어요</b></p></div>' +
        '<p class="k-title">내릴 역을 어떻게 찾을까요?</p><div class="k-grid one">' +
        ui.btn('find:map', '<span class="em">🗺️</span>노선도에서 찾기', { cls: 'big' }) +
        ui.btn('find:abc', '<span class="em">ㄱ</span>가나다순으로 찾기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'map') {
      let h = top + '<div class="k-body"><p class="k-title">내릴 역을 누르세요</p><p class="k-text">지금 있는 곳: <b>햇빛역</b> (두 노선이 만나요)</p>';
      Object.keys(LINES).forEach(function (k) {
        const L = LINES[k];
        h += '<p class="k-text" style="margin-bottom:4px"><b style="color:' + L.color + '">● ' + L.name + '</b></p><div class="k-grid">';
        L.stations.forEach(function (st) {
          if (st[0] === 'haet') return;
          h += ui.btn('to:' + st[0], st[1], { style: 'border-left:8px solid ' + L.color });
        });
        h += '</div>';
      });
      return h + '<div class="k-bottom">' + ui.btn('map-back', '이전') + '</div></div>';
    }
    if (s.screen === 'abc') {
      const ids = Object.keys(NAMES).sort(function (a, b) { return NAMES[a].localeCompare(NAMES[b], 'ko'); });
      let h = top + '<div class="k-body"><p class="k-title">가나다순 역 목록</p><div class="k-grid">';
      ids.forEach(function (id) { h += ui.btn('to:' + id, NAMES[id]); });
      return h + '</div><div class="k-bottom">' + ui.btn('map-back', '이전') + '</div></div>';
    }
    if (s.screen === 'deposit') {
      return top + '<div class="k-body"><p class="k-title">보증금을 넣어 주세요</p><div class="k-sum">' +
        '<p><span>가는 곳</span><b>햇빛 → ' + stationName(s.to) + '</b></p><p><span>요금</span><b>0원 (우대용)</b></p>' +
        '<p><b>넣을 돈 (보증금)</b><b>500원</b></p></div>' +
        '<p class="k-note">보증금 500원은 내린 뒤 ‘보증금 환급기’에 카드를 넣으면 돌려받아요.</p>' +
        ui.btn('coin-500', '500원 넣기 (연습: 동전 넣기)', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'card') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">🎫⬇️</div><p class="k-title">카드를 받으세요</p>' +
        '<p class="k-text">오늘, 이 역(햇빛역)에서만 탈 수 있어요.<br>내린 뒤 보증금을 꼭 돌려받으세요.</p>' +
        ui.btn('take-card', '1회권 카드 받기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'ride') {
      return ui.top('🚇 누리지하철', stationName(s.to) + '역') +
        '<div class="k-body" style="justify-content:center"><div class="k-icon">🚇</div><p class="k-title">' + stationName(s.to) + '역에 내렸어요</p>' +
        '<p class="k-text">개찰구에 카드를 대고 나왔어요. 카드는 버리지 말고 들고 있어요.</p><div class="k-grid one">' +
        ui.btn('go-refund', '<span class="em">💰</span>보증금 환급기로 가기', { cls: 'primary big' }) +
        ui.btn('go-out', '그냥 밖으로 나가기', { cls: 'big' }) + '</div></div>';
    }
    if (s.screen === 'refund') {
      return ui.top('💰 보증금 환급기', stationName(s.to) + '역') +
        '<div class="k-body" style="justify-content:center"><div class="k-icon">🎫➡️</div><p class="k-title">1회용 카드를 넣어 주세요</p>' +
        '<p class="k-text">카드 넣는 곳에 1회권 카드를 넣으면 보증금 500원이 나와요.</p>' +
        ui.btn('insert-card', '카드 넣기 (연습)', { cls: 'primary big' }) + '</div>';
    }
    return ui.top('💰 보증금 환급기', stationName(s.to) + '역') +
      '<div class="k-body" style="justify-content:center"><div class="k-icon">🪙</div><p class="k-title">500원이 나왔어요</p>' +
      '<p class="k-text">아래 동전 나오는 곳에서 500원을 꺼내세요.</p>' +
      ui.btn('take-coin', '500원 꺼내기', { cls: 'primary big' }) + '</div>';
  }

  DP.register({
    id: 'subway',
    title: '지하철 우대용 1회권',
    place: '누리지하철 햇빛역',
    summary: '지하철 발매기에서 신분증을 올려 우대용 1회권을 받고, 내린 뒤 보증금 환급기에서 500원을 돌려받아요.',
    level: '보통',
    device: 'kiosk',
    timer: 90,
    theme: { brand: '#4b3a8c', ink: '#ffffff', soft: '#ece8f6' },
    tips: [
      '‘일반 1회권’과 ‘우대용 1회권’ 버튼이 나란히 있어요. 무료로 타는 분은 ‘우대용’을 눌러요.',
      '신분증을 못 읽으면 사진이 있는 앞면이 위로 오게 반듯하게 다시 올려요.',
      '보증금 500원은 내린 뒤 ‘보증금 환급기’에 카드를 넣으면 돌려받아요. 카드를 잃어버리거나 망가뜨리면 못 돌려받아요.',
      '우대용 1회권은 받은 날, 받은 역에서만 탈 수 있어요.',
    ],
    missions: [
      { id: 'm1', title: '꽃마을역 가기 (노선도)', text: '우대용 1회권으로 꽃마을역까지 가요. 노선도에서 역을 찾고, 내린 뒤 보증금 500원을 돌려받아요.', to: 'kkot', find: 'map' },
      { id: 'm2', title: '별빛시장역 가기 (가나다순)', text: '우대용 1회권으로 별빛시장역까지 가요. 가나다순 목록에서 역을 찾고, 내린 뒤 보증금 500원을 돌려받아요.', to: 'byeol', find: 'abc' },
    ],
    check: [
      { key: 'to', label: '내릴 역', show: function (v) { return v ? stationName(v) + '역' : '안 고름'; } },
    ],
    init: function () { return { screen: 'start', to: null, find: null, tries: 0 }; },
    steps: [
      { say: '무료로 타는 분은 ‘우대용 1회권 발급’을 눌러요. 옆의 ‘일반 1회권’과 헷갈리지 마세요.', ask: '무료로 타는 표를 받는 메뉴를 찾아요.', target: 'menu:senior',
        apply: function (a, s) { s.screen = 'id'; },
        wrong: function (a) { return a === 'menu:normal' ? '‘일반 1회권’은 돈을 내고 타는 표예요. 바로 옆 ‘우대용 1회권 발급’을 눌러요.' : null; },
        print: ['일반 1회권 발급 / 우대용 1회권 발급 (나란히 있음).', '‘우대용 1회권 발급’을 누른다.'] },
      { say: '신분증을 인식기에 올려요. 연습에서는 ‘신분증 올려놓기’ 버튼을 눌러요.', ask: '신분증을 올려놓아요.', target: 'id-place',
        apply: function (a, s) { s.tries++; s.screen = 'idfail'; },
        print: ['신분증을 올려 달라는 안내.', '사진이 있는 앞면이 위로 오게 신분증을 올린다 (연습: ‘신분증 올려놓기’).'] },
      { say: '신분증을 읽지 못했대요. 진짜 기계에서도 자주 있어요. 반듯하게 ‘신분증 다시 올리기’를 눌러요.', ask: '신분증을 못 읽었대요. 어떻게 할지 찾아요.', target: 'id-retry',
        apply: function (a, s) { s.tries++; s.screen = 'how'; },
        wrong: function (a) { return a === 'id-cancel' ? '취소하지 않아도 돼요. 신분증을 반듯하게 다시 올리면 돼요.' : null; },
        print: ['‘신분증을 읽지 못했어요’ 안내.', '앞면이 위로 오게 반듯하게 다시 올린다.'] },
      { say: '우대용으로 확인됐어요. 이번에는 노선도에서 역을 찾아요. ‘노선도에서 찾기’를 눌러요.', ask: '내릴 역을 찾는 방법을 과제대로 골라요.',
        target: function (s) { return 'find:' + (s.m.find || 'map'); },
        accept: function (a) { return a === 'find:map' || a === 'find:abc'; },
        apply: function (a, s) { s.find = a.slice(5); s.screen = s.find; },
        print: ['노선도에서 찾기 / 가나다순으로 찾기.', '‘노선도에서 찾기’를 누른다 (가나다순으로 찾아도 된다).'] },
      { say: '초록선에서 ‘꽃마을’을 눌러요.', ask: '과제에 나온 내릴 역을 찾아 눌러요.',
        target: toPick.target, choose: toPick.choose, set: toPick.set,
        apply: function (a, s) { s.screen = 'deposit'; },
        wrong: function (a) { return a === 'map-back' ? '이전으로 가지 않아도 돼요. 이 목록에서 과제에 나온 역을 찾아요.' : null; },
        print: ['노선도: 초록선·보라선 역 이름.', '‘꽃마을’을 누른다.'] },
      { say: '요금은 0원이지만 보증금 500원을 넣어야 해요. ‘500원 넣기’를 눌러요.', ask: '넣을 돈을 확인하고 넣어요.', target: 'coin-500',
        apply: function (a, s) { s.screen = 'card'; },
        print: ['요금 0원, 보증금 500원.', '500원을 넣는다 (연습: ‘500원 넣기’).'] },
      { say: '카드가 나왔어요. ‘1회권 카드 받기’를 눌러요. 이 카드는 내린 뒤 보증금을 돌려받을 때 필요해요.', ask: '나온 것을 챙겨요.', target: 'take-card',
        apply: function (a, s) { s.screen = 'ride'; },
        print: ['카드 받는 곳 안내 (오늘, 이 역에서만 탈 수 있음).', '1회권 카드를 받는다.'] },
      { say: '내렸어요. 그냥 나가면 500원을 못 받아요. ‘보증금 환급기로 가기’를 눌러요.', ask: '내렸어요. 잊으면 안 되는 것이 있어요.', target: 'go-refund',
        apply: function (a, s) { s.screen = 'refund'; },
        wrong: function (a) { return a === 'go-out' ? '잠깐! 그냥 나가면 보증금 500원을 못 돌려받아요. 보증금 환급기로 가요.' : null; },
        print: ['내린 역. 보증금 환급기로 가기 / 그냥 나가기.', '‘보증금 환급기’로 간다 (개찰구 밖에 있다).'] },
      { say: '환급기에 1회권 카드를 넣어요. ‘카드 넣기’를 눌러요.', ask: '환급기에 무엇을 넣을지 찾아요.', target: 'insert-card',
        apply: function (a, s) { s.screen = 'coin'; },
        print: ['카드를 넣어 달라는 안내.', '1회권 카드를 넣는다 (연습: ‘카드 넣기’).'] },
      { say: '500원이 나왔어요. ‘500원 꺼내기’를 눌러요.', ask: '돌려받은 돈을 챙겨요.', target: 'take-coin',
        print: ['500원이 나왔다는 안내.', '동전 나오는 곳에서 500원을 꺼낸다.'] },
    ],
    render: render,
  });
})();
