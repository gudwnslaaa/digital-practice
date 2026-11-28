/* 가짜 문자 구별하기 — 가상 휴대폰 문자함
 * 진짜·가짜 문자를 섞어 두고 하나씩 열어 '안전해요 / 의심돼요'를 고른다.
 * 실제 기관 로고·전화번호·인터넷 주소는 쓰지 않는다.
 *  - 보낸 번호: 010-0000-…(쓰지 않는 번호), +000 …(없는 나라 번호)
 *  - 링크: '.example' 로 끝나는 예시 전용 주소. 눌러도 아무 데도 가지 않고 교육 화면만 나온다.
 * 마지막 '의심될 때 할 일'의 112·118 은 공식 누리집에서 확인한 것만 적었다 (DECISIONS.md 참고).
 */
(function () {
  const TAGS = { link: '모르는 링크', rush: '급하게 재촉', money: '돈·개인정보 요구', number: '번호가 이상함' };
  const MSGS = {
    parcel: { from: '+000 1234 5678', intl: true, topic: '택배 주소 확인', time: '오전 9:12',
      body: '[Web발신] 고객님의 택배가 주소 불일치로 보관 중입니다. 오늘까지 주소를 확인하지 않으면 반송됩니다.',
      link: 'http://parcel-check.example/k3a', truth: 'sus', tags: ['link', 'rush', 'number'],
      why: '모르는 해외 번호가 보냈고, 택배 회사 이름도 없어요. ‘오늘까지’라며 링크를 누르게 재촉해요.',
      hint: '모르는 해외 번호가 링크를 누르라고 재촉해요. ‘의심돼요’를 눌러요.' },
    son: { from: '010-0000-4821', topic: '자녀를 사칭한 부탁', time: '오전 10:40',
      body: '엄마 나야. 폰 액정이 깨져서 수리 맡기고 임시폰으로 연락해. 급하게 결제할 게 있는데 엄마 카드 앞뒤랑 신분증 사진 좀 보내 줘. 지금 전화는 안 돼.',
      truth: 'sus', tags: ['money', 'rush', 'number'],
      why: '처음 보는 번호로 “엄마 나야”라고 해요. 카드·신분증 사진을 달라고 하고, ‘전화는 안 돼’라며 확인을 막아요. 원래 알던 자녀 번호로 직접 전화해서 확인해요.',
      hint: '처음 보는 번호가 카드와 신분증 사진을 달라고 해요. ‘의심돼요’를 눌러요.' },
    hospital: { from: '새봄내과의원', saved: true, topic: '병원 예약 알림', time: '오전 11:05',
      body: '[새봄내과의원] 김순자 님, 다음 주 화요일 오전 10시 진료 예약이 있어요. 바꾸시려면 병원으로 전화 주세요.',
      truth: 'safe', tags: [],
      why: '전화번호부에 저장된 병원 이름이고, 링크도 없고, 돈이나 개인정보를 묻지 않아요. 그래도 이상하면 병원에 직접 전화해 확인해요.',
      hint: '저장된 병원이 보낸 예약 알림이에요. 링크도, 돈 요구도 없어요. ‘안전해요’를 눌러요.' },
    fund: { from: '+000 9876 5432', intl: true, topic: '정부지원금 신청', time: '오후 12:30',
      body: '[정부 긴급생활지원금] 고객님은 1인 50만 원 지원 대상입니다. 오늘 자정까지 신청하지 않으면 자동 취소됩니다.',
      link: 'http://support-fund.example/apply', truth: 'sus', tags: ['link', 'rush', 'number'],
      why: '지원금을 핑계로 링크를 누르게 하는 문자는 흔한 가짜예요. 지원금은 주민센터에 직접 묻거나 공식 누리집에서 확인해요.',
      hint: '해외 번호가 지원금을 핑계로 링크를 누르라고 해요. ‘의심돼요’를 눌러요.' },
    family: { from: '딸 지영', saved: true, topic: '딸의 안부 문자', time: '오후 1:15',
      body: '엄마 오늘 많이 춥대요. 따뜻하게 입고 나가세요. 토요일에 아이들 데리고 갈게요.',
      truth: 'safe', tags: [],
      why: '저장된 딸 번호이고, 링크·돈·사진 요구가 없는 안부 문자예요.',
      hint: '저장된 딸이 보낸 안부 문자예요. ‘안전해요’를 눌러요.' },
    cardfake: { from: '+000 5555 0101', intl: true, topic: '해외결제 승인(가짜)', time: '오후 2:02',
      body: '[누리카드] 해외결제 승인 980,000원. 본인이 아니면 아래 주소에서 바로 취소 신청하세요.',
      link: 'http://card-cancel.example/stop', truth: 'sus', tags: ['link', 'rush', 'number'],
      why: '카드 이름을 썼지만 모르는 해외 번호예요. 큰 돈에 놀라 링크를 누르게 만들어요. 카드 뒷면에 적힌 번호로 직접 전화해 확인해요.',
      hint: '카드 회사 이름이지만 해외 번호이고, 놀라게 해서 링크를 누르게 해요. ‘의심돼요’를 눌러요.' },
    cardreal: { from: '누리카드', saved: true, topic: '카드 사용 알림', time: '오후 3:20',
      body: '[누리카드] 승인 4,500원 일시불 · 햇살다방 · 오늘 오전 8:12',
      truth: 'safe', tags: [],
      why: '내가 쓴 가게와 금액이 맞고, 링크나 전화하라는 말이 없어요. 모르는 결제가 있으면 카드 뒷면 번호로 직접 전화해요.',
      hint: '아침에 카페에서 쓴 금액 알림이에요. 링크가 없어요. ‘안전해요’를 눌러요.' },
    refund: { from: '+000 2222 3333', intl: true, topic: '건강보험 환급', time: '오후 4:10',
      body: '[건강보험] 환급금 132,400원이 남아 있어요. 앱을 깔고 계좌번호와 비밀번호를 넣으면 바로 받을 수 있어요.',
      link: 'http://refund-app.example/get', truth: 'sus', tags: ['link', 'money', 'number'],
      why: '돈을 돌려준다며 앱을 깔고 계좌번호·비밀번호를 넣으라고 해요. 이런 앱은 휴대폰 속 정보를 빼 갈 수 있어요.',
      hint: '앱을 깔고 계좌번호·비밀번호를 넣으래요. ‘의심돼요’를 눌러요.' },
    delivery: { from: '번개택배', saved: true, topic: '택배 도착 예정', time: '오후 5:00',
      body: '[번개택배] 내일 오후 2~4시에 물건을 갖다 드려요. 집에 안 계시면 문 앞에 두고 갈게요.',
      truth: 'safe', tags: [],
      why: '저장된 택배 회사 이름이고, 링크나 개인정보 요구가 없는 안내예요.',
      hint: '저장된 택배 회사의 도착 안내예요. 링크가 없어요. ‘안전해요’를 눌러요.' },
    obit: { from: '010-0000-7733', topic: '부고(가짜)', time: '오후 6:45',
      body: '[부고] 故 박○○ 님께서 별세하셨기에 삼가 알려드립니다. 장례식장 위치는 아래에서 보세요.',
      link: 'http://notice-mobile.example/map', truth: 'sus', tags: ['link', 'number'],
      why: '부고·청첩장처럼 그냥 넘기기 어려운 문자로 링크를 누르게 해요. 저장 안 된 번호면 보낸 사람이나 아는 사람에게 전화로 먼저 확인해요.',
      hint: '저장 안 된 번호가 부고라며 링크를 보냈어요. ‘의심돼요’를 눌러요.' },
  };
  const ALL = ['parcel', 'son', 'hospital', 'fund', 'family', 'cardfake', 'cardreal', 'refund', 'delivery', 'obit'];
  const MAX = ALL.length;
  function answers(list) { const o = {}; list.forEach(function (id) { o['k_' + id] = MSGS[id].truth; }); return o; }
  function mission(id, title, text, list) { return Object.assign({ id: id, title: title, text: text, msgs: list }, answers(list)); }

  function judgeWord(v) { return v === 'safe' ? '안전해요' : v === 'sus' ? '의심돼요' : '안 고름'; }

  function inbox(s, ui) {
    let h = '<div class="k-body"><p class="k-title" style="text-align:left">문자 (' + s.m.msgs.length + ')</p><div class="sms-list">';
    s.m.msgs.forEach(function (id) {
      const m = MSGS[id], a = s.ans[id];
      h += ui.btn('open:' + id, '<span class="sms-row"><span class="sms-from">' + ui.esc(m.from) + (m.intl ? ' <em>국제발신</em>' : '') + '</span>' +
        '<span class="sms-time">' + m.time + '</span><span class="sms-prev">' + ui.esc(m.body.slice(0, 26)) + '…</span>' +
        (a ? '<span class="sms-badge ' + a + '">' + judgeWord(a) + '</span>' : '') + '</span>', { cls: 'sms-item' + (a ? ' done' : '') });
    });
    return h + '</div></div>';
  }

  function render(s, ui) {
    const top = ui.top('💬 문자', s.screen === 'inbox' ? '연습용 문자함' : '');
    if (s.screen === 'intro') {
      return top + '<div class="k-body" style="justify-content:center"><div class="k-icon">💬</div><p class="k-title">가짜 문자 구별하기</p>' +
        '<p class="k-text">문자 하나씩 열어 보고 ‘안전해요’인지 ‘의심돼요’인지 골라요. 모든 문자·번호·주소는 연습용 가짜예요.</p>' +
        ui.btn('start', '문자함 열기', { cls: 'primary big' }) + '</div>';
    }
    if (s.screen === 'inbox') return top + inbox(s, ui);
    if (s.screen === 'summary') {
      return top + '<div class="k-body k-scroll"><p class="k-title">의심될 때 할 일</p><ol class="sms-todo">' +
        '<li><b>링크는 누르지 않아요.</b> 앱을 깔라고 해도 깔지 않아요.</li>' +
        '<li><b>가족이 돈·사진을 달라고 하면</b> 원래 알던 번호로 직접 전화해서 확인해요.</li>' +
        '<li><b>돈을 보냈거나 카드·신분증 사진을 보냈다면</b> 바로 <b>112</b>(경찰)에 전화해요.</li>' +
        '<li><b>스팸·의심 문자 신고와 상담</b>은 <b>118</b>(한국인터넷진흥원, 국번 없이·무료)이에요.</li>' +
        '</ol><p class="k-note">연습 화면이라 번호를 눌러도 전화가 걸리지 않아요.</p>' +
        ui.btn('finish', '다 봤어요', { cls: 'primary big' }) + '</div>';
    }
    const m = MSGS[s.open];
    if (s.screen === 'link') {
      return top + '<div class="k-body sms-warn"><div class="k-icon">⚠️</div><p class="k-title">잠깐! 이런 링크는 누르지 마세요</p>' +
        '<p class="k-text">진짜였다면 누르는 순간 나쁜 앱이 깔리거나, 가짜 누리집이 카드번호·계좌번호를 물을 수 있어요.</p>' +
        '<ul class="sms-todo"><li>모르는 번호가 보낸 링크</li><li>‘오늘까지’, ‘바로’ 처럼 재촉하는 문자</li><li>앱 설치·개인정보를 묻는 링크</li></ul>' +
        '<p class="k-note">연습이라 아무 곳에도 가지 않았어요.</p>' + ui.btn('link-back', '문자로 돌아가기', { cls: 'primary big' }) + '</div>';
    }
    const a = s.ans[s.open];
    let h = top + '<div class="k-body k-scroll"><div class="sms-head"><b>' + ui.esc(m.from) + '</b>' +
      (m.saved ? '<small>저장된 연락처</small>' : '<small>' + (m.intl ? '국제발신 · ' : '') + '저장 안 된 번호</small>') + '</div>' +
      '<div class="sms-bubble">' + ui.esc(m.body) + (m.link ? '<br>' + ui.btn('link:' + s.open, ui.esc(m.link), { free: true, tiny: true, cls: 'sms-link', label: '문자 속 링크 (연습용, 아무 곳에도 가지 않음)' }) : '') +
      '<span class="sms-time">' + m.time + '</span></div>';
    if (!a) {
      h += '<p class="k-text"><b>이 문자, 어떻게 생각하세요?</b></p><div class="k-grid">' +
        ui.btn('judge:safe', '안전해요', { cls: 'big' }) + ui.btn('judge:sus', '의심돼요', { cls: 'big' }) + '</div>';
    } else {
      const ok = a === m.truth;
      h += '<div class="sms-result ' + (ok ? 'ok' : 'no') + '"><p class="k-title">' + (ok ? '맞았어요!' : '다시 볼까요?') + '</p>' +
        '<p class="k-text">이 문자는 <b>' + (m.truth === 'sus' ? '의심해야 하는 가짜 문자' : '안전한 문자') + '</b>예요.</p>' +
        (m.tags.length ? '<p class="sms-tags">' + m.tags.map(function (t) { return '<span>' + TAGS[t] + '</span>'; }).join('') + '</p>' : '') +
        '<p class="k-text" style="text-align:left">' + m.why + '</p></div>' +
        ui.btn('back', s.last ? '정리 보러 가기' : '문자함으로', { cls: 'primary' });
    }
    return h + '</div>';
  }

  function msgStep(i) {
    function id(s) { return s.m.msgs[i]; }
    function target(s) {
      if (s.screen === 'link') return 'link-back';
      if (s.open !== id(s)) return 'open:' + id(s);
      if (!s.ans[id(s)]) return 'judge:' + MSGS[id(s)].truth;
      return 'back';
    }
    return {
      skip: function (s) { return i >= s.m.msgs.length; },
      say: function (s) {
        const t = target(s), m = MSGS[id(s)];
        if (t === 'link-back') return '이런 링크는 누르면 안 돼요. ‘문자로 돌아가기’를 눌러요.';
        if (t.indexOf('open:') === 0) return (i + 1) + '번째 문자예요. ‘' + m.from + '’ 문자를 눌러 열어요.';
        if (t.indexOf('judge:') === 0) return '천천히 읽어 보세요. ' + m.hint;
        return '설명을 읽고 아래 ‘' + (s.last ? '정리 보러 가기' : '문자함으로') + '’를 눌러요.';
      },
      ask: function (s) {
        const t = target(s), m = MSGS[id(s)];
        if (t === 'link-back') return '이런 링크는 누르면 안 돼요. ‘문자로 돌아가기’를 눌러요.';
        if (t.indexOf('open:') === 0) return (i + 1) + '번째 문자 ‘' + m.from + '’를 열어요.';
        if (t.indexOf('judge:') === 0) return '이 문자가 안전한지, 의심되는지 골라요. 보낸 번호·링크·요구하는 것을 보세요.';
        return '설명을 읽고 다음으로 가요.';
      },
      target: target,
      choose: function (a, s) { return s.open === id(s) && !s.ans[id(s)] && (a === 'judge:safe' || a === 'judge:sus'); },
      set: function (a, s) { if (a === 'judge:safe' || a === 'judge:sus') s.ans[id(s)] = a.slice(6); },
      apply: function (a, s) {
        if (a.indexOf('open:') === 0) { s.open = a.slice(5); s.screen = 'msg'; s.last = i === s.m.msgs.length - 1; }
        else if (a === 'link-back') s.screen = 'msg';
        else if (a === 'back') { s.open = null; s.screen = s.last ? 'summary' : 'inbox'; }
      },
      done: function (s) { return !!s.ans[id(s)] && s.open === null; },
      wrong: function (a, s) {
        if (a.indexOf('open:') === 0) return '위에서부터 차례로 봐요. ‘' + MSGS[id(s)].from + '’ 문자를 눌러요.';
        if (a === 'back') return '먼저 ‘안전해요’나 ‘의심돼요’ 중 하나를 골라요.';
        return null;
      },
      print: function (s) {
        const m = MSGS[id(s)];
        return [(i + 1) + '. ' + m.from + (m.intl ? '(국제발신)' : m.saved ? '(저장된 연락처)' : '(저장 안 된 번호)') + ' — ' + m.topic + (m.link ? ', 링크 있음' : ''),
          '‘' + judgeWord(m.truth) + '’' + (m.tags.length ? ' · ' + m.tags.map(function (t) { return TAGS[t]; }).join(', ') : ' · 링크·돈 요구 없음')];
      },
    };
  }

  const steps = [
    { say: '휴대폰에 문자가 여러 개 왔어요. 진짜도 있고 가짜도 있어요. ‘문자함 열기’를 눌러요.', ask: '문자함을 열어요.', target: 'start',
      apply: function (a, s) { s.screen = 'inbox'; }, print: ['연습용 문자 앱 첫 화면.', '‘문자함 열기’를 누른다.'] },
  ];
  for (let i = 0; i < MAX; i++) steps.push(msgStep(i));
  steps.push({ say: '마지막으로 ‘의심될 때 할 일’을 함께 읽어요. 다 읽었으면 ‘다 봤어요’를 눌러요.', target: 'finish',
    print: ['‘의심될 때 할 일’ 정리.', '링크 누르지 않기 · 가족은 원래 번호로 전화 · 피해가 나면 112 · 스팸 신고·상담 118.'] });

  DP.register({
    id: 'smishing',
    title: '가짜 문자 구별하기',
    place: '연습용 문자함',
    banner: '연습용 화면이에요. 문자·번호·주소는 모두 가짜이고, 링크를 눌러도 아무 곳에도 가지 않아요.',
    summary: '휴대폰 문자함에서 택배·자녀 사칭·지원금·카드·건강보험 문자를 보고 진짜인지 가짜인지 골라요.',
    level: '쉬움',
    device: 'phone',
    theme: { brand: '#3d4b5c', ink: '#ffffff', soft: '#eceff3' },
    tips: [
      '모르는 번호(특히 ‘국제발신’)가 링크를 보내면 누르지 마세요. 앱 설치도 하지 마세요.',
      '가족이 문자로 돈·카드·신분증 사진을 달라고 하면 원래 번호로 직접 전화해서 확인하세요.',
      '피해가 났으면 112(경찰), 스팸·의심 문자 신고·상담은 118(한국인터넷진흥원)이에요.',
    ],
    missions: [
      mission('m1', '문자함 전체', '받은 문자 10개를 모두 열어 보고, 안전한지 의심되는지 골라요.', ALL),
      mission('m2', '위쪽 문자 5개', '문자함 위쪽 5개(택배·자녀·병원·지원금·딸)를 골라 봐요.', ALL.slice(0, 5)),
      mission('m3', '아래쪽 문자 5개', '문자함 아래쪽 5개(카드 두 개·건강보험·택배·부고)를 골라 봐요.', ALL.slice(5)),
    ],
    check: ALL.map(function (id) {
      return { key: 'k_' + id, label: MSGS[id].topic + ' (' + MSGS[id].from + ')', get: function (s) { return s.ans[id] || null; }, show: judgeWord };
    }),
    init: function () { return { screen: 'intro', open: null, ans: {}, last: false }; },
    onFree: function (a, s) {
      if (a.indexOf('link:') === 0) {
        s.screen = 'link';
        return '잘 알아 두세요. 이런 링크를 누르면 안 돼요. 연습이라 아무 곳에도 가지 않았어요. ‘문자로 돌아가기’를 눌러요.';
      }
    },
    steps: steps,
    render: render,
  });
})();
