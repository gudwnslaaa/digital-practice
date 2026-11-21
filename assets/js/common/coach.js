/* 연습 공통 틀 (Coach)
   모든 연습(카페 키오스크, 앞으로 기차표·병원·송금·택시 등)이 같이 쓰는 부분:
   - 연습 모드 / 실전 모드
   - 미션 고르기 → 미션 안내 → 연습 → 칭찬(또는 다시 해 보기) 화면
   - 큰 글씨 안내 + 음성 안내 + 눌러야 할 곳 반짝임
   - "괜찮아요, 다시 해 볼까요?" + 되돌리기
   - 실전 모드의 '도움말' 버튼

   각 연습은 DPCoach.run({ id, title, homeHref, missions, createSim }) 를 부릅니다.
   createSim(api) 는 { mount(el), reset(), hint(), undo(), destroy() } 를 돌려줍니다. */
(function () {
  const S = window.DPSpeech;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function run(cfg) {
    const params = new URLSearchParams(location.search);
    const mode = params.get("mode") === "real" ? "real" : "practice";
    const root = document.getElementById("app");
    const doneKey = "dp-done-" + cfg.id + "-" + mode;
    const doneList = () => (S.store.get(doneKey, "") || "").split(",").filter(Boolean);

    let mission = null, sim = null, stats = null, lastHint = "", helpGlowTimer = null;

    /* ---------- 공통 겉 틀 ---------- */
    root.className = "practice-app";
    root.innerHTML =
      '<div class="notice-strip">연습용이에요, 실제 주문이 되지 않아요</div>' +
      '<div class="topbar">' +
      '  <div class="title"><span class="mode-chip ' + (mode === "real" ? "real" : "") + '">' + (mode === "real" ? "실전" : "연습") + "</span>" + esc(cfg.title) + "</div>" +
      '  <button class="btn btn-plain" id="cMission" hidden>미션</button>' +
      '  <button class="btn btn-plain" id="cSound"></button>' +
      '  <button class="btn btn-plain" id="cExit">나가기</button>' +
      "</div>" +
      '<div class="practice-main" id="cMain"></div>';
    const main = $("#cMain");
    const soundBtn = $("#cSound");
    function paintSound() { soundBtn.textContent = S.enabled ? "🔊 소리" : "🔇 소리 끔"; soundBtn.setAttribute("aria-pressed", S.enabled ? "true" : "false"); }
    paintSound();
    soundBtn.onclick = () => { S.setEnabled(!S.enabled); paintSound(); if (S.enabled) say(lastHint || "소리를 켰어요"); };
    $("#cExit").onclick = () => sheet({
      kind: "help", title: "연습을 그만할까요?", text: "그만해도 괜찮아요. 언제든 다시 할 수 있어요.",
      buttons: [{ label: "계속 연습하기", cls: "btn-primary btn-lg" }, { label: "그만하기 (처음 화면)", cls: "btn-plain", act: () => { location.href = cfg.homeHref; } }],
    });
    $("#cMission").onclick = () => { if (mission) showMissionSheet(); };

    function say(text) { if (text) S.speak(text); }

    /* ---------- 팝업 ---------- */
    function sheet(o) {
      closeSheet();
      const ov = document.createElement("div");
      ov.className = "overlay"; ov.id = "cSheet";
      ov.innerHTML = '<div class="sheet ' + (o.kind || "") + '" role="dialog" aria-modal="true">' +
        "<h3>" + esc(o.title) + "</h3>" + (o.html || (o.text ? "<p>" + esc(o.text) + "</p>" : "")) +
        '<div class="btns"></div></div>';
      const box = $(".btns", ov);
      (o.buttons || [{ label: "확인", cls: "btn-primary btn-lg" }]).forEach(b => {
        const el = document.createElement("button");
        el.className = "btn btn-block " + (b.cls || "btn-plain");
        el.innerHTML = b.label;
        if (b.id) el.id = b.id;
        el.onclick = () => { closeSheet(); if (b.act) b.act(); };
        box.appendChild(el);
      });
      document.body.appendChild(ov);
      const first = box.querySelector("button"); if (first) first.focus({ preventScroll: true });
      if (o.speak !== false) say(o.speakText || (o.title + ". " + (o.text || "")));
    }
    function closeSheet() { const o = document.getElementById("cSheet"); if (o) o.remove(); }

    /* ---------- 1. 미션 고르기 ---------- */
    function showPick() {
      if (sim) { sim.destroy && sim.destroy(); sim = null; }
      mission = null; $("#cMission").hidden = true;
      const done = doneList();
      main.innerHTML = '<div class="panel-page"><div class="panel-inner">' +
        "<h2>" + (mode === "real" ? "실전처럼 해 볼 미션을 골라 주세요" : "어떤 미션을 연습할까요?") + "</h2>" +
        '<p class="lead">' + (mode === "real" ? "안내 없이 실제 키오스크처럼 해요. 막히면 ‘도움말’을 누르세요." : "처음이라면 1번부터 해 보세요. 화면 위에 큰 글씨 안내가 나와요.") + "</p>" +
        cfg.missions.map((m, i) =>
          '<button class="mission-card ' + (done.includes(m.id) ? "done" : "") + '" data-m="' + m.id + '">' +
          '<span class="num">' + (done.includes(m.id) ? "✓" : (i + 1)) + "</span>" +
          '<span class="body"><span class="t">' + esc(m.title) + '</span><span class="d">' + esc(m.short || "") +
          ' <span class="stars" aria-label="난이도 ' + m.level + '">' + "★".repeat(m.level) + "☆".repeat(3 - m.level) + "</span></span></span></button>"
        ).join("") +
        '<a class="btn btn-plain btn-lg btn-block" href="' + cfg.homeHref + '">처음 화면으로</a>' +
        "</div></div>";
      main.querySelectorAll("[data-m]").forEach(b => b.onclick = () => showIntro(cfg.missions.find(m => m.id === b.dataset.m)));
      lastHint = "";
    }

    /* ---------- 2. 미션 안내 ---------- */
    function missionHtml() {
      return '<div class="mission-big"><span class="tag">오늘의 미션</span>' + esc(mission.text) +
        (mission.checklist ? '<ul class="mission-checklist">' + mission.checklist.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul>" : "") + "</div>";
    }
    function showIntro(m) {
      mission = m;
      main.innerHTML = '<div class="panel-page"><div class="panel-inner">' + missionHtml() +
        '<p class="lead">' + (mode === "real" ? "준비되면 ‘시작하기’를 누르세요. 화면 위 ‘미션’ 버튼으로 언제든 다시 볼 수 있어요." : "준비되면 ‘시작하기’를 누르세요. 한 단계씩 알려 드릴게요.") + "</p>" +
        '<button class="btn btn-primary btn-xl btn-block" id="cGo">시작하기</button>' +
        '<button class="btn btn-plain btn-lg btn-block" id="cBack">다른 미션 고르기</button>' +
        "</div></div>";
      $("#cGo").onclick = startPlay;
      $("#cBack").onclick = showPick;
      say("오늘의 미션입니다. " + m.text);
    }
    function showMissionSheet() {
      sheet({ kind: "help", title: "오늘의 미션", html: missionHtml(), speakText: "오늘의 미션입니다. " + mission.text, buttons: [{ label: "확인", cls: "btn-primary btn-lg" }] });
    }

    /* ---------- 3. 연습 ---------- */
    function startPlay() {
      $("#cMission").hidden = false;
      stats = { start: Date.now(), wrong: 0, undo: 0, help: 0 };
      lastHint = "";
      const coachHtml = mode === "practice"
        ? '<div class="coach"><div class="guide" aria-live="polite"><p class="guide-text" id="cGuide"></p><button class="btn" id="cReplay"><span aria-hidden="true">🔊</span> <span>다시 듣기</span></button></div>' +
          '<div class="mission-mini"><span class="label">미션</span><span class="txt">' + esc(mission.text) + "</span></div></div>"
        : '<div class="coach"><div class="mission-mini"><span class="label">미션</span><span class="txt">' + esc(mission.text) + "</span></div>" +
          '<div class="real-help"><span class="txt">막히면 눌러 보세요</span><button class="btn btn-secondary" id="cHelp">❓ 도움말</button></div></div>';
      main.innerHTML = coachHtml + '<div class="stage" id="cStage"></div>';
      if (mode === "practice") $("#cReplay").onclick = () => say(lastHint);
      else $("#cHelp").onclick = showHelp;
      sim = cfg.createSim(api);
      sim.mount($("#cStage"));
    }

    function applyGlow(key) {
      const stage = $("#cStage"); if (!stage) return;
      stage.querySelectorAll(".glow").forEach(e => e.classList.remove("glow", "glow-finger"));
      if (!key) return;
      const el = stage.querySelector('[data-k="' + key + '"]');
      if (el) {
        el.classList.add("glow", "glow-finger");
        // 화면 밖이면 보이게
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }

    function showHelp() {
      const h = sim.hint();
      stats.help++;
      sheet({
        kind: "help", title: "도움말", text: h.text,
        buttons: [
          { label: "눌러야 할 곳 보여 주기", cls: "btn-primary btn-lg", act: () => { applyGlow(h.key); clearTimeout(helpGlowTimer); helpGlowTimer = setTimeout(() => applyGlow(null), 7000); } },
          { label: "미션 다시 보기", cls: "btn-plain", act: showMissionSheet },
          { label: "닫기", cls: "btn-plain" },
        ],
      });
    }

    /* ---------- 연습 내용(sim)이 쓰는 기능 ---------- */
    const api = {
      mode,
      get mission() { return mission; },
      /* 화면이 바뀔 때마다 sim 이 부릅니다 */
      changed() {
        if (!sim) return;
        const h = sim.hint();
        if (mode === "practice") {
          const g = $("#cGuide"); if (g) g.textContent = h.text;
          applyGlow(h.key);
          if (h.text !== lastHint) { lastHint = h.text; if (!document.getElementById("cSheet")) say(h.speak || h.text); }
        } else {
          lastHint = h.text;
          if (helpGlowTimer) applyGlow(null);
        }
      },
      /* 연습 모드에서 미션과 다르게 눌렀을 때 — 혼내지 않기 */
      wrong(reason) {
        if (mode !== "practice") return false;
        stats.wrong++;
        sheet({
          kind: "gentle", title: "괜찮아요, 다시 해 볼까요?", text: reason,
          buttons: [
            { label: "↩ 되돌리기", cls: "btn-primary btn-lg", id: "cUndo", act: () => { stats.undo++; sim.undo(); } },
            { label: "그대로 두고 계속하기", cls: "btn-plain", act: () => api.changed() },
          ],
        });
        return true;
      },
      /* 두 모드 모두 보여 주는 짧은 안내 */
      info(title, text, after) {
        sheet({ kind: "gentle", title, text, buttons: [{ label: "알겠어요", cls: "btn-primary btn-lg", act: () => { if (after) after(); api.changed(); } }] });
      },
      closeSheet,
      say,
      /* 주문(과제)이 끝났을 때 */
      finish(result) {
        if (sim) { sim.destroy && sim.destroy(); sim = null; }
        closeSheet();
        const sec = Math.round((Date.now() - stats.start) / 1000);
        const time = sec >= 60 ? Math.floor(sec / 60) + "분 " + (sec % 60) + "초" : sec + "초";
        if (result.success) {
          const d = doneList(); if (!d.includes(mission.id)) { d.push(mission.id); S.store.set(doneKey, d.join(",")); }
          const idx = cfg.missions.indexOf(mission);
          const next = cfg.missions[idx + 1];
          const words = ["참 잘하셨어요!", "정말 잘하셨어요!", "훌륭해요!"];
          const head = words[idx % words.length];
          main.innerHTML = '<div class="praise" id="cPraise"><div class="confetti" aria-hidden="true">' + confetti() + '</div><div class="praise-inner">' +
            '<div class="medal" aria-hidden="true">🏅</div><h2>' + head + "</h2>" +
            '<p class="msg">' + esc(mission.praise || "미션을 끝까지 해내셨어요.") + "</p>" +
            '<div class="stat">걸린 시간 ' + time + (stats.undo ? " · 되돌리기 " + stats.undo + "번" : "") + (stats.help ? " · 도움말 " + stats.help + "번" : "") +
            "<br>" + (mode === "practice" ? "이제 안내 없이 ‘실전처럼’도 해 보세요." : "실제 키오스크 앞에서도 이렇게 하시면 돼요.") + "</div>" +
            '<div class="btns">' +
            (next ? '<button class="btn btn-primary btn-lg btn-block" id="rNext">다음 미션 하기</button>' : "") +
            (mode === "practice" ? '<a class="btn btn-secondary btn-lg btn-block" href="?mode=real&mission=' + mission.id + '">이 미션 실전처럼 해 보기</a>' : '<button class="btn btn-secondary btn-lg btn-block" id="rAgain">한 번 더 하기</button>') +
            '<button class="btn btn-plain btn-lg btn-block" id="rPick">미션 목록</button>' +
            '<a class="btn btn-plain btn-lg btn-block" href="' + cfg.homeHref + '">처음 화면으로</a></div></div></div>';
          if (next) $("#rNext").onclick = () => showIntro(next);
          if ($("#rAgain")) $("#rAgain").onclick = () => showIntro(mission);
          $("#rPick").onclick = showPick;
          say(head + " " + (mission.praise || "미션을 끝까지 해내셨어요."));
        } else {
          main.innerHTML = '<div class="praise retry"><div class="praise-inner">' +
            '<div class="medal" aria-hidden="true">🌱</div><h2>주문을 끝까지 하셨어요!</h2>' +
            '<p class="msg">끝까지 해 보신 것만으로도 잘하신 거예요. 미션과 조금 다른 곳이 있었어요.</p>' +
            '<div class="stat"><ul style="margin:0;padding-left:1.2em">' + result.problems.map(p => "<li>" + esc(p) + "</li>").join("") + "</ul></div>" +
            '<div class="btns"><button class="btn btn-primary btn-lg btn-block" id="rAgain">다시 해 볼까요?</button>' +
            (mode === "real" ? '<a class="btn btn-secondary btn-lg btn-block" href="?mode=practice&mission=' + mission.id + '">안내 받으며 연습하기</a>' : "") +
            '<button class="btn btn-plain btn-lg btn-block" id="rPick">미션 목록</button></div></div></div>';
          $("#rAgain").onclick = () => showIntro(mission);
          $("#rPick").onclick = showPick;
          say("주문을 끝까지 하셨어요! 미션과 조금 다른 곳이 있었어요. " + result.problems.join(" "));
        }
        $("#cMission").hidden = true;
        lastHint = "";
      },
    };

    function confetti() {
      const colors = ["#f59e0b", "#c2410c", "#16a34a", "#2563eb", "#fde047", "#db2777"];
      let s = "";
      for (let i = 0; i < 40; i++) s += '<i style="left:' + (Math.random() * 100).toFixed(1) + "%;background:" + colors[i % colors.length] + ";animation-delay:" + (Math.random() * 1.2).toFixed(2) + "s;animation-duration:" + (2.4 + Math.random() * 1.6).toFixed(2) + 's"></i>';
      return s;
    }

    /* 시작 */
    const pre = params.get("mission");
    const m = pre && cfg.missions.find(x => x.id === pre);
    if (m) showIntro(m); else showPick();
    return api;
  }

  window.DPCoach = { run, esc };
})();
