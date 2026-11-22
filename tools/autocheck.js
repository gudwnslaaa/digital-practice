/* 자동 점검: 연습 페이지(practice.html)에서 실행한다.
 *   const s = document.createElement('script'); s.src = 'tools/autocheck.js'; document.body.appendChild(s);
 *   → 끝나면 window.DP_CHECK 에 결과가 들어간다. (또는 practice.html?id=cafe&check=1)
 * 모든 연습을 '따라 하기'로 처음부터 끝까지 반짝이는 버튼을 실제로 눌러 보고,
 * 단계마다 화면 안 버튼 크기(56px 이상)와 글씨 대비(4.5 이상)를 잰다.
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
      const c = getComputedStyle(el).backgroundColor;
      const L = lum(c);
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
    });
    root.querySelectorAll('[data-act]').forEach(function (b) {
      const r = b.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.width < 55.5 || r.height < 55.5) {
        issues.push(where + ' 작은 버튼 "' + b.dataset.act + '" ' + Math.round(r.width) + '×' + Math.round(r.height));
      }
    });
    root.querySelectorAll('*').forEach(function (n) {
      const own = Array.prototype.some.call(n.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); });
      if (!own) return;
      const st = getComputedStyle(n);
      if (st.visibility === 'hidden' || st.display === 'none') return;
      const fg = lum(st.color);
      if (fg == null) return;
      const op = parseFloat(st.opacity);
      const cr = ratio(fg, bgOf(n));
      if (cr < 4.5 && !(n.closest('button') && n.closest('button').disabled) && op > 0.5) {
        issues.push(where + ' 흐린 글씨 "' + n.textContent.trim().slice(0, 20) + '" 대비 ' + cr.toFixed(2));
      }
      if (parseFloat(st.fontSize) < 14) {
        issues.push(where + ' 작은 글씨 "' + n.textContent.trim().slice(0, 20) + '" ' + st.fontSize);
      }
    });
  }

  const report = { ok: [], fail: [], issues: [] };
  DP.debug.noRecord = true;
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    const screen = document.getElementById('screen');
    let guard = 0;
    while (!DP.debug.finished && guard++ < 120) {
      const where = p.id + ' ' + (DP.debug.step + 1) + '단계';
      inspect(screen, where, report.issues);
      const t = DP.debug.target();
      const el = t && screen.querySelector('[data-act="' + CSS.escape(t) + '"]');
      if (!el) { report.fail.push(where + ': 반짝일 버튼 "' + t + '" 이 화면에 없음'); break; }
      if (!document.querySelector('.hint-ring.on')) report.issues.push(where + ' 반짝임 없음');
      el.click();
    }
    if (DP.debug.finished) report.ok.push(p.id + ' (' + p.steps.length + '단계)');
    else if (!report.fail.some(function (f) { return f.indexOf(p.id) === 0; })) report.fail.push(p.id + ': 끝나지 않음');
  });
  // 2) 혼자 해보기: 반짝임이 나오면 안 됨
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'solo');
    const screen = document.getElementById('screen');
    let guard = 0;
    while (!DP.debug.finished && guard++ < 120) {
      if (document.querySelector('.hint-ring.on')) { report.issues.push(p.id + ' 혼자 해보기 ' + (DP.debug.step + 1) + '단계에 반짝임이 보임'); break; }
      const el = screen.querySelector('[data-act="' + CSS.escape(DP.debug.target()) + '"]');
      if (!el) { report.fail.push(p.id + ' 혼자 해보기: 버튼 없음'); break; }
      el.click();
    }
    if (!DP.debug.finished) report.fail.push(p.id + ' 혼자 해보기: 끝나지 않음');
  });

  // 3) 단계마다 틀린 버튼을 먼저 하나 눌러 봄: 단계가 넘어가면 안 되고, 부드러운 안내가 나와야 함
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    const screen = document.getElementById('screen');
    let guard = 0;
    while (!DP.debug.finished && guard++ < 120) {
      const step = DP.debug.step;
      const s = p.steps[step];
      const st = DP.debug.state;
      const target = DP.debug.target();
      const wrong = Array.prototype.find.call(screen.querySelectorAll('[data-act]'), function (b) {
        const a = b.dataset.act;
        if (b.disabled || b.dataset.free === '1' || a === target) return false;
        return s.accept ? !s.accept(a, st) : true;
      });
      if (wrong) {
        const before = JSON.stringify(DP.debug.state);
        wrong.click();
        if (DP.debug.step !== step || DP.debug.finished) report.fail.push(p.id + ' ' + (step + 1) + '단계: 틀린 "' + wrong.dataset.act + '"에 넘어감');
        if (JSON.stringify(DP.debug.state) !== before) report.fail.push(p.id + ' ' + (step + 1) + '단계: 틀린 "' + wrong.dataset.act + '"이 상태를 바꿈');
        const sub = document.getElementById('say-sub');
        if (!sub.classList.contains('soft') || !sub.textContent.trim()) report.issues.push(p.id + ' ' + (step + 1) + '단계: 틀린 뒤 안내 없음');
      }
      const el = screen.querySelector('[data-act="' + CSS.escape(DP.debug.target()) + '"]');
      if (!el) { report.fail.push(p.id + ' 오답 뒤: 버튼 없음'); break; }
      el.click();
    }
    if (!DP.debug.finished) report.fail.push(p.id + ' 오답 섞기: 끝나지 않음');
  });

  // 같은 문제는 한 번만
  report.issues = report.issues.filter(function (v, i, a) { return a.indexOf(v) === i; });
  ['done', 'start'].forEach(function (id) { document.getElementById(id).hidden = true; });
  // 기계 밖 버튼(위쪽 막대·안내·덮개)과 가로 넘침
  document.querySelectorAll('.tool, .choice, .btn-main, .btn-sub').forEach(function (b) {
    const r = b.getBoundingClientRect();
    if (r.width && (r.width < 55.5 || r.height < 55.5)) report.issues.push('바깥 작은 버튼 "' + b.textContent.trim().slice(0, 12) + '" ' + Math.round(r.width) + '×' + Math.round(r.height));
  });
  if (document.documentElement.scrollWidth > window.innerWidth + 1) report.issues.push('가로로 넘침 ' + document.documentElement.scrollWidth + ' > ' + window.innerWidth);
  report.issues = report.issues.filter(function (v, i, a) { return a.indexOf(v) === i; });
  window.DP_CHECK = report;
  console.log('자동 점검', JSON.stringify(report, null, 1));
})();
