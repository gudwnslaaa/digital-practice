/* 쉬운 화면 점검: 어느 페이지에서나 불러온다 (첫 화면·연습 화면 등)
 *   const s = document.createElement('script'); s.src = 'tools/pagecheck.js'; document.body.appendChild(s);
 *   → window.DP_PAGECHECK = { issues: [...] }
 * 기계 화면(#screen) 바깥에서:
 *  - 글씨가 16px 보다 작거나, 바탕과 대비가 7:1 보다 낮으면 문제 (흐린 회색 작은 글씨 금지)
 *  - 버튼·링크는 글자가 있어야 함 (아이콘만 있는 버튼 금지). 큰 버튼 종류는 56px 이상
 *  - 옆으로 넘치면 문제
 * 기계 화면 안은 진짜 기계를 흉내 내느라 일부러 작은 글씨가 있어서 autocheck.js 가 따로 잰다.
 */
(function () {
  function lum(c) {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(function (x) { return parseFloat(x); });
    if (p.length === 4 && p[3] < 0.5) return null;
    const a = p.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function bgOf(el) {
    while (el && el.nodeType === 1) {
      const L = lum(getComputedStyle(el).backgroundColor);
      if (L != null) return L;
      el = el.parentElement;
    }
    return lum(getComputedStyle(document.body).backgroundColor) || 1;
  }
  function ratio(a, b) { const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); }
  function shown(n) {
    if (n.closest('[hidden], #screen, .device, .site-foot')) return false;
    const r = n.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    const st = getComputedStyle(n);
    return st.visibility !== 'hidden' && st.display !== 'none';
  }
  const issues = [];
  document.querySelectorAll('body *').forEach(function (n) {
    const own = Array.prototype.some.call(n.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); });
    if (!own || !shown(n)) return;
    const st = getComputedStyle(n);
    const t = n.textContent.trim().slice(0, 18);
    if (parseFloat(st.fontSize) < 15.5) issues.push('작은 글씨 "' + t + '" ' + st.fontSize);
    const fg = lum(st.color);
    if (fg == null) return;
    const cr = ratio(fg, bgOf(n));
    if (cr < 7 && parseFloat(st.opacity) > 0.5) issues.push('흐린 글씨 "' + t + '" 대비 ' + cr.toFixed(2));
  });
  document.querySelectorAll('button, a[href]').forEach(function (b) {
    if (!shown(b)) return;
    if (!b.textContent.trim()) issues.push('글자 없는 버튼/링크 ' + (b.id || b.className || b.tagName) + (b.getAttribute('aria-label') ? ' (aria-label 만 있음)' : ''));
    if (b.matches('.tool, .tile, .start-big, .choice, .btn-main, .btn-sub, .go, summary')) {
      const r = b.getBoundingClientRect();
      if (r.width < 55.5 || r.height < 47.5) issues.push('작은 버튼 "' + b.textContent.trim().slice(0, 12) + '" ' + Math.round(r.width) + '×' + Math.round(r.height));
    }
  });
  if (document.documentElement.scrollWidth > window.innerWidth + 1) issues.push('가로로 넘침 ' + document.documentElement.scrollWidth + ' > ' + window.innerWidth);
  window.DP_PAGECHECK = { issues: issues.filter(function (v, i, a) { return a.indexOf(v) === i; }) };
})();
