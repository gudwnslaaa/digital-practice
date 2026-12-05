/* 디지털 연습장 — 모든 연습이 같이 쓰는 틀
 *
 * 연습 하나는 DP.register({ ... }) 로 등록한다.
 *   id, title, place(가상 가게 이름), summary, level, device('kiosk'|'phone'), banner?,
 *   theme: { brand, ink, soft }, tips: [인쇄용 알아둘 점],
 *   timer?: 화면마다 남은 시간(초). 키오스크처럼 가만히 있으면 처음으로 돌아가는 기계에 쓴다.
 *   missions: [{ id, title, text, ...정답 값 }]  첫 번째가 '알려 주며 하기' 와 인쇄 설명의 기본 오늘의 과제
 *   check: [{ key, label, show(v), get?(state) }]  혼자서 해 보기가 끝나면 오늘의 과제 값과 비교할 것
 *   init(): 처음 상태 (엔진이 state.m 에 지금 오늘의 과제를 넣어 준다), render(state, ui): 화면 HTML,
 *   onFree(act, state): 틀린 것도 맞은 것도 아닌 '둘러보기' 누름 (선택),
 *   steps: [{
 *     say      알려 주며 하기 안내 (문자열 또는 state => 문자열)
 *     ask?     혼자서 해 보기 때 안내 (정답을 말하지 않는 물음)
 *     target   반짝일 버튼 이름 (또는 state => 이름)
 *     accept?  (act, state) => 이 단계에서 맞게 누른 것인지 (없으면 act === target)
 *     choose?  (act, state) => 오늘의 과제와 다를 수는 있어도 '고를 수 있는' 버튼인지.
 *              혼자서 해 보기: 받아들여 진행하고, 끝에 오늘의 과제와 비교한다.
 *              알려 주며 하기: 화면은 바뀌지만 '되돌리기'를 눌러 돌아가게 한다.
 *     apply?, done?, note?, wrong?, skip?(state) => 이 단계를 건너뛸지
 *     print: [화면 설명, 할 일]
 *   }]
 * 화면 안 버튼에는 data-act="이름" 을 붙인다. 둘러보기용 버튼은 data-free="1".
 */
