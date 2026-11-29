/* 녹음할 문장 모으기: 연습 페이지(practice.html)에서 불러온다. (node tools/serve.mjs 로 연 주소에서)
 *   const s = document.createElement('script'); s.src = 'tools/collect-lines.js'; document.body.appendChild(s);
 * 자동 점검(autocheck.js)을 한 번 돌리면서 소리로 읽는 문장을 모두 받아 적고, 연습마다 '알아 두면 좋아요'와
 * 늘 같은 완료 문구도 더한다. 끝나면 audio/lines.csv 로 저장하고 window.DP_LINES 에 결과를 남긴다.
 * 파일 이름: 한 연습에서만 나오는 문장은 '연습이름-001', 여러 연습에 나오는 문장은 'common-001'.
 * 이미 lines.csv 가 있으면 예전 파일 이름을 그대로 쓴다(녹음해 둔 mp3 이름이 바뀌지 않게).
 */
(async function () {
  const seen = {};      // 문장 → { ids: {연습: 1}, order }
  let order = 0;
  function add(line, id) {
    line = DP.plain(line);
    if (!line) return;
    const e = seen[line] || (seen[line] = { ids: {}, order: order++ });
    e.ids[id || 'common'] = 1;
  }
  DP.debug.speakHook = function (line) { const p = DP.debug.practice; add(line, p ? p.id : 'common'); };
  // 엔진에 있는 늘 같은 문장
  ['소리 안내를 켰어요.', '소리 확인이에요. 이 목소리가 들리면 연습할 준비가 끝났어요.', '그만할까요? 계속하려면 ‘계속하기’, 그만하려면 ‘처음 화면으로’를 눌러요.', '이제 천천히 말할게요.', '보통 빠르기로 말할게요.'].forEach(function (t) { add(t, 'common'); });

  await new Promise(function (r) { const s = document.createElement('script'); s.src = 'tools/autocheck.js?' + Date.now(); s.onload = r; s.onerror = r; document.body.appendChild(s); });
  // 혼자서 해 보기 과제 성공 문구까지 모으려고 과제마다 한 번 더 (완료 문구는 끝날 때 바로 받아 적음)
  DP.debug.noRecord = true; DP.debug.noDebounce = true;
  const screen = document.getElementById('screen');
  DP.practices.forEach(function (p) {
    DP.start(p.id, 'guided');
    let g = 0;
    while (!DP.debug.finished && g++ < 200) { const el = screen.querySelector('[data-act="' + CSS.escape(DP.debug.target()) + '"]'); if (!el) break; el.click(); }
    DP.missionsOf(p).forEach(function (m, mi) {
      DP.start(p.id, 'solo', mi);
      let k = 0;
      while (!DP.debug.finished && k++ < 200) { const el = screen.querySelector('[data-act="' + CSS.escape(DP.debug.target()) + '"]'); if (!el) break; el.click(); }
    });
    (p.tips || []).forEach(function (t) { add(t, p.id); });
  });
  DP.debug.speakHook = null;
  DP.debug.noDebounce = false;

  // 예전 파일 이름 이어 쓰기
  let old = {};
  try {
    const t = await (await fetch('audio/lines.csv', { cache: 'no-store' })).text();
    t.split(/\r?\n/).slice(1).forEach(function (line) { const m = line.match(/^([^,]+),"((?:[^"]|"")*)"$/); if (m) old[m[2].replace(/""/g, '"')] = m[1]; });
  } catch (e) { old = {}; }
  const used = {}; Object.keys(old).forEach(function (k) { used[old[k]] = 1; });
  const count = {};
  const rows = Object.keys(seen).sort(function (a, b) { return seen[a].order - seen[b].order; }).map(function (line) {
    let name = old[line];
    if (!name) {
      const ids = Object.keys(seen[line].ids);
      const base = ids.length === 1 ? ids[0] : 'common';
      do { count[base] = (count[base] || 0) + 1; name = base + '-' + String(count[base]).padStart(3, '0'); } while (used[name]);
      used[name] = 1;
    }
    return [name, line];
  });
  const csv = '파일이름,문장\n' + rows.map(function (r) { return r[0] + ',"' + r[1].replace(/"/g, '""') + '"'; }).join('\n') + '\n';
  let saved = false;
  try { saved = (await fetch('/__save/audio/lines.csv', { method: 'POST', body: csv })).ok; } catch (e) { saved = false; }
  window.DP_LINES = { count: rows.length, saved: saved, csv: saved ? null : csv };
  console.log('녹음 문장', rows.length, saved ? '→ audio/lines.csv 저장' : '(저장 못 함, window.DP_LINES.csv 를 복사하세요)');
})();
