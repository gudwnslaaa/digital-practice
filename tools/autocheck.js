/* 자동 점검: 연습 페이지(practice.html)에서 실행한다.
 *   const s = document.createElement('script'); s.src = 'tools/autocheck.js'; document.body.appendChild(s);
 *   → 끝나면 window.DP_CHECK 에 결과가 들어간다.
 * 1) 알려 주며 하기: 반짝이는 버튼을 실제로 눌러 끝까지. 단계마다 버튼 크기(56px, 일부러 작은 버튼 빼고)·글씨 대비·글씨 크기를 잰다.
 * 2) 혼자서 해 보기: 과제마다 끝까지 → '과제 성공'이 나와야 함. 반짝임이 보이면 안 됨.
 * 3) 혼자서 해 보기: 일부러 오늘의 과제와 다르게 하나 고르기 → 끝까지 가고 '오늘의 과제와 다른 곳'이 나와야 함.
 * 4) 알려 주며 하기: 단계마다 틀린 버튼 먼저 → 넘어가면 안 됨 / 고를 수 있는 다른 것은 '되돌리기'로 원래대로.
 * 5) 남은 시간 경고(알려 주며 하기는 기다려 줌, 혼자서 해 보기는 0초에 처음으로), 0.4초 안 같은 버튼 두 번 무시.
 */