(function () {
  'use strict';

  const query = new URLSearchParams(location.search);

  // ---------- 저장 (이 기기에만) ----------
  // 저장이 막힌 기기(사생활 보호 창 등)에서는 이 페이지를 닫을 때까지만 기억한다
  const memory = {};
  const store = {
    get(key, fallback) {
      try {
        const v = window.localStorage.getItem('dp:' + key);
        if (v != null) return JSON.parse(v);
      } catch (e) { /* 아래로 */ }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { window.localStorage.setItem('dp:' + key, JSON.stringify(value)); } catch (e) { /* 저장 안 되는 기기: 그냥 넘어감 */ }
    },
    remove(key) {
      delete memory[key];
      try { window.localStorage.removeItem('dp:' + key); } catch (e) { /* 무시 */ }
    },
  };

  // ---------- 어떤 기기·앱에서 열었는지 ----------
  // ?ua=kakao-android / kakao-ios 로 카카오톡 안내를 미리 볼 수 있다 (강사 확인용)
  const UA = navigator.userAgent || '';
  const fakeUA = query.get('ua') || '';
  const env = {
    kakao: fakeUA ? /^kakao/.test(fakeUA) : /KAKAOTALK/i.test(UA),
    android: fakeUA ? fakeUA === 'kakao-android' : /Android/i.test(UA),
    ios: fakeUA ? fakeUA === 'kakao-ios' : (/iPhone|iPad|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)),
  };
  // 안드로이드 카카오톡 안 브라우저는 speechSynthesis 가 있어 보여도 소리가 안 나는 일이 많아 늘 '크롬으로 열기'를 권한다
  env.kakaoAndroid = env.kakao && env.android;
  env.tts = 'speechSynthesis' in window && !env.kakaoAndroid;

  const practices = [];
  const byId = {};
  function register(p) { practices.push(p); byId[p.id] = p; }
  function missionsOf(p) { return p.missions && p.missions.length ? p.missions : [{ id: 'm1', title: p.title, text: p.summary }]; }

  // ---------- 설정: 글씨 크기, 소리 ----------
  const settings = {
    get size() { return store.get('size', 1); },   // 처음 쓰는 기기는 '크게'
    set size(v) { store.set('size', v); applySettings(); },
    get voice() { return store.get('voice', true); },
    set voice(v) { store.set('voice', !!v); applySettings(); },
    get slow() { return store.get('slow', false); },          // 말 빠르기: 천천히
    set slow(v) { store.set('slow', !!v); applySettings(); },
  };
  function applySettings() {
    document.documentElement.dataset.size = String(settings.size);
    document.querySelectorAll('[data-size-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.sizeBtn) === settings.size));
    });
    document.querySelectorAll('[data-slow-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String((b.dataset.slowBtn === '1') === settings.slow));
    });
    document.querySelectorAll('[data-voice-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String((b.dataset.voiceSet === '1') === settings.voice));
    });
  }
  function bindSettingButtons(root) {
    root.querySelectorAll('[data-size-btn]').forEach(function (b) {
      b.addEventListener('click', function () { settings.size = Number(b.dataset.sizeBtn); positionHint(); });
    });
    root.querySelectorAll('[data-slow-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        settings.slow = b.dataset.slowBtn === '1';
        speak(settings.slow ? '이제 천천히 말할게요.' : '보통 빠르기로 말할게요.', true);
      });
    });
    root.querySelectorAll('[data-voice-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        const on = b.dataset.voiceSet === '1';
        if (on === settings.voice) return;
        settings.voice = on;
        if (on) speak('소리 안내를 켰어요.'); else stopSpeak();
      });
    });
    applySettings();
  }

  // ---------- 선 아이콘 (24×24, 선 굵기는 CSS .ico) ----------
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4v4.5h4.5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    speaker: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>',
    mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 10l4 4M20 10l-4 4"/>',
    replay: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>',
    hint: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.5.4.8 1 .8 1.7V16h4.8v-.8c0-.7.3-1.3.8-1.7A5.5 5.5 0 0 0 12 3.5z"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    guided: '<path d="M5 12h10M11 6l6 6-6 6"/><circle cx="19.5" cy="12" r="0.6"/>',
    solo: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5a7 7 0 0 1 14 0"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4.5h11l-2 4 2 4H5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    smishing: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M12 8.5v3.5M12 14.5h.01"/>',
    swap: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
    sms: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 20.5h1M20.5 14v1"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    teacher: '<rect x="3.5" y="4" width="17" height="11" rx="1.5"/><path d="M8 20l4-5 4 5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    cafe: '<path d="M4.5 8.5h11V13a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M15.5 9.5H17a2.5 2.5 0 0 1 0 5h-1.5"/><path d="M8 3.5v2M12 3.5v2"/><path d="M4 21h13"/>',
    fastfood: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3.5 14.5h17"/><path d="M4.5 17.5h15v.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/>',
    train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12"/><path d="M9 13.5h.01M15 13.5h.01"/><path d="M8.5 21l2-4M15.5 21l-2-4"/>',
    hospital: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    atm: '<path d="M3.5 9.5L12 4l8.5 5.5"/><path d="M6 10v7.5M10 10v7.5M14 10v7.5M18 10v7.5"/><path d="M3.5 20h17"/>',
    delivery: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><path d="M10 8h4M10 11h4"/>',
    cinema: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18M3 14.5h18M7.5 5v4.5M16.5 5v4.5M7.5 14.5V19M16.5 14.5V19"/>',
    civil: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    mart: '<path d="M3 4.5h2.5l2.2 10.5h10.3l2-7.5H6.6"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>',
    hospay: '<path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
    quit: '<path d="M6 6l12 12M18 6L6 18"/>',
    subway: '<rect x="5.5" y="3" width="13" height="14" rx="3.5"/><path d="M5.5 11h13"/><path d="M9 14h.01M15 14h.01"/><path d="M9 3.5v7.5M15 3.5v7.5"/><path d="M8 21l2-4M16 21l-2-4"/>',
  };
  function icon(name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS[String(name).replace(/-b$/, '')] || '') + '</svg>';
  }
  function paintIcons(root) {
    root.querySelectorAll('i[data-ico]').forEach(function (n) { n.outerHTML = icon(n.dataset.ico); });
  }

  // ---------- 음성 안내 (브라우저 TTS) ----------
  let koVoice = null;
  function pickVoice() {
    try {
      const list = window.speechSynthesis.getVoices();
      koVoice = list.find(function (v) { return /ko/i.test(v.lang); }) || null;
    } catch (e) { koVoice = null; }
  }
  if (env.tts) {
    pickVoice();
    try { window.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { /* 무시 */ }
  }
  function plain(text) {
    return String(text).replace(/<[^>]+>/g, ' ')
      // 기호는 소리로 읽기 어려우니 말로 바꾼다
      .replace(/‘\+’를/g, '더하기 버튼을').replace(/‘[−-]’를/g, '빼기 버튼을')
      .replace(/‘\+’/g, '더하기 버튼').replace(/‘[−-]’/g, '빼기 버튼')
      .replace(/(\d{1,2}):(\d{2})/g, function (m, h, mm) { return h + '시 ' + (mm === '00' ? '' : Number(mm) + '분'); })
      .replace(/[↩]/g, '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  // ---------- 녹음 음성 (있으면 mp3, 없으면 기계 음성) ----------
  // audio/lines.csv 에 '파일이름,"문장"' 이 있고 audio/파일이름.mp3 가 있으면 그 파일을 튼다.
  // 파일이 없거나 재생이 안 되면 그 자리에서 기계 음성으로 읽는다(한 번 없던 파일은 다시 찾지 않음).
  let lineMap = null, player = null, speakHook = null;
  const missingAudio = {};
  function parseCsv(t) {
    const map = {};
    t.split(/\r?\n/).slice(1).forEach(function (line) {
      const m = line.match(/^([^,]+),"((?:[^"]|"")*)"$/);
      if (m) map[m[2].replace(/""/g, '"')] = m[1];
    });
    return map;
  }
  if (/^https?:$/.test(location.protocol) && window.fetch) {
    fetch('audio/lines.csv').then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { lineMap = t ? parseCsv(t) : {}; }).catch(function () { lineMap = {}; });
  }
  function audioFile(text) { return lineMap ? lineMap[plain(text)] || null : null; }
  function stopAudio() { if (player) { try { player.pause(); } catch (e) { /* 무시 */ } player = null; } }
  function speak(text, force, onstart) {
    const line = plain(text);
    if (speakHook) speakHook(line);
    if (!settings.voice && !force) return false;
    const file = lineMap && lineMap[line];
    if (file && !missingAudio[file] && window.Audio) {
      stopAudio(); stopTts();
      const a = new Audio('audio/' + encodeURIComponent(file) + '.mp3');
      player = a;
      a.playbackRate = settings.slow ? 0.85 : 1;
      let failed = false;
      const fallback = function () {
        if (failed || player !== a) return;
        failed = true; missingAudio[file] = true; player = null;
        ttsSpeak(line, onstart);
      };
      a.addEventListener('error', fallback);
      a.addEventListener('playing', function () { if (onstart) onstart(); });
      const p = a.play();
      if (p && p.catch) p.catch(fallback);
      return true;
    }
    stopAudio();
    return ttsSpeak(line, onstart);
  }
  function stopTts() { try { window.speechSynthesis.cancel(); } catch (e) { /* 무시 */ } }
  function ttsSpeak(line, onstart) {
    if (!env.tts) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(line);
      u.lang = 'ko-KR';
      u.rate = settings.slow ? 0.72 : 0.9;
      if (koVoice) u.voice = koVoice;
      if (onstart) u.onstart = onstart;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; /* 소리가 안 되는 기기 */ }
  }
  function stopSpeak() { stopAudio(); stopTts(); }

  // 소리가 안 나올 때 보여 줄 안내 (카카오톡 안 브라우저 등)
  function soundAdvice() {
    if (env.kakaoAndroid) {
      return { level: 'strong', text: '카카오톡 안에서는 소리 안내가 안 나와요. 글씨 안내는 그대로 볼 수 있어요. 소리를 들으려면 ‘크롬으로 열기’를 눌러 주세요.', chrome: true };
    }
    if (env.kakao && env.ios) {
      return { level: 'soft', text: '소리가 안 나오면 휴대폰 옆 무음 스위치를 끄고 소리를 키워 보세요. 그래도 안 되면 화면 아래 메뉴(⋯ 또는 공유 버튼)에서 ‘Safari로 열기’를 눌러 주세요.' };
    }
    if (!env.tts) {
      return { level: 'strong', text: '이 인터넷 앱에서는 소리 안내가 안 나와요. 크롬·삼성 인터넷·사파리로 열면 소리가 나와요. 글씨 안내는 그대로 볼 수 있어요.' };
    }
    return null;
  }
  function cleanHref() { return location.href.replace(/([?&])ua=[^&]*&?/, '$1').replace(/[?&]$/, ''); }
  function chromeUrl() {
    if (env.kakao) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(cleanHref());
    const u = cleanHref().replace(/^https?:\/\//, '');
    return 'intent://' + u + '#Intent;scheme=' + (location.protocol === 'http:' ? 'http' : 'https') + ';package=com.android.chrome;end';
  }
  // 소리가 실제로 안 나왔을 때(2초 안에 말이 시작되지 않음) 어떤 브라우저든 보여 줄 안내
  function noSoundAdvice() {
    const a = soundAdvice();
    if (a && a.chrome) return a;
    if (env.android) return { level: 'strong', text: '목소리가 나오지 않았어요. 휴대폰 소리를 키워 보고, 그래도 안 되면 ‘크롬으로 열기’를 눌러 주세요. 글씨 안내는 그대로 볼 수 있어요.', chrome: true };
    return a || { level: 'strong', text: '목소리가 나오지 않았어요. 휴대폰 소리를 키워 보고, 그래도 안 되면 크롬·삼성 인터넷·사파리로 열어 주세요. 글씨 안내는 그대로 볼 수 있어요.' };
  }
  function adviceHtml(a) {
    return '<span>' + esc(a.text) + '</span>' + (a.chrome ? ' <a class="tool primary" href="' + esc(chromeUrl()) + '">' + icon('external') + '크롬으로 열기</a>' : '');
  }
  // 첫 화면·연습 화면 위쪽에 안내 띠를 붙인다
  function showNotices(after) {
    const a = soundAdvice();
    if (!a || !after) return;
    const box = document.createElement('div');
    box.className = 'notice ' + a.level;
    box.setAttribute('role', 'status');
    box.innerHTML = '<p>' + esc(a.text) + '</p>' +
      (a.chrome ? '<a class="tool primary" href="' + esc(chromeUrl()) + '">' + icon('external') + '크롬으로 열기</a>' : '') +
      '<button type="button" class="tool" data-notice-close>닫기</button>';
    box.querySelector('[data-notice-close]').addEventListener('click', function () { box.remove(); positionHint(); });
    after.insertAdjacentElement('afterend', box);
  }
  // 첫 화면 '소리 들어 보기': 2초 안에 실제로 말이 시작되지 않으면(onstart 없음) 어떤 브라우저든 같은 안내를 보인다
  function soundCheck(out) {
    let started = false;
    const ok = speak('소리 확인이에요. 이 목소리가 들리면 연습할 준비가 끝났어요.', true, function () { started = true; });
    out.className = 'sound-result';
    function fail() { out.innerHTML = adviceHtml(noSoundAdvice()); out.classList.add('warn'); }
    if (!ok) { fail(); return; }
    out.textContent = '목소리가 나오는 중이에요…';
    setTimeout(function () {
      if (started) {
        const a = soundAdvice();
        out.textContent = '목소리가 들리면 준비 끝이에요. 안 들리면 휴대폰 옆 소리 버튼으로 소리를 키워 보세요.' + (a ? ' ' + a.text : '');
      } else fail();
    }, 2000);
  }

  // ---------- 손떨림 대비: 같은 버튼을 0.4초 안에 또 누르면 무시 ----------
  let noDebounce = false;
  let lastKey = null, lastAt = 0;
  document.addEventListener('click', function (ev) {
    if (noDebounce) return;
    const b = ev.target.closest && ev.target.closest('button, a');
    if (!b) return;
    // 화면이 다시 그려지면 버튼이 새로 만들어지니, 연습 화면 버튼은 이름으로 같은 버튼인지 본다
    const key = b.dataset.act ? 'act:' + b.dataset.act : b;
    const now = Date.now();
    if (key === lastKey && now - lastAt < 400) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    lastKey = key; lastAt = now;
  }, true);

  // ---------- 완료 기록 ----------
  function records() { return store.get('records', {}); }
  function saveRecord(id, mode, seconds, missionId, success) {
    const all = records();
    const r = all[id] || { guided: 0, solo: 0, best: null, last: null };
    r[mode] = (r[mode] || 0) + 1;
    if (mode === 'solo' && success && (r.best == null || seconds < r.best)) r.best = seconds;
    if (mode === 'solo' && success && missionId) {
      r.missions = r.missions || {};
      r.missions[missionId] = true;
    }
    r.last = new Date().toISOString();
    all[id] = r;
    store.set('records', all);
    // 강사용 '오늘 수업 기록'용: 날짜(이 기기 시각)·연습·방법·걸린 초·과제 성공만 (이름 같은 개인정보 없음)
    const log = store.get('log', []);
    log.push({ d: localDay(), id: id, mode: mode, secs: seconds, ok: mode === 'solo' ? !!success : null });
    store.set('log', log.slice(-500));
    return r;
  }
  function localDay(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayLog(day) { return store.get('log', []).filter(function (x) { return x.d === (day || localDay()); }); }
  function clearRecords() { store.remove('records'); store.remove('log'); }

  // ---------- 화면 부품 만들기 ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  const ui = {
    esc: esc,
    won: function (n) { return n.toLocaleString('ko-KR') + '원'; },
    // opts: cls, free(둘러보기), label(읽어 줄 이름), style, disabled, tiny(일부러 작게 — 진짜 기계 흉내)
    btn: function (act, label, opts) {
      opts = opts || {};
      const cls = ['k-btn'].concat(opts.cls ? [opts.cls] : []).concat(opts.tiny ? ['tiny'] : []).join(' ');
      return '<button type="button" class="' + cls + '" data-act="' + esc(act) + '"' +
        (opts.free ? ' data-free="1"' : '') +
        (opts.tiny ? ' data-tiny="1"' : '') +
        (opts.label ? ' aria-label="' + esc(opts.label) + '"' : '') +
        (opts.style ? ' style="' + esc(opts.style) + '"' : '') +
        (opts.disabled ? ' disabled' : '') + '>' + label + '</button>';
    },
    // − 숫자 + (small: 진짜 기계처럼 작은 버튼)
    qty: function (key, n, label, small) {
      return '<span class="k-qty' + (small ? ' small' : '') + '">' +
        ui.btn(key + ':-', '−', { label: label + ' 하나 빼기', tiny: small }) + '<b>' + n + '</b>' +
        ui.btn(key + ':+', '+', { label: label + ' 하나 더하기', tiny: small }) + '</span>';
    },
    // 끼어드는 물음 창 (추가 상품 권유 등): 큰 버튼 하나, 작은 글씨 버튼 하나
    popup: function (title, text, big, small) {
      return '<div class="k-body k-pop"><div class="k-pop-card"><p class="k-title">' + title + '</p>' +
        (text ? '<p class="k-text">' + text + '</p>' : '') +
        ui.btn(big[0], big[1], { cls: 'primary big' }) +
        ui.btn(small[0], small[1], { cls: 'link', tiny: true }) + '</div></div>';
    },
    keypad: function (opts) {
      opts = opts || {};
      let h = '<div class="k-keypad">';
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (d) { h += ui.btn('key:' + d, d); });
      h += ui.btn('key:del', '지우기', { cls: 'ghost', label: '한 글자 지우기' });
      h += ui.btn('key:0', '0');
      h += opts.ok ? ui.btn(opts.ok, '확인', { cls: 'primary' }) : '<span></span>';
      return h + '</div>';
    },
    mark: '',
    top: function (name, right) {
      const clean = String(name).replace(EMOJI, '').trim();
      return '<div class="k-top">' + (ui.mark ? '<span class="k-mark" aria-hidden="true">' + esc(ui.mark) + '</span>' : '') + clean + (right ? '<small>' + right + '</small>' : '') + '</div>';
    },
  };

  // ---------- 단계 도우미 ----------
  // 여러 개 중 하나 고르기: map = { 버튼이름: 값 }. 정답은 지금 과제에 나온 값.
  function pick(key, map) {
    return {
      target: function (s) {
        const want = JSON.stringify(s.m[key]);
        return Object.keys(map).find(function (a) { return JSON.stringify(map[a]) === want; });
      },
      choose: function (a) { return Object.prototype.hasOwnProperty.call(map, a); },
      set: function (a, s) { s[key] = map[a]; },
    };
  }
  // − 숫자 + 로 과제에 나온 수만큼 맞추고 next 를 누르는 단계
  function countStep(o) {
    const min = o.min == null ? 1 : o.min, max = o.max == null ? 9 : o.max;
    function goal(s) { return s.m[o.key] == null ? o.base : s.m[o.key]; }
    function target(s) {
      const want = goal(s);
      return s[o.key] < want ? o.key + ':+' : s[o.key] > want ? o.key + ':-' : o.next;
    }
    return {
      say: o.say, ask: o.ask, print: o.print, wrong: o.wrong,
      target: target,
      choose: function (a) { return a === o.key + ':+' || a === o.key + ':-' || a === o.next; },
      apply: function (a, s) {
        if (a === o.key + ':+') s[o.key] = Math.min(max, s[o.key] + 1);
        else if (a === o.key + ':-') s[o.key] = Math.max(min, s[o.key] - 1);
        else { s._next = true; if (o.onNext) o.onNext(s); }
      },
      done: function (s) { const d = !!s._next; delete s._next; return d; },
    };
  }

  // ---------- 연습 실행 ----------
  let P = null;          // 지금 연습
  let mode = 'guided';   // guided: 알려 주며 하기 / solo: 혼자서 해 보기
  let missionIndex = 0;
  let state = null;
  let stepIndex = 0;
  let wrongInStep = 0;
  let wrongTotal = 0;
  let startedAt = 0;
  let finished = false;
  let showHintOnce = false;
  let doneTimer = 0;
  let demoHist = [], demoSnap = null; // 강사 시연용 '이전 단계'
  let undoSnap = null;
  let lastAct = null;    // 마지막에 누른 화면 버튼 (키보드 초점 되찾기용)   // 알려 주며 하기에서 다른 것을 골라 화면이 바뀌었을 때, 돌아갈 상태
  let noRecord = false;  // 자동 점검 때는 기록하지 않음
  let els = {};

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function resolve(v) { return typeof v === 'function' ? v(state) : v; }
  function currentStep() { return P.steps[stepIndex]; }
  function currentTarget() { const s = currentStep(); return s ? resolve(s.target) : null; }
  function mission() { return missionsOf(P)[missionIndex]; }
  function skipAhead() {
    while (stepIndex < P.steps.length && P.steps[stepIndex].skip && P.steps[stepIndex].skip(state)) stepIndex++;
  }
  function stepsLeft() {
    let n = 0;
    for (let i = stepIndex; i < P.steps.length; i++) if (!(P.steps[i].skip && i > stepIndex && P.steps[i].skip(state))) n++;
    return n;
  }

  function start(id, m, mi) {
    P = byId[id];
    if (!P) { location.href = 'index.html'; return; }
    mode = m === 'solo' ? 'solo' : 'guided';
    missionIndex = mode === 'solo' ? Math.max(0, Math.min(missionsOf(P).length - 1, mi || 0)) : 0;
    ui.mark = (P.place || P.title).charAt(0);
    state = P.init();
    state.m = clone(mission());
    stepIndex = 0; wrongInStep = 0; wrongTotal = 0; finished = false; showHintOnce = false; undoSnap = null;
    demoHist = []; demoSnap = null;
    skipAhead();
    startedAt = Date.now();
    document.title = P.title + ' 연습 — 디지털 연습장';
    els.title.textContent = P.title;
    els.device.classList.toggle('phone', P.device === 'phone');
    els.bannerText.textContent = P.banner || '연습용 화면이에요. 여기서 누른 것은 진짜로 되지 않아요.';
    const t = P.theme || {};
    els.screen.style.setProperty('--brand', t.brand || '#2f5d9e');
    els.screen.style.setProperty('--brand-ink', t.ink || '#ffffff');
    els.screen.style.setProperty('--brand-soft', t.soft || '#eaf0f8');
    els.modeBadge.textContent = mode === 'solo' ? '혼자서 해 보기' : '알려 주며 하기';
    els.modeBadge.classList.toggle('solo', mode === 'solo');
    els.mission.hidden = mode !== 'solo';
    if (mode === 'solo') els.mission.innerHTML = icon('flag') + '<span><b>오늘의 과제</b> ' + esc(mission().text) + '</span>';
    clearTimeout(doneTimer);
    els.done.hidden = true;
    els.start.hidden = true;
    resetTimer();
    render();
    showStep(true);
  }

  function render() {
    els.screen.innerHTML = P.render(state, ui);
    els.screen.appendChild(els.warn);
    els.screen.appendChild(els.ring);
    els.screen.appendChild(els.tag);
    positionHint();
  }

  function showStep(speakIt, extra) {
    const s = currentStep();
    if (!s) return;
    const say = resolve(mode === 'solo' && s.ask ? s.ask : s.say);
    // 건너뛰는 단계(오늘의 과제에 없는 것)는 세지 않는다
    let before = 0;
    for (let i = 0; i < stepIndex; i++) if (!(P.steps[i].skip && P.steps[i].skip(state))) before++;
    const total = before + stepsLeft();
    els.count.textContent = before === 0 ? '시작해요' : stepsLeft() <= 3 ? '거의 다 왔어요' : (before + 1) > total / 2 ? '절반 넘었어요' : '잘하고 있어요';
    els.bar.style.width = Math.round(before / total * 100) + '%';
    els.progress.setAttribute('aria-valuenow', String(before + 1));
    els.progress.setAttribute('aria-valuemax', String(total));
    els.progress.setAttribute('aria-label', '전체 ' + total + '단계 중 ' + (before + 1) + '단계');
    els.say.innerHTML = say;
    els.sub.className = 'say-sub';
    els.sub.innerHTML = '';
    if (mode === 'guided') {
      els.sub.innerHTML = '노란 테두리가 있는 곳을 눌러 보세요.';
      els.sub.className = 'say-sub default';
    }
    if (extra) { els.sub.className = 'say-sub soft'; els.sub.innerHTML = extra; }
    if (undoSnap) {
      // 다른 것을 눌러 화면이 넘어갔을 때는 다음 단계 안내 대신 '되돌리기'만 알려 준다
      els.say.innerHTML = '괜찮아요, 다시 해 볼까요?';
      els.sub.className = 'say-sub soft';
      els.sub.innerHTML = extra && extra.indexOf('되돌리기') >= 0 && extra.indexOf('괜찮아요, 다시') !== 0 ? extra : '다른 것을 눌러서 화면이 넘어갔어요. ‘↩ 되돌리기’를 누르면 바로 전 화면으로 돌아가요.';
    }
    els.hintBtn.hidden = !(mode === 'solo' && wrongInStep >= 3);
    els.undo.hidden = !undoSnap;
    els.undo.classList.toggle('attention', !!undoSnap);
    if (els.demoBox) {
      els.demoBox.hidden = !(demo && mode === 'guided');
      els.demoPrev.disabled = !demoHist.length;
    }
    positionHint(true);
    if (speakIt) speak(say);
    focusNext(lastAct);
  }

  // ---------- 키보드만으로 쓰기 ----------
  // Tab·Enter 로 쓰는 사람: 화면이 다시 그려질 때마다 초점이 맨 위로 튀지 않게 다음 누를 곳으로 옮긴다.
  let keyboard = false;
  document.addEventListener('keydown', function (e) { if (/^(Tab|Enter| |Arrow)/.test(e.key)) keyboard = true; }, true);
  document.addEventListener('pointerdown', function () { keyboard = false; }, true);
  function focusNext(prevAct) {
    if (!keyboard || !els.screen || finished || !els.start.hidden || !els.done.hidden) return;
    let el = null;
    if (warnOn) el = els.warn.querySelector('[data-sys]');
    else if (undoSnap) el = els.undo;
    else {
      const t = currentTarget();
      if (hintVisible() && t) el = els.screen.querySelector('[data-act="' + cssEsc(t) + '"]');
      if (!el && prevAct) el = els.screen.querySelector('[data-act="' + cssEsc(prevAct) + '"]:not([disabled])');
      if (!el) el = els.screen.querySelector('[data-act]:not([disabled])');
    }
    if (el && document.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  let instantScroll = false; // 자동 점검용: 부드러운 스크롤 대신 바로
  // '바로 누를 곳으로' 건너뛰기 링크: 지금 눌러야 할 곳(시간 경고면 '계속하기', 되돌리기를 기다리면 '되돌리기')으로 초점
  function focusTarget() {
    keyboard = true;
    focusNext(lastAct);
    return document.activeElement;
  }
  function hintVisible() { return mode === 'guided' || showHintOnce; }

  function hideHint() { els.ring.classList.remove('on'); els.tag.classList.remove('on'); }
  function positionHint(scroll) {
    if (!P || finished || !els.ring) { if (els.ring) hideHint(); return; }
    let el;
    if (warnOn) el = els.warn.querySelector('[data-sys]');   // 시간 경고 창이 떠 있으면 '계속하기'
    else if (undoSnap) el = null;                             // 되돌리기를 기다리는 중
    else {
      const target = currentTarget();
      el = target && els.screen.querySelector('[data-act="' + cssEsc(target) + '"]');
    }
    if (!el || !hintVisible()) { hideHint(); return; }
    if (scroll) {
      // 휴대폰에서는 안내 칸이 위에 붙어 있으니, 그 아래 남은 곳의 가운데로 버튼을 데려온다
      const r = el.getBoundingClientRect();
      const guide = document.querySelector('.guide');
      const gr = guide && guide.getBoundingClientRect();
      const side = gr && gr.right <= r.left + 1;   // 가로 화면: 안내 칸이 왼쪽 띠로 옆에 있음
      const topLimit = guide && !side && matchMedia('(max-width: 999px)').matches ? guide.offsetHeight + 12 : 0;
      if (r.top < topLimit || r.bottom > window.innerHeight) {
        const room = window.innerHeight - topLimit;
        const dy = r.top - (topLimit + Math.max(0, (room - r.height) / 2));
        window.scrollBy({ top: dy, behavior: instantScroll || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        setTimeout(positionHint, 450);
      }
    }
    const sr = els.screen.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const pad = 7;
    Object.assign(els.ring.style, {
      left: (r.left - sr.left - pad) + 'px', top: (r.top - sr.top - pad + els.screen.scrollTop) + 'px',
      width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px',
    });
    els.ring.classList.add('on');
    els.tag.textContent = '여기';
    els.tag.classList.add('on');
    // 테두리 오른쪽 위 모서리에 걸쳐 둔다 (위 글씨를 덜 가리게)
    const tagH = els.tag.offsetHeight || 28;
    let top = r.top - sr.top - pad - tagH / 2;
    if (top < 2) top = r.bottom - sr.top + pad - tagH / 2;
    let left = r.right - sr.left - (els.tag.offsetWidth || 80) + 4;
    left = Math.max(4, Math.min(left, sr.width - (els.tag.offsetWidth || 80) - 4));
    Object.assign(els.tag.style, { left: left + 'px', top: (top + els.screen.scrollTop) + 'px' });
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'); }

  function onScreenClick(ev) {
    if (finished) return;
    if (ev.target.closest('[data-sys]')) {   // 시간 경고 창의 '계속하기'
      resetTimer();
      showStep(false, mode === 'guided' ? '잘했어요! 시간이 다시 늘어났어요. 이어서 해 볼까요?' : null);
      return;
    }
    const el = ev.target.closest('[data-act]');
    if (!el || !els.screen.contains(el) || el.disabled) return;
    if (warnOn) {
      showStep(false, '먼저 ‘계속하기’를 눌러 주세요. 그래야 이어서 할 수 있어요.');
      speak(els.sub.textContent);
      return;
    }
    resetTimer(); // 화면을 누르면 시간이 다시 처음부터 (진짜 기계처럼)
    lastAct = el.dataset.act;
    act(el.dataset.act, el.dataset.free === '1', el);
  }

  function shake(el) { if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }

  function proceed(s, name) {
    if (!demoSnap) demoSnap = { state: clone(state), step: stepIndex };
    const sayBefore = resolve(mode === 'solo' && s.ask ? s.ask : s.say);
    if (s.apply) s.apply(name, state);
    if (s.choose && s.set) s.set(name, state);
    const doneNow = s.done ? s.done(state) : true;
    if (doneNow) {
      if (demoSnap) { demoHist.push(demoSnap); demoSnap = null; }
      stepIndex++; wrongInStep = 0; showHintOnce = false;
      skipAhead();
      render();
      if (stepIndex >= P.steps.length) { finish(); return; }
      showStep(true);
    } else {
      render();
      // 단계 안에서 생긴 일 알려 주기 (예: 숫자를 잘못 넣음)
      const note = s.note ? s.note(state) : null;
      if (note) {
        if (note.wrong) { wrongInStep++; wrongTotal++; }
        showStep(false, note.msg);
        speak(note.msg);
      } else {
        // 한 단계 안에서 다음 할 일이 바뀌면 (예: '바꾸기' → '치즈스틱') 새 안내를 읽어 준다
        showStep(resolve(mode === 'solo' && s.ask ? s.ask : s.say) !== sayBefore);
      }
    }
  }

  function act(name, free, el) {
    const s = currentStep();
    if (!s) return;
    if (undoSnap) {
      shake(el);
      showStep(false, '먼저 ‘↩ 되돌리기’를 눌러 바로 전으로 돌아가요.');
      speak(els.sub.textContent);
      return;
    }
    const ok = s.accept ? s.accept(name, state) : name === resolve(s.target);
    const alt = !ok && s.choose ? s.choose(name, state) : false;
    if (ok || (alt && mode === 'solo')) { proceed(s, name); return; }
    if (alt) {
      // 알려 주며 하기에서 오늘의 과제와 다른 것을 골랐다: 진짜 기계처럼 화면은 넘어가고, 되돌리기로 돌아온다
      wrongInStep++; wrongTotal++;
      const snap = { state: clone(state), step: stepIndex };
      proceed(s, name);
      if (finished) return;
      undoSnap = snap;
      showStep(false);
      speak(els.say.textContent + ' ' + els.sub.textContent);
      return;
    }
    if (free && P.onFree) {
      // 둘러보기: 화면만 바뀌고 틀린 것으로 세지 않음
      // onFree 가 문장을 돌려주면 그 안내를 보여 준다 (예: 가짜 링크를 눌렀을 때)
      const freeMsg = P.onFree(name, state);
      render();
      if (typeof freeMsg === 'string') {
        showStep(false, freeMsg);
        speak(freeMsg);
      } else if (mode === 'guided') {
        showStep(false, '좋아요, 둘러보셔도 괜찮아요. 노란 테두리가 있는 곳으로 가 볼까요?');
      } else {
        showStep(false);
      }
      return;
    }
    // 틀렸을 때: 다그치지 않고 살며시
    wrongInStep++; wrongTotal++;
    shake(el);
    const custom = s.wrong ? s.wrong(name, state) : null;
    let msg;
    if (mode === 'guided') {
      msg = '괜찮아요, 다시 해 볼까요? ' + (custom || '노란 테두리가 있는 곳을 눌러 보세요.');
    } else if (wrongInStep >= 3) {
      msg = '천천히 해도 괜찮아요. 어려우면 ‘힌트 보기’ 버튼을 눌러 보세요.';
    } else {
      msg = custom || '괜찮아요. 천천히 다시 찾아보세요.';
    }
    showStep(false, msg);
    speak(msg);
  }

  function undo() {
    if (!undoSnap || finished) return;
    state = undoSnap.state; stepIndex = undoSnap.step; undoSnap = null;
    render();
    const msg = mode === 'guided' ? '되돌렸어요. 이제 노란 테두리가 있는 곳을 눌러 보세요.' : '되돌렸어요.';
    showStep(false, msg);
    speak(msg);
  }

  // 강사 시연: 단계 앞뒤로 넘기기 (?demo=1, 알려 주며 하기에서만)
  const demo = query.get('demo') === '1';
  function demoNext() {
    if (finished || undoSnap || warnOn) return;
    const t = currentTarget();
    if (t) proceed(currentStep(), t);
  }
  function demoPrev() {
    if (finished || !demoHist.length) return;
    const h = demoHist.pop();
    state = h.state; stepIndex = h.step; undoSnap = null; demoSnap = null;
    resetTimer();
    render(); showStep(true);
  }

  // 혼자서 해 보기: 오늘의 과제와 다른 곳 찾기
  function missionDiffs() {
    const m = state.m;
    return (P.check || []).filter(function (c) {
      if (!(c.key in m)) return false;
      const got = c.get ? c.get(state) : state[c.key];
      return JSON.stringify(got) !== JSON.stringify(m[c.key]);
    }).map(function (c) {
      const got = c.get ? c.get(state) : state[c.key];
      return { label: c.label, want: c.show(m[c.key]), got: c.show(got) };
    });
  }

  function finish() {
    finished = true;
    stopTimer();
    els.bar.style.width = '100%';
    els.count.textContent = '다 했어요!';
    els.say.innerHTML = '끝까지 해내셨어요!';
    els.sub.innerHTML = '';
    els.hintBtn.hidden = true;
    els.undo.hidden = true;
    positionHint();
    const secs = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const diffs = mode === 'solo' ? missionDiffs() : [];
    const success = diffs.length === 0;
    lastResult = { diffs: diffs, success: success };
    const rec = noRecord ? { guided: 1, solo: 0 } : saveRecord(P.id, mode, secs, mission().id, success);
    const mins = Math.floor(secs / 60), rest = secs % 60;
    els.doneTitle.textContent = mode === 'solo' ? (success ? '과제 성공!' : '끝까지 해냈어요!') : P.title + ' 연습을 끝까지 해냈어요!';
    els.doneStats.innerHTML =
      '<div>걸린 시간<b>' + (mins ? mins + '분 ' : '') + rest + '초</b></div>' +
      '<div>다시 해 본 횟수<b>' + wrongTotal + '번</b></div>' +
      '<div>이 연습 완료<b>' + ((rec.guided || 0) + (rec.solo || 0)) + '번째</b></div>';
    if (mode === 'solo' && !success) {
      els.doneMsg.textContent = '오늘의 과제와 조금 다르게 고른 곳이 있어요. 괜찮아요, 아래만 다시 보면 돼요.';
      els.doneDiffs.innerHTML = '<p class="diff-head">오늘의 과제와 다른 곳</p><ul>' + diffs.map(function (d) {
        return '<li><b>' + esc(d.label) + '</b><span>오늘의 과제: ' + esc(d.want) + '</span><span>고른 것: ' + esc(d.got) + '</span></li>';
      }).join('') + '</ul>';
    } else if (mode === 'solo') {
      els.doneMsg.textContent = '‘' + mission().title + '’ 오늘의 과제를 힌트 없이 그대로 해냈어요. 이제 진짜 기계 앞에서도 할 수 있어요.';
      els.doneDiffs.innerHTML = '';
    } else {
      els.doneMsg.textContent = '잘하셨어요! 다음에는 ‘혼자서 해 보기’로 오늘의 과제에 도전해 보세요.';
      els.doneDiffs.innerHTML = '';
    }
    const check = document.querySelector('.done-check');
    if (check) check.style.display = success ? '' : 'none';
    els.doneAgain.lastChild.textContent = mode === 'solo' ? '같은 과제 다시 하기' : '한 번 더 하기';
    els.doneSolo.textContent = mode === 'solo' ? '다른 과제 고르기' : '혼자서 해 보기로 도전';
    // 처음 기계로 혼자서 해 보기를 끝냈으면, 화면 배치가 다른 다른 모양 기계를 권한다
    const other = practices.find(function (x) { return x.variantOf === P.id; });
    if (els.doneOther) {
      els.doneOther.hidden = !(mode === 'solo' && other);
      if (other) els.doneOther.href = 'practice.html?id=' + encodeURIComponent(other.id) + '&mode=solo&mission=' + encodeURIComponent(mission().id);
      if (other && mode === 'solo') els.doneMsg.textContent += ' 버튼 자리가 다른 기계(' + other.place + ')로도 같은 과제를 해 볼까요?';
    }
    if (els.doneNext) {
      const nx = success ? nextPractice(P.id) : null;
      els.doneNext.hidden = !nx || noRecord;
      if (nx) { els.doneNext.href = 'practice.html?id=' + encodeURIComponent(nx.id) + '&mode=guided'; els.doneNext.lastChild.textContent = '다음 연습: ' + nx.title; }
    }
    if (els.doneStamp) {
      const got = practices.filter(function (x) { return !x.variantOf; }).filter(function (x) {
        const all = records();
        return [x].concat(practices.filter(function (v) { return v.variantOf === x.id; })).some(function (y) { const r = all[y.id]; return r && (r.guided || r.solo); });
      }).length;
      els.doneStamp.textContent = noRecord ? '' : '도장판에 도장 ' + got + '개를 모았어요';
    }
    // 완료 문구: 오늘의 과제와 다른 곳이 없으면 늘 같은 문장이라 녹음 파일로 바꿀 수 있다
    const doneText = (success ? '축하해요! ' : '') + els.doneTitle.textContent + ' ' + els.doneMsg.textContent +
      (diffs.length ? ' ' + diffs.map(function (d) { return d.label + '은 오늘의 과제에서 ' + d.want + '인데, ' + d.got + '을 골랐어요.'; }).join(' ') : '');
    if (speakHook && success) speakHook(plain(doneText));
    doneTimer = setTimeout(function () {
      els.done.hidden = false;
      els.doneAgain.focus();
      speak(doneText);
    }, 700);
  }
  let lastResult = null;

  // ---------- 남은 시간 (키오스크처럼) ----------
  // 혼자서 해 보기: 0초가 되면 처음 화면으로. 알려 주며 하기: 경고만 보여 주고 기다려 준다.
  const fast = query.get('fast') === '1';
  let timeLeft = 0, timerId = 0, warnOn = false;
  function timerLimit() { return P && P.timer ? (fast ? 25 : P.timer) : 0; }
  function warnAt() { return fast ? 10 : 20; }
  function resetTimer() {
    if (!els.timer) return;
    timeLeft = timerLimit();
    setWarn(false);
    paintTimer();
    if (timeLeft && !timerId) timerId = setInterval(tick, 1000);
  }
  function stopTimer() { clearInterval(timerId); timerId = 0; setWarn(false); paintTimer(); }
  function paintTimer() {
    if (!els.timer) return;
    els.timer.hidden = !timerLimit() || finished;
    els.timerNum.textContent = timeLeft;
    els.warnNum.textContent = timeLeft;
    els.timer.classList.toggle('low', timeLeft <= warnAt());
  }
  function paused() {
    return !P || finished || !timerLimit() || !els.start.hidden || !els.done.hidden || (els.quit && !els.quit.hidden) || document.hidden;
  }
  function tick(force) {
    if (force ? (!P || finished || !timerLimit()) : paused()) return;
    if (timeLeft > 0) timeLeft--;
    paintTimer();
    if (timeLeft <= warnAt() && !warnOn) setWarn(true);
    if (timeLeft === 0 && mode === 'solo') timeOut();
  }
  function setWarn(on) {
    const was = warnOn;
    warnOn = !!on;
    if (!els.warn) return;
    els.warn.hidden = !warnOn;
    if (warnOn && !was) {
      const msg = mode === 'guided'
        ? '‘시간이 얼마 남지 않았어요’ 창이 떴어요. 진짜 기계는 시간이 다 되면 처음 화면으로 돌아가요. 연습에서는 기다려 줄게요. ‘계속하기’를 눌러요.'
        : '시간이 얼마 남지 않았대요. 계속하려면 ‘계속하기’를 눌러요.';
      els.sub.className = 'say-sub soft';
      els.sub.innerHTML = msg;
      speak(msg);
      const cont = els.warn.querySelector('[data-sys]');
      if (cont && els.start.hidden && els.done.hidden) { try { cont.focus({ preventScroll: true }); } catch (e) { cont.focus(); } }
    }
    positionHint();
  }
  function timeOut() {
    const mi = missionIndex;
    start(P.id, 'solo', mi);
    const msg = '시간이 지나서 처음 화면으로 돌아갔어요. 진짜 기계도 이래요. 괜찮아요, 처음부터 다시 해 봐요.';
    showStep(false, msg);
    speak(msg);
  }

  // ---------- 연습 페이지 띄우기 ----------
  function mountPractice() {
    const id = query.get('id');
    const m = query.get('mode');
    els = {
      title: document.getElementById('p-title'),
      device: document.getElementById('device'),
      bannerText: document.getElementById('banner-text'),
      timer: document.getElementById('timer'),
      timerNum: document.getElementById('timer-num'),
      screen: document.getElementById('screen'),
      count: document.getElementById('step-count'),
      bar: document.getElementById('bar'),
      progress: document.getElementById('progress'),
      quit: document.getElementById('quit-box'),
      say: document.getElementById('say'),
      sub: document.getElementById('say-sub'),
      mission: document.getElementById('mission'),
      modeBadge: document.getElementById('mode-badge'),
      hintBtn: document.getElementById('hint-btn'),
      undo: document.getElementById('undo'),
      start: document.getElementById('start'),
      done: document.getElementById('done'),
      doneTitle: document.getElementById('done-title'),
      doneStats: document.getElementById('done-stats'),
      doneMsg: document.getElementById('done-msg'),
      doneDiffs: document.getElementById('done-diffs'),
      doneAgain: document.getElementById('done-again'),
      doneSolo: document.getElementById('done-solo'),
      doneOther: document.getElementById('done-other'),
      doneStamp: document.getElementById('done-stamp'),
      doneNext: document.getElementById('done-next'),
      demoBox: document.getElementById('demo-box'),
      demoPrev: document.getElementById('demo-prev'),
      demoNext: document.getElementById('demo-next'),
      ring: document.createElement('div'),
      tag: document.createElement('div'),
      warn: document.createElement('div'),
    };
    els.ring.className = 'hint-ring';
    els.tag.className = 'hint-tag';
    els.ring.setAttribute('aria-hidden', 'true');
    els.tag.setAttribute('aria-hidden', 'true');
    els.warn.className = 'k-timeout';
    els.warn.hidden = true;
    els.warn.innerHTML = '<div class="k-timeout-box" role="alertdialog" aria-label="시간 경고">' +
      '<p class="k-title">시간이 얼마 남지 않았어요</p>' +
      '<p class="k-text"><b class="k-timeout-num">20</b>초 뒤에 처음 화면으로 돌아가요.<br>계속하시겠어요?</p>' +
      '<button type="button" class="k-btn primary big" data-sys="continue">계속하기</button></div>';
    els.warnNum = els.warn.querySelector('.k-timeout-num');
    paintIcons(document);
    bindSettingButtons(document);
    showNotices(document.querySelector('.topbar'));

    P = byId[id];
    if (!P) { location.replace('index.html'); return; }
    els.title.textContent = P.title;
    document.getElementById('start-title').textContent = P.title;
    // 같은 연습의 다른 모양 기계 ↔ 처음 기계
    const twin = P.variantOf ? byId[P.variantOf] : practices.find(function (x) { return x.variantOf === P.id; });
    const twinLink = document.getElementById('twin-link');
    if (twinLink) {
      twinLink.hidden = !twin;
      if (twin) {
        twinLink.href = 'practice.html?id=' + encodeURIComponent(twin.id);
        twinLink.lastChild.textContent = P.variantOf ? '처음 기계로 하기' : '다른 모양 기계로 하기';
      }
    }
    // ✕ 그만하기: 확인 창
    const quitBtn = document.getElementById('quit');
    function closeQuit() { els.quit.hidden = true; resetTimer(); quitBtn.focus(); }
    quitBtn.addEventListener('click', function () {
      stopSpeak();
      els.quit.hidden = false;
      document.getElementById('quit-stay').focus();
      speak('그만할까요? 계속하려면 ‘계속하기’, 그만하려면 ‘처음 화면으로’를 눌러요.', true);
    });
    document.getElementById('quit-stay').addEventListener('click', closeQuit);

    // 오늘의 과제 고르기 (혼자서 해 보기)
    const list = document.getElementById('mission-list');
    list.innerHTML = missionsOf(P).map(function (ms, i) {
      const done = ((records()[P.id] || {}).missions || {})[ms.id];
      return '<button type="button" class="choice" data-mission="' + i + '">' + icon('flag') +
        '<span class="txt"><strong>과제 ' + (i + 1) + ' · ' + esc(ms.title) + (done ? ' <em class="ok-chip">성공했어요</em>' : '') + '</strong><span>' + esc(ms.text) + '</span></span></button>';
    }).join('');
    function showModes(which) {
      document.getElementById('stage-mode').hidden = which !== 'mode';
      document.getElementById('stage-mission').hidden = which !== 'mission';
      els.start.hidden = false;
      const first = els.start.querySelector(which === 'mode' ? '[data-start="guided"]' : '[data-mission]');
      if (first) first.focus();
    }
    list.addEventListener('click', function (ev) {
      const b = ev.target.closest('[data-mission]');
      if (!b) return;
      const i = Number(b.dataset.mission);
      setMode('solo', missionsOf(P)[i].id);
      start(P.id, 'solo', i);
    });
    document.getElementById('mission-back').addEventListener('click', function () { showModes('mode'); });
    function openOverlay() { return !els.quit.hidden ? els.quit : !els.done.hidden ? els.done : !els.start.hidden ? els.start : null; }
    document.addEventListener('keydown', function (e) {
      const ov = openOverlay();
      if (e.key === 'Escape') {
        if (ov === els.quit) { e.preventDefault(); closeQuit(); return; }
        if (ov === els.done) { e.preventDefault(); els.done.hidden = true; document.getElementById('restart').focus(); return; }
        if (ov === els.start) {
          e.preventDefault();
          if (!document.getElementById('stage-mission').hidden) showModes('mode');
          else location.href = 'index.html';
          return;
        }
        if (warnOn) { e.preventDefault(); resetTimer(); showStep(false); return; }
        if (undoSnap) { e.preventDefault(); undo(); return; }
      }
      if (e.key === 'Tab' && ov) {
        const list = Array.prototype.filter.call(ov.querySelectorAll('button, a[href]'), function (b) { return !b.disabled && b.offsetParent !== null; });
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (!ov.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    els.screen.addEventListener('click', onScreenClick);
    const skip = document.getElementById('skip');
    if (skip) skip.addEventListener('click', function (e) { e.preventDefault(); focusTarget(); });
    document.getElementById('restart').addEventListener('click', function () { start(P.id, mode, missionIndex); });
    document.getElementById('repeat').addEventListener('click', function () { if (!finished) speak(els.say.innerHTML + ' ' + els.sub.textContent); });
    els.undo.addEventListener('click', undo);
    if (els.demoPrev) els.demoPrev.addEventListener('click', demoPrev);
    if (els.demoNext) els.demoNext.addEventListener('click', demoNext);
    els.hintBtn.addEventListener('click', function () {
      showHintOnce = true; els.hintBtn.hidden = true;
      els.sub.className = 'say-sub soft'; els.sub.innerHTML = '노란 테두리가 있는 곳을 눌러 보세요.';
      positionHint(true); speak(els.sub.innerHTML);
    });
    document.querySelectorAll('[data-start]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.start === 'solo') { showModes('mission'); return; }
        setMode('guided'); start(P.id, 'guided');
      });
    });
    els.doneAgain.addEventListener('click', function () { start(P.id, mode, missionIndex); });
    els.doneSolo.addEventListener('click', function () { els.done.hidden = true; showModes('mission'); });
    window.addEventListener('resize', function () { positionHint(); });
    els.screen.addEventListener('scroll', function () { positionHint(); }, true);
    window.addEventListener('scroll', function () { positionHint(); }, { passive: true });

    // 기계 화면을 먼저 보여 주고, 모드 고르기 창을 띄운다
    ui.mark = (P.place || P.title).charAt(0);
    state = P.init();
    state.m = clone(missionsOf(P)[0]);
    els.screen.style.setProperty('--brand', (P.theme || {}).brand || '#2f5d9e');
    els.screen.style.setProperty('--brand-ink', (P.theme || {}).ink || '#fff');
    els.screen.style.setProperty('--brand-soft', (P.theme || {}).soft || '#eaf0f8');
    els.device.classList.toggle('phone', P.device === 'phone');
    els.screen.innerHTML = P.render(state, ui);
    els.timer.hidden = true;
    // 브라우저는 한 번도 누르지 않은 페이지에서 소리를 못 내게 막는다.
    // 첫 화면에서 모드를 골라 들어와도 소리가 켜져 있으면 시작 창을 한 번 눌러야 첫 안내가 들린다.
    const needTap = settings.voice && env.tts &&
      !(navigator.userActivation && navigator.userActivation.hasBeenActive);
    const mq = query.get('mission');
    const mi = missionsOf(P).findIndex(function (x) { return x.id === mq; });
    if (m === 'guided' && !needTap) start(P.id, 'guided');
    else if (m === 'solo' && mi >= 0 && !needTap) start(P.id, 'solo', mi);
    else if (m === 'solo') showModes('mission');
    else showModes('mode');
  }
  function setMode(m, missionId) {
    try {
      const u = new URL(location.href);
      u.searchParams.set('mode', m);
      if (missionId) u.searchParams.set('mission', missionId); else u.searchParams.delete('mission');
      history.replaceState(null, '', u.toString());
    } catch (e) { /* file:// 등에서 안 되면 무시 */ }
  }

  // 숫자판으로 정해진 숫자를 차례로 누르는 단계 (연습용 번호)
  // 진짜 기계처럼 틀린 숫자도 들어가고, '지우기'로 지워야 한다.
  // answerOf 는 문자열 또는 state => 문자열 (과제마다 번호가 다를 때)
  function keyStep(field, answerOf, say, print, ask) {
    function ans(s) { return typeof answerOf === 'function' ? answerOf(s) : answerOf; }
    function okSoFar(s) { return ans(s).indexOf(s[field]) === 0; }
    return {
      say: say,
      ask: ask,
      target: function (s) { return okSoFar(s) ? 'key:' + ans(s)[s[field].length] : 'key:del'; },
      accept: function (a, s) {
        if (a === 'key:del') return s[field].length > 0;
        return /^key:\d$/.test(a) && s[field].length < ans(s).length;
      },
      apply: function (a, s) { if (a === 'key:del') s[field] = s[field].slice(0, -1); else s[field] += a.slice(4); },
      done: function (s) { return s[field] === ans(s); },
      note: function (s) {
        if (okSoFar(s)) return null;
        return { wrong: true, msg: '숫자가 다르게 들어갔어요. 괜찮아요! ‘지우기’를 눌러 지우고 다시 눌러요.' };
      },
      wrong: function (a, s) {
        if (!okSoFar(s)) return '먼저 ‘지우기’를 눌러 틀린 숫자를 지워요.';
        return '노란 칸의 연습용 번호를 보고 ‘' + ans(s)[s[field].length] + '’를 눌러요.';
      },
      print: print,
    };
  }

  // 인쇄용: 기본 오늘의 과제(첫 번째)을 알려 주며 하기로 끝까지 갔을 때 지나는 단계들
  function path(p) {
    const st = p.init();
    st.m = clone(missionsOf(p)[0]);
    const out = [];
    let i = 0, guard = 0;
    function sk() { while (i < p.steps.length && p.steps[i].skip && p.steps[i].skip(st)) i++; }
    sk();
    while (i < p.steps.length && guard++ < 400) {
      const s = p.steps[i];
      const row = typeof s.print === 'function' ? s.print(st) : s.print;
      if (row && JSON.stringify(out[out.length - 1]) !== JSON.stringify(row)) out.push(row);
      const t = typeof s.target === 'function' ? s.target(st) : s.target;
      if (s.apply) s.apply(t, st);
      if (s.choose && s.set) s.set(t, st);
      if (s.done ? s.done(st) : true) { i++; sk(); }
    }
    return out;
  }

  // ---------- 다음에 할 연습 추천 (쉬운 것부터) ----------
  const ORDER = ['cafe', 'fastfood', 'cinema', 'mart', 'hospital', 'hospay', 'atm', 'civil', 'train', 'subway', 'delivery', 'smishing'];
  function doneAny(id) {
    const all = records();
    return [id].concat(practices.filter(function (v) { return v.variantOf === id; }).map(function (v) { return v.id; }))
      .some(function (k) { const r = all[k]; return !!(r && (r.guided || r.solo)); });
  }
  // 아직 안 한 연습 중 순서상 다음 것. 다 했으면 null
  function nextPractice(afterId) {
    const bases = practices.filter(function (p) { return !p.variantOf; });
    const order = ORDER.filter(function (id) { return byId[id]; }).concat(bases.map(function (p) { return p.id; }).filter(function (id) { return ORDER.indexOf(id) < 0; }));
    const start = afterId ? Math.max(0, order.indexOf(baseOf(byId[afterId] || {}).id || afterId)) : -1;
    for (let k = 1; k <= order.length; k++) {
      const id = order[(start + k + order.length) % order.length];
      if (!doneAny(id)) return byId[id];
    }
    return null;
  }
  function baseOf(p) { return p && p.variantOf ? byId[p.variantOf] || p : p; }

  // ---------- 판매·운영 설정 (js/site-config.js) ----------
  const site = window.DP_SITE || { name: '디지털 연습장', orgs: {} };
  // 기관 맞춤: ?org=코드 로 한 번 열면 이 기기에 기억한다. ?org=none 이면 지운다.
  (function () {
    const q = query.get('org');
    if (q === 'none') store.remove('org');
    else if (q && site.orgs && site.orgs[q]) store.set('org', q);
  })();
  function org() {
    const code = store.get('org', null);
    const o = code && site.orgs ? site.orgs[code] : null;
    return o ? Object.assign({ code: code }, o) : null;
  }
  function showOrg(after) {
    const o = org();
    if (!o || !after) return;
    const box = document.createElement('div');
    box.className = 'org-strip';
    box.textContent = o.greeting || (o.name + '과 함께하는 디지털 연습장');
    after.insertAdjacentElement('afterend', box);
  }
  // 아래 꼬리말: 기관 도입 안내 · 교육과정안 · 이용 안내 · 문의 · 운영자
  function footer(root, opts) {
    if (!root) return;
    const noNav = opts && opts.nav === false; // 첫 화면은 안내 링크를 '강사님·보호자용' 칸에 모아 둠
    const contact = [];
    if (site.email) contact.push('<a href="mailto:' + esc(site.email) + '">' + esc(site.email) + '</a>');
    if (site.phone) contact.push('<a href="tel:' + esc(site.phone.replace(/[^0-9+]/g, '')) + '">' + esc(site.phone) + '</a>');
    if (site.kakao) contact.push('<a href="' + esc(site.kakao) + '" target="_blank" rel="noopener">카카오톡 문의</a>');
    root.innerHTML = (noNav ? '' : '<nav class="foot-links" aria-label="안내">' +
      '<a href="intro.html">기관·강사 도입 안내</a><a href="curriculum.html">4차시 교육과정안</a><a href="teacher.html">강사용 화면</a><a href="terms.html">이용 안내·개인정보</a></nav>') +
      (contact.length ? '<p>문의 ' + contact.join(' · ') + '</p>' : '') +
      '<p>' + esc(site.name || '디지털 연습장') + (site.owner ? ' · ' + esc(site.owner) : '') + (site.bizNumber ? ' · 사업자등록번호 ' + esc(site.bizNumber) : '') +
      ' · 화면 속 가게·기관 이름은 모두 가상이에요.</p>' +
      '<p>© ' + new Date().getFullYear() + ' ' + esc(site.owner || site.name || '디지털 연습장') + '. 무단 복제·재판매를 금지해요.</p>';
  }

  // ---------- 익명 방문 통계 (선택) ----------
  // js/site-config.js 의 analyticsToken 에 Cloudflare Web Analytics 토큰을 넣었을 때만 불러온다.
  // 비어 있으면 아무것도 불러오지 않는다. 쿠키를 쓰지 않는 익명 통계다.
  const analyticsOn = !!(site.analyticsToken && /^https?:$/.test(location.protocol));
  if (analyticsOn) {
    const b = document.createElement('script');
    b.defer = true;
    b.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    b.setAttribute('data-cf-beacon', JSON.stringify({ token: String(site.analyticsToken) }));
    document.head.appendChild(b);
  }

  // ---------- 화면 오류 기록 (이 기기 안에만, 최근 20개) ----------
  // 밖으로 보내지 않는다. 적는 것: 시각, 오류 문장(앞 200자), 파일 이름·줄 번호, 페이지 이름(주소 뒤 ?… 는 뺌).
  // 화면에 입력한 글자나 기록 같은 개인정보는 적지 않는다.
  const ERR_KEY = 'errors';
  function fileOnly(u) { return String(u || '').split(/[?#]/)[0].split('/').pop(); }
  function logError(msg, src, line, col) {
    try {
      const list = store.get(ERR_KEY, []);
      list.push({
        t: (function (d) { function p(n) { return String(n).padStart(2, '0'); } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); })(new Date()), // 이 기기의 시각
        page: fileOnly(location.pathname) || 'index.html',
        msg: String(msg || '알 수 없는 오류').replace(/\s+/g, ' ').slice(0, 200),
        at: fileOnly(src) + (line ? ':' + line + (col ? ':' + col : '') : ''),
        ua: (navigator.userAgent || '').replace(/\s+/g, ' ').slice(0, 120),
      });
      store.set(ERR_KEY, list.slice(-20));
    } catch (e) { /* 기록 못 해도 그냥 넘어감 */ }
  }
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target !== window && e.target.tagName) { logError('파일을 못 불러옴: ' + e.target.tagName.toLowerCase(), e.target.src || e.target.href, 0, 0); return; }
    logError(e && e.message, e && e.filename, e && e.lineno, e && e.colno);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    const r = e && e.reason;
    logError('처리 안 된 오류: ' + (r && r.message ? r.message : String(r)), r && r.stack ? (String(r.stack).match(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/) || [])[1] : '', 0, 0);
  });
  const errors = {
    list: function () { return store.get(ERR_KEY, []); },
    clear: function () { store.remove(ERR_KEY); },
    log: logError,
  };

  // 오프라인으로도 쓰고 홈 화면에 추가할 수 있게 (인터넷 주소로 열었을 때만)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 안 되면 그냥 온라인으로 */ });
    });
  }

  window.DP = {
    icon: icon,
    site: site,
    nextPractice: nextPractice,
    doneAny: doneAny,
    org: org,
    showOrg: showOrg,
    footer: footer,
    errors: errors,
    analyticsOn: analyticsOn,
    paintIcons: paintIcons,
    keyStep: keyStep,
    pick: pick,
    countStep: countStep,
    register: register,
    practices: practices,
    byId: byId,
    missionsOf: missionsOf,
    path: path,
    store: store,
    settings: settings,
    env: env,
    soundCheck: soundCheck,
    showNotices: showNotices,
    records: records,
    dayLog: dayLog,
    localDay: localDay,
    clearRecords: clearRecords,
    bindSettingButtons: bindSettingButtons,
    applySettings: applySettings,
    speak: speak,
    plain: plain,
    audioFile: audioFile,
    mountPractice: mountPractice,
    start: start,
    ui: ui,
    // 자동 점검용
    debug: {
      set keyboard(v) { keyboard = !!v; },
      get keyboard() { return keyboard; },
      set speakHook(fn) { speakHook = fn; },
      get state() { return state; },
      get step() { return stepIndex; },
      get finished() { return finished; },
      get practice() { return P; },
      get mode() { return mode; },
      get mission() { return P ? mission() : null; },
      get waitingUndo() { return !!undoSnap; },
      get warnOn() { return warnOn; },
      get timeLeft() { return timeLeft; },
      set timeLeft(v) { timeLeft = v + 1; tick(true); },
      get result() { return lastResult; },
      target: currentTarget,
      act: function (name) { act(name, false, null); },
      undo: undo,
      set noRecord(v) { noRecord = !!v; },
      set noDebounce(v) { noDebounce = !!v; },
      set instantScroll(v) { instantScroll = !!v; },
      focusTarget: focusTarget,
      positionHint: function () { positionHint(true); },
    },
  };
  applySettings();
})();
