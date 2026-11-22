/* 디지털 연습장 — 모든 연습이 같이 쓰는 틀
 *
 * 연습 하나는 DP.register({ ... }) 로 등록한다.
 *   id, title, place(가상 가게 이름), emoji, summary, device('kiosk'|'phone'),
 *   theme: { brand, ink, soft }, tips: [인쇄용 알아둘 점],
 *   init(): 처음 상태, render(state, ui): 화면 HTML,
 *   onFree(act, state): 틀린 것도 맞은 것도 아닌 '둘러보기' 누름 (선택),
 *   steps: [{ say, target, accept?, apply?, done?, hint?, print: [화면 설명, 할 일] }]
 * 화면 안 버튼에는 data-act="이름" 을 붙인다. 둘러보기용 버튼은 data-free="1".
 */
(function () {
  'use strict';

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

  const practices = [];
  const byId = {};
  function register(p) { practices.push(p); byId[p.id] = p; }

  // ---------- 설정: 글씨 크기, 소리 ----------
  const settings = {
    get size() { return store.get('size', 0); },
    set size(v) { store.set('size', v); applySettings(); },
    get voice() { return store.get('voice', true); },
    set voice(v) { store.set('voice', !!v); applySettings(); },
  };
  function applySettings() {
    document.documentElement.dataset.size = String(settings.size);
    document.querySelectorAll('[data-size-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.sizeBtn) === settings.size));
    });
    document.querySelectorAll('[data-voice-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(settings.voice));
      b.innerHTML = settings.voice ? icon('speaker') + '소리 켜짐' : icon('mute') + '소리 꺼짐';
    });
  }
  function bindSettingButtons(root) {
    root.querySelectorAll('[data-size-btn]').forEach(function (b) {
      b.addEventListener('click', function () { settings.size = Number(b.dataset.sizeBtn); positionHint(); });
    });
    root.querySelectorAll('[data-voice-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        settings.voice = !settings.voice;
        if (settings.voice) speak('소리 안내를 켰어요.'); else stopSpeak();
      });
    });
    applySettings();
  }

  // ---------- 선 아이콘 (24×24, 선 굵기는 CSS .ico) ----------
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4v4.5h4.5"/>',
    speaker: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>',
    mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 10l4 4M20 10l-4 4"/>',
    replay: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>',
    hint: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.5.4.8 1 .8 1.7V16h4.8v-.8c0-.7.3-1.3.8-1.7A5.5 5.5 0 0 0 12 3.5z"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    guided: '<path d="M5 12h10M11 6l6 6-6 6"/><circle cx="19.5" cy="12" r="0.6"/>',
    solo: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5a7 7 0 0 1 14 0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    cafe: '<path d="M4.5 8.5h11V13a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M15.5 9.5H17a2.5 2.5 0 0 1 0 5h-1.5"/><path d="M8 3.5v2M12 3.5v2"/><path d="M4 21h13"/>',
    fastfood: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3.5 14.5h17"/><path d="M4.5 17.5h15v.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/>',
    train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12"/><path d="M9 13.5h.01M15 13.5h.01"/><path d="M8.5 21l2-4M15.5 21l-2-4"/>',
    hospital: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    atm: '<path d="M3.5 9.5L12 4l8.5 5.5"/><path d="M6 10v7.5M10 10v7.5M14 10v7.5M18 10v7.5"/><path d="M3.5 20h17"/>',
    delivery: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><path d="M10 8h4M10 11h4"/>',
    cinema: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18M3 14.5h18M7.5 5v4.5M16.5 5v4.5M7.5 14.5V19M16.5 14.5V19"/>',
    civil: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  };
  function icon(name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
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
  if ('speechSynthesis' in window) {
    pickVoice();
    try { window.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { /* 무시 */ }
  }
  function plain(text) {
    return String(text).replace(/<[^>]+>/g, ' ')
      // 기호는 소리로 읽기 어려우니 말로 바꾼다
      .replace(/‘\+’를/g, '더하기 버튼을').replace(/‘[−-]’를/g, '빼기 버튼을')
      .replace(/‘\+’/g, '더하기 버튼').replace(/‘[−-]’/g, '빼기 버튼')
      .replace(/(\d{1,2}):(\d{2})/g, function (m, h, mm) { return h + '시 ' + (mm === '00' ? '' : Number(mm) + '분'); })
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  function speak(text) {
    if (!settings.voice || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(plain(text));
      u.lang = 'ko-KR';
      u.rate = 0.9;
      if (koVoice) u.voice = koVoice;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 소리가 안 되는 기기 */ }
  }
  function stopSpeak() { try { window.speechSynthesis.cancel(); } catch (e) { /* 무시 */ } }

  // ---------- 완료 기록 ----------
  function records() { return store.get('records', {}); }
  function saveRecord(id, mode, seconds) {
    const all = records();
    const r = all[id] || { guided: 0, solo: 0, best: null, last: null };
    r[mode] = (r[mode] || 0) + 1;
    if (mode === 'solo' && (r.best == null || seconds < r.best)) r.best = seconds;
    r.last = new Date().toISOString();
    all[id] = r;
    store.set('records', all);
    return r;
  }
  function clearRecords() { store.remove('records'); }

  // ---------- 화면 부품 만들기 ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  const ui = {
    esc: esc,
    won: function (n) { return n.toLocaleString('ko-KR') + '원'; },
    btn: function (act, label, opts) {
      opts = opts || {};
      const cls = ['k-btn'].concat(opts.cls ? [opts.cls] : []).join(' ');
      return '<button type="button" class="' + cls + '" data-act="' + esc(act) + '"' +
        (opts.free ? ' data-free="1"' : '') +
        (opts.label ? ' aria-label="' + esc(opts.label) + '"' : '') +
        (opts.style ? ' style="' + esc(opts.style) + '"' : '') +
        (opts.disabled ? ' disabled' : '') + '>' + label + '</button>';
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

  // ---------- 연습 실행 ----------
  let P = null;          // 지금 연습
  let mode = 'guided';   // guided: 따라 하기 / solo: 혼자 해보기
  let state = null;
  let stepIndex = 0;
  let wrongInStep = 0;
  let wrongTotal = 0;
  let startedAt = 0;
  let finished = false;
  let showHintOnce = false;
  let doneTimer = 0;
  let noRecord = false; // 자동 점검 때는 기록하지 않음
  let els = {};

  function resolve(v) { return typeof v === 'function' ? v(state) : v; }
  function currentStep() { return P.steps[stepIndex]; }
  function currentTarget() { const s = currentStep(); return s ? resolve(s.target) : null; }

  function start(id, m) {
    P = byId[id];
    if (!P) { location.href = 'index.html'; return; }
    mode = m === 'solo' ? 'solo' : 'guided';
    ui.mark = (P.place || P.title).charAt(0);
    state = P.init();
    stepIndex = 0; wrongInStep = 0; wrongTotal = 0; finished = false; showHintOnce = false;
    startedAt = Date.now();
    document.title = P.title + ' 연습 — 디지털 연습장';
    els.title.textContent = P.title;
    els.device.classList.toggle('phone', P.device === 'phone');
    els.banner.textContent = P.banner || '연습용 화면이에요. 여기서 누른 것은 진짜로 되지 않아요.';
    const t = P.theme || {};
    els.screen.style.setProperty('--brand', t.brand || '#2f5d9e');
    els.screen.style.setProperty('--brand-ink', t.ink || '#ffffff');
    els.screen.style.setProperty('--brand-soft', t.soft || '#eaf0f8');
    els.modeBadge.textContent = mode === 'solo' ? '혼자 해보기' : '따라 하기';
    els.modeBadge.classList.toggle('solo', mode === 'solo');
    clearTimeout(doneTimer);
    els.done.hidden = true;
    els.start.hidden = true;
    render();
    showStep(true);
  }

  function render() {
    els.screen.innerHTML = P.render(state, ui);
    els.screen.appendChild(els.ring);
    els.screen.appendChild(els.tag);
    positionHint();
  }

  function showStep(speakIt, extra) {
    const s = currentStep();
    if (!s) return;
    const say = resolve(s.say);
    els.count.textContent = (stepIndex + 1) + ' / ' + P.steps.length + ' 단계';
    els.bar.style.width = Math.round(stepIndex / P.steps.length * 100) + '%';
    els.say.innerHTML = say;
    els.sub.className = 'say-sub';
    els.sub.innerHTML = '';
    if (mode === 'guided') {
      els.sub.innerHTML = '노란 테두리가 있는 곳을 눌러 보세요.';
      els.sub.className = 'say-sub default';
    }
    if (extra) { els.sub.className = 'say-sub soft'; els.sub.innerHTML = extra; }
    els.hintBtn.hidden = !(mode === 'solo' && wrongInStep >= 3);
    positionHint(true);
    if (speakIt) speak(say);
  }

  function hintVisible() { return mode === 'guided' || showHintOnce; }

  function positionHint(scroll) {
    if (!P || finished) { els.ring.classList.remove('on'); els.tag.classList.remove('on'); return; }
    const target = currentTarget();
    const el = target && els.screen.querySelector('[data-act="' + cssEsc(target) + '"]');
    if (!el || !hintVisible()) { els.ring.classList.remove('on'); els.tag.classList.remove('on'); return; }
    if (scroll) {
      // 휴대폰에서는 안내 칸이 위에 붙어 있으니, 그 아래 남은 곳의 가운데로 버튼을 데려온다
      const r = el.getBoundingClientRect();
      const guide = document.querySelector('.guide');
      const topLimit = guide && matchMedia('(max-width: 999px)').matches ? guide.offsetHeight + 12 : 0;
      if (r.top < topLimit || r.bottom > window.innerHeight) {
        const room = window.innerHeight - topLimit;
        const dy = r.top - (topLimit + Math.max(0, (room - r.height) / 2));
        window.scrollBy({ top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
    // '여기!' 표시는 버튼 위쪽, 공간이 없으면 아래쪽
    els.tag.textContent = '여기';
    els.tag.classList.add('on');
    // 테두리 오른쪽 위 모서리에 걸쳐 둔다 (위 글씨를 덜 가리게)
    const tagH = els.tag.offsetHeight || 28;
    let top = r.top - sr.top - pad - tagH / 2;
    if (top < 2) top = r.bottom - sr.top + pad - tagH / 2;
    let left = r.right - sr.left - (els.tag.offsetWidth || 80) + 4;
    left = Math.max(4, Math.min(left, sr.width - (els.tag.offsetWidth || 80) - 4));
    Object.assign(els.tag.style, { left: left + 'px', top: top + 'px' });
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'); }

  function onScreenClick(ev) {
    if (finished) return;
    const el = ev.target.closest('[data-act]');
    if (!el || !els.screen.contains(el) || el.disabled) return;
    act(el.dataset.act, el.dataset.free === '1', el);
  }

  function act(name, free, el) {
    const s = currentStep();
    if (!s) return;
    const ok = s.accept ? s.accept(name, state) : name === resolve(s.target);
    if (ok) {
      if (s.apply) s.apply(name, state);
      const doneNow = s.done ? s.done(state) : true;
      if (doneNow) {
        stepIndex++; wrongInStep = 0; showHintOnce = false;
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
          showStep(false);
        }
      }
      return;
    }
    if (free && P.onFree) {
      // 둘러보기: 화면만 바뀌고 틀린 것으로 세지 않음
      P.onFree(name, state);
      render();
      if (mode === 'guided') {
        showStep(false, '좋아요, 둘러보셔도 괜찮아요. 노란 테두리가 있는 곳으로 가 볼까요?');
      } else {
        showStep(false);
      }
      return;
    }
    // 틀렸을 때: 다그치지 않고 살며시
    wrongInStep++; wrongTotal++;
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    const custom = s.wrong ? s.wrong(name, state) : null;
    let msg;
    if (mode === 'guided') {
      msg = custom || '괜찮아요, 다시 해 봐요. 노란 테두리가 있는 곳을 눌러 보세요.';
    } else if (wrongInStep >= 3) {
      msg = '천천히 해도 괜찮아요. 어려우면 💡 ‘힌트 보기’ 버튼을 눌러 보세요.';
    } else {
      msg = custom || '괜찮아요. 천천히 다시 찾아보세요.';
    }
    showStep(false, msg);
    speak(msg);
  }

  function finish() {
    finished = true;
    els.bar.style.width = '100%';
    els.count.textContent = '다 했어요!';
    els.say.innerHTML = '끝까지 해내셨어요!';
    els.sub.innerHTML = '';
    els.hintBtn.hidden = true;
    positionHint();
    const secs = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const rec = noRecord ? { guided: 1, solo: 0 } : saveRecord(P.id, mode, secs);
    const mins = Math.floor(secs / 60), rest = secs % 60;
    els.doneTitle.textContent = P.title + ' 연습을 끝까지 해냈어요!';
    els.doneStats.innerHTML =
      '<div>걸린 시간<b>' + (mins ? mins + '분 ' : '') + rest + '초</b></div>' +
      '<div>다시 해 본 횟수<b>' + wrongTotal + '번</b></div>' +
      '<div>이 연습 완료<b>' + ((rec.guided || 0) + (rec.solo || 0)) + '번째</b></div>';
    els.doneMsg.textContent = mode === 'solo'
      ? '힌트 없이 혼자 해냈어요. 이제 진짜 기계 앞에서도 할 수 있어요.'
      : '잘하셨어요! 다음에는 ‘혼자 해보기’로 힌트 없이 도전해 보세요.';
    els.doneSolo.hidden = mode === 'solo';
    doneTimer = setTimeout(function () {
      els.done.hidden = false;
      els.doneAgain.focus();
      speak('축하해요! ' + els.doneTitle.textContent + ' ' + els.doneMsg.textContent);
    }, 700);
  }


  // ---------- 연습 페이지 띄우기 ----------
  function mountPractice() {
    const q = new URLSearchParams(location.search);
    const id = q.get('id');
    const m = q.get('mode');
    els = {
      title: document.getElementById('p-title'),
      device: document.getElementById('device'),
      banner: document.getElementById('banner'),
      screen: document.getElementById('screen'),
      count: document.getElementById('step-count'),
      bar: document.getElementById('bar'),
      say: document.getElementById('say'),
      sub: document.getElementById('say-sub'),
      modeBadge: document.getElementById('mode-badge'),
      hintBtn: document.getElementById('hint-btn'),
      start: document.getElementById('start'),
      done: document.getElementById('done'),
      doneTitle: document.getElementById('done-title'),
      doneStats: document.getElementById('done-stats'),
      doneMsg: document.getElementById('done-msg'),
      doneAgain: document.getElementById('done-again'),
      doneSolo: document.getElementById('done-solo'),
      ring: document.createElement('div'),
      tag: document.createElement('div'),
    };
    els.ring.className = 'hint-ring';
    els.tag.className = 'hint-tag';
    els.ring.setAttribute('aria-hidden', 'true');
    els.tag.setAttribute('aria-hidden', 'true');
    paintIcons(document);
    bindSettingButtons(document);

    P = byId[id];
    if (!P) { location.replace('index.html'); return; }
    els.title.textContent = P.title;
    document.getElementById('start-title').textContent = P.title;
    document.getElementById('start-desc').textContent = P.summary;
    document.getElementById('print-link').href = 'print.html?id=' + encodeURIComponent(P.id);

    els.screen.addEventListener('click', onScreenClick);
    document.getElementById('restart').addEventListener('click', function () { start(P.id, mode); });
    document.getElementById('repeat').addEventListener('click', function () { if (!finished) speak(els.say.innerHTML); });
    els.hintBtn.addEventListener('click', function () {
      showHintOnce = true; els.hintBtn.hidden = true;
      els.sub.className = 'say-sub soft'; els.sub.innerHTML = '노란 테두리가 있는 곳을 눌러 보세요.';
      positionHint(true); speak(els.sub.innerHTML);
    });
    document.querySelectorAll('[data-start]').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.start); start(P.id, b.dataset.start); });
    });
    els.doneAgain.addEventListener('click', function () { start(P.id, mode); });
    els.doneSolo.addEventListener('click', function () { setMode('solo'); start(P.id, 'solo'); });
    window.addEventListener('resize', function () { positionHint(); });
    els.screen.addEventListener('scroll', function () { positionHint(); }, true);
    window.addEventListener('scroll', function () { positionHint(); }, { passive: true });

    // 기계 화면을 먼저 보여 주고, 모드 고르기 창을 띄운다
    ui.mark = (P.place || P.title).charAt(0);
    state = P.init();
    els.screen.style.setProperty('--brand', (P.theme || {}).brand || '#2f5d9e');
    els.screen.style.setProperty('--brand-ink', (P.theme || {}).ink || '#fff');
    els.screen.style.setProperty('--brand-soft', (P.theme || {}).soft || '#eaf0f8');
    els.device.classList.toggle('phone', P.device === 'phone');
    els.screen.innerHTML = P.render(state, ui);
    // 브라우저는 한 번도 누르지 않은 페이지에서 소리를 못 내게 막는다.
    // 첫 화면에서 모드를 골라 들어와도 소리가 켜져 있으면 시작 창을 한 번 눌러야 첫 안내가 들린다.
    const needTap = settings.voice && 'speechSynthesis' in window &&
      !(navigator.userActivation && navigator.userActivation.hasBeenActive);
    if ((m === 'guided' || m === 'solo') && !needTap) {
      start(P.id, m);
    } else {
      els.start.hidden = false;
      const pick = document.querySelector('[data-start="' + (m === 'solo' ? 'solo' : 'guided') + '"]');
      if (pick) pick.focus();
    }
  }
  function setMode(m) {
    try {
      const u = new URL(location.href);
      u.searchParams.set('mode', m);
      history.replaceState(null, '', u.toString());
    } catch (e) { /* file:// 등에서 안 되면 무시 */ }
  }


  // 숫자판으로 정해진 숫자를 차례로 누르는 단계 (연습용 번호)
  // 진짜 기계처럼 틀린 숫자도 들어가고, '지우기'로 지워야 한다.
  function keyStep(field, answer, say, print) {
    function okSoFar(s) { return answer.indexOf(s[field]) === 0; }
    return {
      say: say,
      target: function (s) { return okSoFar(s) ? 'key:' + answer[s[field].length] : 'key:del'; },
      accept: function (a, s) {
        if (a === 'key:del') return s[field].length > 0;
        return /^key:\d$/.test(a) && s[field].length < answer.length;
      },
      apply: function (a, s) { if (a === 'key:del') s[field] = s[field].slice(0, -1); else s[field] += a.slice(4); },
      done: function (s) { return s[field] === answer; },
      note: function (s) {
        if (okSoFar(s)) return null;
        return { wrong: true, msg: '숫자가 다르게 들어갔어요. 괜찮아요! ‘지우기’를 눌러 지우고 다시 눌러요.' };
      },
      wrong: function (a, s) {
        if (!okSoFar(s)) return '먼저 ‘지우기’를 눌러 틀린 숫자를 지워요.';
        return '괜찮아요. 노란 칸의 연습용 번호를 보고 ‘' + answer[s[field].length] + '’를 눌러요.';
      },
      print: print,
    };
  }


  window.DP = {
    icon: icon,
    paintIcons: paintIcons,
    keyStep: keyStep,
    register: register,
    practices: practices,
    byId: byId,
    store: store,
    settings: settings,
    records: records,
    clearRecords: clearRecords,
    bindSettingButtons: bindSettingButtons,
    applySettings: applySettings,
    speak: speak,
    mountPractice: mountPractice,
    start: start,
    ui: ui,
    // 자동 점검용
    debug: {
      get state() { return state; },
      get step() { return stepIndex; },
      get finished() { return finished; },
      get practice() { return P; },
      target: currentTarget,
      act: function (name) { act(name, false, null); },
      set noRecord(v) { noRecord = !!v; },
    },
  };
  applySettings();
})();