(function () {
  function lum(c) {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(function (x) { return parseFloat(x); });
    if (p.length === 4 && p[3] < 0.5) return null; // 반투명 바탕은 그 아래 색으로 잰다
    const a = p.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function bgOf(el) {
    while (el && el.nodeType === 1) {
      const L = lum(getComputedStyle(el).backgroundColor);
      if (L != null) return L;
      el = el.parentElement;
    }
    return 1;
  }
  function ratio(a, b) { const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); }

  function inspect(root, where, issues) {
    const seen = {};
    root.querySelectorAll('[data-act]').forEach(function (b) {
      if (seen[b.dataset.act]) issues.push(where + ' 같은 이름 버튼 두 개 "' + b.dataset.act + '"');
      seen[b.dataset.act] = 1;
      if (!b.textContent.trim() && !b.getAttribute('aria-label')) issues.push(where + ' 글자 없는 버튼 "' + b.dataset.act + '"');
      const r = b.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      const min = b.dataset.tiny === '1' ? 33.5 : 55.5; // 일부러 작게 만든 '헷갈리는' 버튼은 34px 까지
      if (r.width < min || r.height < min) issues.push(where + ' 작은 버튼 "' + b.dataset.act + '" ' + Math.round(r.width) + '×' + Math.round(r.height));
    });
    root.querySelectorAll('*').forEach(function (n) {
      const own = Array.prototype.some.call(n.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); });
      if (!own) return;
      const st = getComputedStyle(n);
      if (st.visibility === 'hidden' || st.display === 'none' || n.closest('[hidden]')) return;
      const fg = lum(st.color);
      if (fg == null) return;
      const cr = ratio(fg, bgOf(n));
      if (cr < 4.5 && !(n.closest('button') && n.closest('button').disabled) && parseFloat(st.opacity) > 0.5) {
        issues.push(where + ' 흐린 글씨 "' + n.textContent.trim().slice(0, 20) + '" 대비 ' + cr.toFixed(2));
      }
      if (parseFloat(st.fontSize) < 14) issues.push(where + ' 작은 글씨 "' + n.textContent.trim().slice(0, 20) + '" ' + st.fontSize);
    });
  }

  const D = DP.debug;
  const screen = document.getElementById('screen');
  function q(a) { return screen.querySelector('[data-act="' + CSS.escape(a) + '"]'); }
  function clickTarget() { const el = q(D.target()); if (el) el.click(); return !!el; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  const report = { ok: [], fail: [], issues: [] };
  D.noRecord = true;
  D.noDebounce = true;

  // 1) 알려 주며 하기
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    let guard = 0;
    while (!D.finished && guard++ < 150) {
      const where = p.id + ' ' + (D.step + 1) + '단계';
      inspect(screen, where, report.issues);
      if (!document.querySelector('.hint-ring.on')) report.issues.push(where + ' 반짝임 없음');
      if (!clickTarget()) { report.fail.push(where + ': 반짝일 버튼 "' + D.target() + '" 이 화면에 없음'); break; }
    }
    if (D.finished) report.ok.push(p.id + ' 알려 주며 하기');
    else report.fail.push(p.id + ' 알려 주며 하기: 끝나지 않음');
  });

  // 2) 혼자서 해 보기: 과제마다 그대로 하면 성공
  DP.practices.forEach(function (p) {
    DP.missionsOf(p).forEach(function (m, mi) {
      DP.start(p.id, 'solo', mi);
      let guard = 0;
      while (!D.finished && guard++ < 150) {
        if (document.querySelector('.hint-ring.on')) { report.issues.push(p.id + ' ' + m.id + ' 혼자서 해 보기에 반짝임이 보임'); break; }
        if (!clickTarget()) { report.fail.push(p.id + ' ' + m.id + ' 혼자: 버튼 "' + D.target() + '" 없음'); break; }
      }
      inspect(screen, p.id + ' ' + m.id + ' 끝', report.issues);
      if (!D.finished) report.fail.push(p.id + ' ' + m.id + ' 혼자: 끝나지 않음');
      else if (!D.result.success) report.fail.push(p.id + ' ' + m.id + ' 혼자: 과제대로 했는데 다르다고 나옴 ' + JSON.stringify(D.result.diffs));
      else report.ok.push(p.id + ' ' + m.id + ' 과제 성공');
    });
  });

  // 3) 혼자서 해 보기: 고르는 단계 하나를 일부러 다르게
  DP.practices.forEach(function (p) {
    DP.missionsOf(p).forEach(function (m, mi) {
      DP.start(p.id, 'solo', mi);
      let guard = 0, changed = null;
      while (!D.finished && guard++ < 150) {
        const s = p.steps[D.step];
        if (!changed && s.set) {
          const t = D.target();
          const alt = Array.prototype.find.call(screen.querySelectorAll('[data-act]'), function (b) {
            return !b.disabled && b.dataset.act !== t && s.choose(b.dataset.act, D.state);
          });
          if (alt) { changed = alt.dataset.act; alt.click(); continue; }
        }
        if (!clickTarget()) { report.fail.push(p.id + ' ' + m.id + ' 다르게 고른 뒤 "' + D.target() + '" 없음 (' + changed + ')'); break; }
      }
      if (!changed) report.issues.push(p.id + ' ' + m.id + ' 다르게 고를 곳이 없음');
      else if (!D.finished) report.fail.push(p.id + ' ' + m.id + ' 다르게 고른 뒤 끝나지 않음');
      else if (D.result.success) report.fail.push(p.id + ' ' + m.id + ' "' + changed + '" 를 골랐는데 오늘의 과제와 같다고 나옴');
      else {
        if (!document.querySelector('#done-diffs li')) report.fail.push(p.id + ' ' + m.id + ' 다른 곳 목록이 안 보임');
        report.ok.push(p.id + ' ' + m.id + ' 다른 곳 ' + D.result.diffs.length + '개 찾음');
      }
    });
  });

  // 4) 알려 주며 하기: 틀린 버튼 / 고를 수 있는 다른 것 + 되돌리기
  const undoBtn = document.getElementById('undo');
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    let guard = 0, undos = 0;
    while (!D.finished && guard++ < 150) {
      const step = D.step, s = p.steps[step], t = D.target();
      const buttons = Array.prototype.filter.call(screen.querySelectorAll('[data-act]'), function (b) {
        return !b.disabled && b.dataset.free !== '1' && b.dataset.act !== t && !(s.accept && s.accept(b.dataset.act, D.state));
      });
      const plainWrong = buttons.find(function (b) { return !(s.choose && s.choose(b.dataset.act, D.state)); });
      const alt = buttons.find(function (b) { return s.choose && s.choose(b.dataset.act, D.state); });
      if (plainWrong) {
        const before = JSON.stringify(D.state);
        plainWrong.click();
        if (D.step !== step || D.finished) report.fail.push(p.id + ' ' + (step + 1) + '단계: 틀린 "' + plainWrong.dataset.act + '"에 넘어감');
        if (JSON.stringify(D.state) !== before) report.fail.push(p.id + ' ' + (step + 1) + '단계: 틀린 "' + plainWrong.dataset.act + '"이 상태를 바꿈');
        const sub = document.getElementById('say-sub');
        if (!sub.classList.contains('soft') || sub.textContent.indexOf('괜찮아요, 다시 해 볼까요?') !== 0) report.issues.push(p.id + ' ' + (step + 1) + '단계: 틀린 뒤 "괜찮아요, 다시 해 볼까요?" 없음');
      }
      if (alt) {
        const before = JSON.parse(JSON.stringify(D.state));
        alt.click();
        if (!D.finished) {
          if (!D.waitingUndo || undoBtn.hidden) report.fail.push(p.id + ' ' + (step + 1) + '단계: 다른 것 "' + alt.dataset.act + '" 뒤 되돌리기 없음');
          // 되돌리기 전에는 다른 버튼이 안 먹어야 함
          const any = screen.querySelector('[data-act]:not([disabled])');
          if (any) { const mid = JSON.stringify(D.state); any.click(); if (JSON.stringify(D.state) !== mid) report.fail.push(p.id + ' 되돌리기 전에 화면이 바뀜'); }
          undoBtn.click(); undos++;
          if (D.step !== step || !same(D.state, before)) report.fail.push(p.id + ' ' + (step + 1) + '단계: 되돌리기가 원래대로 안 됨');
        } else report.fail.push(p.id + ' ' + (step + 1) + '단계: 다른 것을 골랐더니 끝나 버림');
      }
      if (!clickTarget()) { report.fail.push(p.id + ' 오답 뒤: "' + D.target() + '" 없음'); break; }
    }
    if (!D.finished) report.fail.push(p.id + ' 오답 섞기: 끝나지 않음');
    else report.ok.push(p.id + ' 오답·되돌리기 ' + undos + '번');
  });

  // 5) 남은 시간
  DP.practices.filter(function (p) { return p.timer; }).forEach(function (p) {
    DP.start(p.id, 'guided');
    clickTarget();
    D.timeLeft = 15;
    if (!D.warnOn) report.fail.push(p.id + ' 알려 주며 하기: 시간 경고 창이 안 뜸');
    const ring = document.querySelector('.hint-ring.on');
    const cont = screen.querySelector('[data-sys]');
    if (!ring || !cont) report.fail.push(p.id + ' 알려 주며 하기: 경고 창 "계속하기"에 반짝임 없음');
    D.timeLeft = 0;
    if (D.step === 0 || !D.warnOn) report.fail.push(p.id + ' 알려 주며 하기: 0초에 기다려 주지 않음');
    inspect(screen, p.id + ' 시간 경고', report.issues);
    cont.click();
    if (D.warnOn || D.timeLeft !== p.timer) report.fail.push(p.id + ' 계속하기 뒤 시간이 다시 차지 않음');
    DP.start(p.id, 'solo', 0);
    clickTarget(); clickTarget();
    D.timeLeft = 0;
    if (D.step !== 0 || D.finished) report.fail.push(p.id + ' 혼자서 해 보기: 0초에 처음으로 안 감');
  });
  report.ok.push('남은 시간 ' + DP.practices.filter(function (p) { return p.timer; }).length + '개 연습');

  // 5-1) 키보드만으로: 화면이 바뀔 때마다 초점이 다음 누를 곳에 가 있어야 하고, Enter(=click)로 끝까지 가야 함
  D.keyboard = true;
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    let guard = 0, miss = 0;
    while (!D.finished && guard++ < 150) {
      const want = q(D.target());
      if (!want) { report.fail.push(p.id + ' 키보드: 누를 곳 없음'); break; }
      if (document.activeElement !== want) miss++;
      if (want.tabIndex < 0 || want.disabled) report.fail.push(p.id + ' 키보드: "' + D.target() + '" 을 Tab 으로 갈 수 없음');
      (document.activeElement === want ? document.activeElement : want).click();
    }
    if (!D.finished) report.fail.push(p.id + ' 키보드: 끝나지 않음');
    else if (miss) report.fail.push(p.id + ' 키보드: 초점이 다음 누를 곳에 없던 단계 ' + miss + '개');
    else report.ok.push(p.id + ' 키보드만으로 끝까지');
  });
  D.keyboard = false;

  // 5-2) 읽을 수 있는 이름: 보이는 모든 버튼·링크에 글자나 aria-label
  ['done', 'start'].forEach(function (id) { document.getElementById(id).hidden = false; });
  document.querySelectorAll('button, a[href], [role="button"]').forEach(function (b) {
    if (!b.offsetParent && getComputedStyle(b).position !== 'fixed') return;
    const name = (b.getAttribute('aria-label') || b.textContent || b.getAttribute('title') || '').trim();
    if (!name) report.issues.push('이름 없는 버튼/링크 ' + (b.id || b.className || b.tagName));
  });
  ['done', 'start'].forEach(function (id) { document.getElementById(id).hidden = true; });
  // 5-3) 초점 테두리: 3px 이상
  const probe = document.getElementById('restart');
  probe.focus();
  const ow = parseFloat(getComputedStyle(probe).outlineWidth);
  if (probe.matches(':focus-visible') && !(ow >= 3)) report.issues.push('초점 테두리가 얇음 ' + ow + 'px');
  probe.blur();

  // 6) 손떨림: 같은 버튼 두 번 빨리 → 한 번만
  D.noDebounce = false;
  DP.start('delivery', 'guided');
  ['cat:korean', 'store:kal', 'menu:kal'].forEach(function (a) { q(a).click(); });
  // 0.4초 안의 두 번째 '+' 는 무시되어야 함 (화면이 새로 그려져도 같은 이름이면 같은 버튼)
  q('qty:+').click(); q('qty:+').click();
  if (D.state.qty !== 2) report.fail.push('손떨림: 0.4초 안 두 번 눌렀는데 ' + D.state.qty + '그릇');
  else report.ok.push('손떨림 무시');
  D.noDebounce = true;

  report.issues = report.issues.filter(function (v, i, a) { return a.indexOf(v) === i; });
  ['done', 'start'].forEach(function (id) { document.getElementById(id).hidden = true; });
  document.querySelectorAll('.tool, .choice, .btn-main, .btn-sub').forEach(function (b) {
    const r = b.getBoundingClientRect();
    if (r.width && (r.width < 55.5 || r.height < 55.5)) report.issues.push('바깥 작은 버튼 "' + b.textContent.trim().slice(0, 12) + '" ' + Math.round(r.width) + '×' + Math.round(r.height));
  });
  if (document.documentElement.scrollWidth > window.innerWidth + 1) report.issues.push('가로로 넘침 ' + document.documentElement.scrollWidth + ' > ' + window.innerWidth);
  // 5-4) '바로 누를 곳으로' 건너뛰기 링크: Tab 첫 순서이고, 누르면 초점이 눌러야 할 곳으로
  (function () {
    const skip = document.getElementById('skip');
    if (!skip) { report.fail.push('건너뛰기 링크 "바로 누를 곳으로" 없음'); return; }
    const focusables = document.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (focusables[0] !== skip) report.fail.push('건너뛰기 링크가 Tab 첫 순서가 아님');
    DP.start('cafe', 'guided');
    skip.click();
    const want = q(D.target());
    if (!want || document.activeElement !== want) report.fail.push('건너뛰기 링크를 눌러도 초점이 눌러야 할 곳에 안 감');
    else report.ok.push('건너뛰기 링크 → 눌러야 할 곳');
    D.keyboard = false;
    want && want.blur();
  })();
  report.issues = report.issues.filter(function (v, i, a) { return a.indexOf(v) === i; });

  // 7) 폰 가로 화면(740×360): 모든 연습, 모든 단계에서 눌러야 할 곳이 화면 안에 보이고 안내 칸에 가려지지 않아야 함
  function landscape() {
    return new Promise(function (resolve) {
      const f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:fixed;left:0;top:0;width:740px;height:360px;border:0;opacity:0.01;pointer-events:none;z-index:-1';
      f.onload = function () {
        const w = f.contentWindow, d = f.contentDocument, LD = w.DP.debug;
        LD.noRecord = true; LD.noDebounce = true; LD.instantScroll = true;
        let bad = 0;
        w.DP.practices.forEach(function (p) {
          w.DP.start(p.id, 'guided');
          let guard = 0;
          while (!LD.finished && guard++ < 150) {
            const el = d.querySelector('#screen [data-act="' + w.CSS.escape(LD.target()) + '"]');
            if (!el) { report.fail.push('가로 ' + p.id + ': "' + LD.target() + '" 없음'); bad++; break; }
            LD.positionHint();
            const r = el.getBoundingClientRect();
            const inView = r.top >= -1 && r.bottom <= w.innerHeight + 1 && r.left >= -1 && r.right <= w.innerWidth + 1;
            const hit = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            const covered = !hit || !(hit === el || el.contains(hit));
            if (!inView || covered) {
              report.fail.push('가로 ' + p.id + ' ' + (LD.step + 1) + '단계: 눌러야 할 곳이 ' + (!inView ? '화면 밖' : '가려짐') + ' (' + LD.target() + ')');
              bad++;
            }
            el.click();
          }
        });
        if (d.documentElement.scrollWidth > w.innerWidth + 1) report.issues.push('가로 화면에서 옆으로 넘침 ' + d.documentElement.scrollWidth);
        if (!bad) report.ok.push('가로 화면 740×360: ' + w.DP.practices.length + '개 연습 모든 단계에서 눌러야 할 곳이 보임');
        f.remove();
        resolve();
      };
      f.src = 'practice.html?id=cafe&probe=landscape';
      document.body.appendChild(f);
    });
  }
  landscape().then(function () {
    report.issues = report.issues.filter(function (v, i, a) { return a.indexOf(v) === i; });
    window.DP_CHECK = report;
    console.log('자동 점검', JSON.stringify(report, null, 1));
  });
})();
