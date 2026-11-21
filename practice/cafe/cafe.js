/* 카페 키오스크 연습 — 가상 매장 '햇살카페'
   흐름: 시작 → 매장/포장 → 메뉴(커피·음료·디저트) → 옵션 → (추가 상품 권유) → 주문 확인
        → (포인트 적립 묻기) → 결제 방법 → 카드 꽂기 → 영수증 → 주문 번호 */
(function () {
  const D = window.CAFE_DATA;
  const ART = window.CAFE_ART;
  const esc = window.DPCoach.esc;
  const ITEMS = Object.fromEntries(D.items.map(i => [i.id, i]));
  const TAB = Object.fromEntries(D.tabs.map(t => [t.id, t]));
  const won = n => n.toLocaleString("ko-KR") + "원";
  const isDrink = it => !!it.temps;
  const unit = it => (isDrink(it) ? "잔" : "개");
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b; };
  const eul = w => w + josa(w, "을", "를");
  const q = (w, a, b) => "‘" + w + "’" + josa(w, a, b); // ‘이름’ + 조사
  const j = (w, a, b) => w + josa(w, a, b);
  const TEMP = { hot: "뜨겁게", ice: "차갑게" };
  const SIZE = { regular: "보통", large: "큰 사이즈" };
  const clone = o => JSON.parse(JSON.stringify(o));
  const fast = new URLSearchParams(location.search).get("fast") === "1";

  function linePrice(l) {
    const it = ITEMS[l.id];
    return (it.price + (l.size === "large" ? D.extra.large : 0) + (l.shot || 0) * D.extra.shot) * l.qty;
  }
  function sig(l) { const it = ITEMS[l.id]; return isDrink(it) ? [l.id, l.temp, l.size, l.shot || 0].join("|") : l.id; }
  function optText(l) {
    const it = ITEMS[l.id]; if (!isDrink(it)) return "";
    return [TEMP[l.temp], SIZE[l.size], it.shot ? "샷 추가 " + (l.shot || 0) + "번" : ""].filter(Boolean).join(" · ");
  }

  /* 장바구니가 미션과 얼마나 맞는지 */
  function analyze(cart, m) {
    const have = {};
    cart.forEach(l => { have[sig(l)] = (have[sig(l)] || 0) + l.qty; });
    const missing = [], extras = [];
    const want = {};
    m.items.forEach(mi => {
      const s = sig(mi); want[s] = mi.qty;
      const h = have[s] || 0;
      if (h < mi.qty) missing.push({ mi, have: h });
      if (h > mi.qty) extras.push({ kind: "over", mi, have: h });
    });
    Object.keys(have).forEach(s => { if (!(s in want)) extras.push({ kind: "wrong", s, line: cart.find(l => sig(l) === s) }); });
    return { missing, extras, ok: !missing.length && !extras.length };
  }
  function diffReason(line, m) {
    const it = ITEMS[line.id];
    const mi = m.items.find(x => x.id === line.id);
    if (!mi) return q(it.name, "은", "는") + " 이번 미션에 없는 메뉴예요.";
    const want = [], got = [];
    if (isDrink(it)) {
      if (line.temp !== mi.temp) { want.push("‘" + TEMP[mi.temp] + "’"); got.push("‘" + TEMP[line.temp] + "’"); }
      if (line.size !== mi.size) { want.push("‘" + SIZE[mi.size] + "’"); got.push("‘" + SIZE[line.size] + "’"); }
      if ((line.shot || 0) !== mi.shot) { want.push(mi.shot ? "샷 추가 " + mi.shot + "번" : "샷 추가 없이"); got.push(line.shot ? "샷 추가 " + line.shot + "번" : "샷 추가 없이"); }
    }
    return want.length ? "담은 " + it.name + josa(it.name, "은", "는") + " " + got.join(", ") + ", 미션은 " + want.join(", ") + "예요." : "";
  }
  function problemsFor(st, m) {
    const out = [];
    if (st.dine !== m.dine) out.push(m.dine === "takeout" ? "‘포장하기’를 골라야 했는데 ‘매장에서 먹기’로 주문했어요." : "‘매장에서 먹기’를 골라야 했는데 ‘포장하기’로 주문했어요.");
    const a = analyze(st.cart, m);
    const usedWrong = new Set();
    a.missing.forEach(({ mi, have }) => {
      const it = ITEMS[mi.id];
      const near = a.extras.find(e => e.kind === "wrong" && e.line.id === mi.id && !usedWrong.has(e.s));
      if (near && have === 0) { usedWrong.add(near.s); out.push(diffReason(near.line, m) || it.name + "의 옵션이 달라요."); }
      else if (have === 0) out.push(it.name + " " + j(mi.qty + unit(it), "이", "가") + " 빠졌어요.");
      else out.push(j(it.name, "이", "가") + " " + (mi.qty - have) + unit(it) + " 모자라요. (미션: " + mi.qty + unit(it) + ")");
    });
    a.extras.forEach(e => {
      if (e.kind === "over") { const it = ITEMS[e.mi.id]; out.push(j(it.name, "이", "가") + " 미션보다 " + (e.have - e.mi.qty) + unit(it) + " 더 담겼어요."); }
      else if (!usedWrong.has(e.s)) { const nm = ITEMS[e.line.id].name; out.push("미션에 없는 " + q(nm + (isDrink(ITEMS[e.line.id]) ? " (" + optText(e.line) + ")" : ""), "이", "가") + " 들어갔어요."); }
    });
    return out;
  }

  function createSim(api) {
    const m = api.mission;
    const practice = api.mode === "practice";
    const LIMIT = fast ? 25 : (practice ? 120 : 90);
    const WARN = 15;
    let el = null, st = null, hist = [], tick = null, token = 0;

    function fresh() {
      return { screen: "start", dine: null, tab: "coffee", cart: [], modal: null, upsellDone: false, card: "ready", orderNo: null, receipt: null, time: LIMIT };
    }
    function snap() { hist.push(clone(st)); if (hist.length > 60) hist.shift(); }
    function go(fn) { snap(); fn(); render(); }

    /* ---------- 그리기 ---------- */
    function header(showTimer) {
      return '<div class="k-head"><div class="k-logo">' + ART("sun") + "<b>" + esc(D.shopName) + "</b></div>" +
        (st.dine ? '<span class="k-chip">' + (st.dine === "takeout" ? "포장" : "매장") + "</span>" : "") +
        (showTimer ? '<span class="k-timer" aria-label="남은 시간"><span class="k-time">' + st.time + "</span>초</span>" : "") +
        '<button class="k-home" data-a="home" data-k="home">처음으로</button></div>';
    }

    function screenStart() {
      return '<button class="k-start" data-a="start" data-k="start">' +
        '<span class="k-start-logo">' + ART("sun") + "</span>" +
        '<span class="k-start-name">' + esc(D.shopName) + "</span>" +
        '<span class="k-start-sub">맛있는 하루를 시작하세요</span>' +
        '<span class="k-start-touch">주문하시려면 화면을 눌러 주세요</span></button>';
    }

    function screenDine() {
      return header(true) + '<div class="k-body k-center"><h2 class="k-q">드시고 가세요?<br>가지고 가세요?</h2>' +
        '<div class="k-dine">' +
        '<button class="k-dine-btn" data-a="dine" data-v="here" data-k="dine-here">' + ART("tray") + "<span>매장에서 먹기</span></button>" +
        '<button class="k-dine-btn" data-a="dine" data-v="takeout" data-k="dine-takeout">' + ART("bag") + "<span>포장하기</span></button>" +
        "</div></div>";
    }

    function screenMenu() {
      const items = D.items.filter(i => i.tab === st.tab);
      const count = st.cart.reduce((s, l) => s + l.qty, 0);
      const total = st.cart.reduce((s, l) => s + linePrice(l), 0);
      return header(true) +
        '<div class="k-tabs" role="tablist">' + D.tabs.map(t =>
          '<button role="tab" aria-selected="' + (t.id === st.tab) + '" class="k-tab ' + (t.id === st.tab ? "on" : "") + '" data-a="tab" data-v="' + t.id + '" data-k="tab-' + t.id + '">' + t.label + "</button>").join("") + "</div>" +
        '<div class="k-body k-grid-wrap" id="kScroll"><div class="k-grid">' + items.map(it =>
          '<button class="k-item" data-a="item" data-v="' + it.id + '" data-k="item-' + it.id + '">' +
          (it.best ? '<span class="k-badge">BEST</span>' : "") +
          (it.temps && it.temps.length === 1 ? '<span class="k-badge k-only ' + it.temps[0] + '">' + (it.temps[0] === "ice" ? "ICE" : "HOT") + " 전용</span>" : "") +
          '<span class="k-art">' + ART(it.art, it.color, it.temps && it.temps.length === 1 ? it.temps[0] : "hot") + "</span>" +
          '<span class="k-name">' + esc(it.name) + '</span><span class="k-price">' + won(it.price) + "</span></button>").join("") +
        "</div></div>" +
        '<div class="k-cartbar">' +
        '<div class="k-cart-info"><div class="k-cart-list">' + (st.cart.length ? st.cart.map(l => '<span class="k-mini">' + esc(ITEMS[l.id].name) + " " + l.qty + "</span>").join("") : '<span class="k-empty">담은 메뉴가 없어요</span>') + "</div>" +
        '<div class="k-cart-sum">' + count + "개 · <b>" + won(total) + "</b></div></div>" +
        '<button class="k-order" data-a="toCart" data-k="order">주문하기</button></div>';
    }

    function screenCart() {
      const total = st.cart.reduce((s, l) => s + linePrice(l), 0);
      return header(true) + '<div class="k-title">주문 내역을 확인해 주세요 <span class="k-chip dark">' + (st.dine === "takeout" ? "포장" : "매장") + "</span></div>" +
        '<div class="k-body" id="kScroll">' + (st.cart.length ? st.cart.map((l, i) => {
          const it = ITEMS[l.id];
          return '<div class="k-line"><div class="k-line-art">' + ART(it.art, it.color, l.temp || "hot") + '</div><div class="k-line-main"><b>' + esc(it.name) + "</b>" +
            (optText(l) ? '<span class="k-line-opt">' + optText(l) + "</span>" : "") +
            '<span class="k-line-price">' + won(linePrice(l)) + "</span></div>" +
            '<div class="k-line-ctrl"><div class="k-stepper"><button class="k-sm" data-a="cq" data-v="' + i + ':-1" data-k="cq-minus-' + i + '" aria-label="하나 빼기">－</button><span>' + l.qty + '</span><button class="k-sm" data-a="cq" data-v="' + i + ':1" data-k="cq-plus-' + i + '" aria-label="하나 더">＋</button></div>' +
            '<button class="k-del" data-a="del" data-v="' + i + '" data-k="del-' + i + '">삭제</button></div></div>';
        }).join("") : '<p class="k-empty big">담은 메뉴가 없어요</p>') + "</div>" +
        '<div class="k-total">총 결제 금액 <b>' + won(total) + "</b></div>" +
        '<div class="k-actions"><button class="k-btn sub" data-a="more" data-k="more">메뉴 더 고르기</button><button class="k-btn" data-a="pay" data-k="pay">결제하기</button></div>';
    }

    function screenPay() {
      const total = st.cart.reduce((s, l) => s + linePrice(l), 0);
      return header(true) + '<div class="k-title">결제 방법을 선택해 주세요</div>' +
        '<div class="k-body"><div class="k-paygrid">' +
        '<button class="k-pay" data-a="method" data-v="card" data-k="pay-card"><span class="k-pay-ico">💳</span>카드 결제</button>' +
        '<button class="k-pay" data-a="method" data-v="easy" data-k="pay-easy"><span class="k-pay-ico">📱</span>간편결제<small>바코드 · QR</small></button>' +
        '<button class="k-pay" data-a="method" data-v="coupon" data-k="pay-coupon"><span class="k-pay-ico">🎟️</span>쿠폰 · 기프티콘</button>' +
        "</div></div>" +
        '<div class="k-total">결제할 금액 <b>' + won(total) + "</b></div>" +
        '<div class="k-actions"><button class="k-btn sub" data-a="backCart" data-k="back-cart">이전</button></div>';
    }

    function screenCard() {
      const total = st.cart.reduce((s, l) => s + linePrice(l), 0);
      const msg = { ready: "카드를 투입구에 꽂아 주세요", processing: "결제 중입니다<br>카드를 빼지 마세요", remove: "결제가 완료되었습니다<br>카드를 빼 주세요" }[st.card];
      return header(st.card === "ready") + '<div class="k-body k-center k-cardpage">' +
        '<p class="k-amount">결제할 금액 <b>' + won(total) + "</b></p>" +
        '<h2 class="k-q ' + (st.card === "processing" ? "k-wait" : "") + '">' + msg + "</h2>" +
        (st.card === "processing" ? '<div class="k-spin" aria-hidden="true"></div>' : "") +
        '<div class="k-reader-art"><div class="k-slot"><span>카드 투입구</span></div>' +
        '<button class="k-card state-' + st.card + '" data-a="card" data-k="card" aria-label="카드">' +
        '<span class="k-chip-gold"></span><span class="k-card-name">연습 카드</span><span class="k-card-no">0000 · 연습용</span></button>' +
        (st.card === "ready" ? '<p class="k-hint-small">▲ 금색 칩이 위로, 앞면이 보이게</p>' : "") +
        "</div></div>" +
        (st.card === "ready" ? '<div class="k-actions"><button class="k-btn sub" data-a="cancelPay" data-k="cancel-pay">결제 취소</button></div>' : "");
    }

    function screenNumber() {
      return header(false) + '<div class="k-body k-center"><p class="k-q small">주문이 완료되었습니다</p>' +
        '<div class="k-orderno"><span>주문 번호</span><b>' + st.orderNo + "</b></div>" +
        '<p class="k-desc">음료가 준비되면 화면에 번호가 나와요.<br>번호를 꼭 기억해 주세요.</p>' +
        '<button class="k-btn wide" data-a="finish" data-k="done">확인</button></div>';
    }

    function modalHtml() {
      const md = st.modal; if (!md) return "";
      let inner = "";
      if (md.type === "option") {
        const it = ITEMS[md.id];
        const price = linePrice(md);
        inner = '<div class="k-pop k-opt"><div class="k-pop-head">' + '<span class="k-pop-art">' + ART(it.art, it.color, md.temp || it.temps[0]) + "</span><div><b>" + esc(it.name) + "</b><span>" + won(it.price) + "</span></div></div>" +
          '<div class="k-opt-sec"><p class="k-opt-t">온도 <small>(필수)</small></p><div class="k-seg">' +
          ["hot", "ice"].map(t => {
            const ok = it.temps.includes(t);
            return '<button class="k-seg-btn ' + t + (md.temp === t ? " on" : "") + '" ' + (ok ? "" : "disabled") + ' data-a="opt" data-v="temp:' + t + '" data-k="temp-' + t + '">' + (t === "hot" ? "HOT<small>뜨겁게</small>" : "ICE<small>차갑게</small>") + (ok ? "" : "<em>선택 불가</em>") + "</button>";
          }).join("") + "</div></div>" +
          (it.size ? '<div class="k-opt-sec"><p class="k-opt-t">크기</p><div class="k-seg">' +
            '<button class="k-seg-btn' + (md.size === "regular" ? " on" : "") + '" data-a="opt" data-v="size:regular" data-k="size-regular">보통</button>' +
            '<button class="k-seg-btn' + (md.size === "large" ? " on" : "") + '" data-a="opt" data-v="size:large" data-k="size-large">큰 사이즈<small>+' + won(D.extra.large) + "</small></button></div></div>" : "") +
          (it.shot ? '<div class="k-opt-sec k-row"><p class="k-opt-t">샷 추가 <small>+' + won(D.extra.shot) + '</small></p><div class="k-stepper"><button class="k-sm" data-a="opt" data-v="shot:-1" data-k="shot-minus" aria-label="샷 빼기">－</button><span>' + md.shot + '</span><button class="k-sm" data-a="opt" data-v="shot:1" data-k="shot-plus" aria-label="샷 더하기">＋</button></div></div>' : "") +
          '<div class="k-opt-sec k-row"><p class="k-opt-t">수량</p><div class="k-stepper"><button class="k-sm" data-a="opt" data-v="qty:-1" data-k="qty-minus" aria-label="수량 빼기">－</button><span>' + md.qty + '</span><button class="k-sm" data-a="opt" data-v="qty:1" data-k="qty-plus" aria-label="수량 더하기">＋</button></div></div>' +
          '<div class="k-actions in"><button class="k-btn sub" data-a="optCancel" data-k="opt-cancel">취소</button><button class="k-btn" data-a="optAdd" data-k="opt-add">' + won(price) + " 담기</button></div></div>";
      } else if (md.type === "upsell") {
        const it = ITEMS[D.upsellItem];
        inner = '<div class="k-pop k-upsell"><p class="k-pop-title">함께 드시면 더 맛있어요!</p><span class="k-pop-art big">' + ART(it.art, it.color) + "</span>" +
          '<p class="k-pop-text"><b>' + esc(it.name) + "</b> " + won(it.price) + '</p><p class="k-pop-sub">지금 같이 주문하시겠어요?</p>' +
          '<button class="k-btn wide" data-a="upsell" data-v="yes" data-k="upsell-yes">추가하기</button>' +
          '<button class="k-link" data-a="upsell" data-v="no" data-k="upsell-no">추가 안 함</button></div>';
      } else if (md.type === "points") {
        inner = '<div class="k-pop"><p class="k-pop-title">포인트를 적립하시겠어요?</p><p class="k-pop-sub">전화번호로 적립할 수 있어요</p>' +
          '<button class="k-btn wide" data-a="points" data-v="yes" data-k="points-yes">적립하기</button>' +
          '<button class="k-btn wide sub" data-a="points" data-v="no" data-k="points-no">적립 안 함</button></div>';
      } else if (md.type === "receipt") {
        inner = '<div class="k-pop"><p class="k-pop-title">영수증을 출력하시겠어요?</p>' +
          '<div class="k-actions in"><button class="k-btn sub" data-a="receipt" data-v="no" data-k="receipt-no">출력 안 함</button><button class="k-btn" data-a="receipt" data-v="yes" data-k="receipt-yes">출력</button></div></div>';
      } else if (md.type === "confirmHome") {
        inner = '<div class="k-pop"><p class="k-pop-title">주문을 취소하고<br>처음 화면으로 갈까요?</p><p class="k-pop-sub">담은 메뉴가 모두 지워져요</p>' +
          '<div class="k-actions in"><button class="k-btn sub" data-a="homeNo" data-k="home-no">아니요</button><button class="k-btn" data-a="homeYes" data-k="home-yes">예</button></div></div>';
      } else if (md.type === "timeout") {
        inner = '<div class="k-pop k-timeout"><p class="k-pop-title">⏰ 시간이 얼마 남지 않았어요</p><p class="k-pop-sub"><b class="k-time">' + st.time + "</b>초 뒤에 처음 화면으로 돌아갑니다</p>" +
          '<button class="k-btn wide" data-a="keepGoing" data-k="timeout-continue">계속 주문하기</button></div>';
      } else if (md.type === "toast") {
        inner = '<div class="k-pop small"><p class="k-pop-title">' + esc(md.text) + '</p><button class="k-btn wide" data-a="' + (md.back ? "restoreModal" : "closeModal") + '" data-k="toast-ok">확인</button></div>';
      }
      return '<div class="k-dim">' + inner + "</div>";
    }

    function render() {
      if (!el) return;
      const scroller = el.querySelector("#kScroll");
      const keepScroll = scroller && scroller.dataset.view === st.screen + st.tab ? scroller.scrollTop : 0;
      const body = { start: screenStart, dine: screenDine, menu: screenMenu, cart: screenCart, pay: screenPay, card: screenCard, number: screenNumber }[st.screen]();
      el.querySelector(".k-screen").innerHTML = body + modalHtml() + (st.flash ? '<div class="k-flash" role="status">✔ ' + esc(st.flash) + "</div>" : "");
      st.flash = null;
      el.querySelector(".k-screen").dataset.screen = st.screen;
      const sc = el.querySelector("#kScroll");
      if (sc) { sc.dataset.view = st.screen + st.tab; sc.scrollTop = keepScroll; }
      api.changed();
    }

    function kToast(text) { st.modal = { type: "toast", text }; }

    /* ---------- 누르기 ---------- */
    function onTap(e) {
      const b = e.target.closest("[data-a]");
      if (!b || !el.contains(b) || b.disabled) return;
      const a = b.dataset.a, v = b.dataset.v;
      handle(a, v);
    }

    function handle(a, v) {
      const md = st.modal;
      switch (a) {
        case "start": go(() => { st.screen = "dine"; }); break;
        case "dine":
          go(() => { st.dine = v; st.screen = "menu"; });
          if (v !== m.dine) api.wrong(m.dine === "takeout" ? "이번 미션은 가지고 가는 ‘포장’이에요. ‘되돌리기’를 누르고 ‘포장하기’를 골라 볼까요?" : "이번 미션은 ‘매장에서 먹기’예요. ‘되돌리기’를 누르고 다시 골라 볼까요?");
          break;
        case "tab": st.tab = v; render(); break;
        case "item": {
          const it = ITEMS[v];
          if (isDrink(it)) {
            go(() => { st.modal = { type: "option", id: v, temp: it.temps.length === 1 ? it.temps[0] : null, size: "regular", shot: 0, qty: 1 }; });
          } else {
            go(() => { addLine({ id: v, temp: null, size: null, shot: 0, qty: 1 }); st.flash = it.name + " 1개를 담았어요"; });
            checkAdd({ id: v, qty: 1 });
          }
          break;
        }
        case "opt": {
          const [k, val] = v.split(":");
          if (k === "temp") md.temp = val;
          else if (k === "size") md.size = val;
          else if (k === "shot") md.shot = Math.max(0, Math.min(3, md.shot + Number(val)));
          else if (k === "qty") md.qty = Math.max(1, Math.min(9, md.qty + Number(val)));
          render();
          break;
        }
        case "optCancel": st.modal = null; render(); break;
        case "optAdd": {
          if (!md.temp) { kToastKeep("온도(HOT/ICE)를 먼저 선택해 주세요"); break; }
          const line = { id: md.id, temp: md.temp, size: md.size, shot: md.shot, qty: md.qty };
          go(() => {
            addLine(line);
            st.modal = null;
            if (!st.upsellDone) { st.upsellDone = true; st.modal = { type: "upsell" }; }
          });
          checkAdd(line);
          break;
        }
        case "upsell":
          if (v === "yes") {
            go(() => { addLine({ id: D.upsellItem, temp: null, size: null, shot: 0, qty: 1 }); st.modal = null; });
            api.wrong("이번 미션에는 " + j(ITEMS[D.upsellItem].name, "이", "가") + " 없어요. 이런 권유 창이 나오면 ‘추가 안 함’을 누르면 돼요.");
          } else { st.modal = null; render(); }
          break;
        case "closeModal": st.modal = null; render(); break;
        case "restoreModal": st.modal = md.back || null; render(); break;
        case "toCart":
          if (!st.cart.length) { kToast("메뉴를 먼저 골라 주세요"); render(); break; }
          go(() => { st.screen = "cart"; });
          break;
        case "cq": {
          const [i, d] = v.split(":").map(Number);
          go(() => { st.cart[i].qty = Math.max(1, st.cart[i].qty + d); });
          if (d > 0) { const a2 = analyze(st.cart, m); if (a2.extras.length) api.wrong("미션보다 많이 담겼어요. ‘되돌리기’를 누르면 다시 줄어들어요."); }
          break;
        }
        case "del": go(() => { st.cart.splice(Number(v), 1); }); break;
        case "more": go(() => { st.screen = "menu"; }); break;
        case "pay": {
          if (!st.cart.length) { kToast("메뉴를 먼저 골라 주세요"); render(); break; }
          const ok = analyze(st.cart, m).ok;
          if (practice && !ok) {
            api.wrong("아직 장바구니가 미션과 달라요. " + (problemsFor(st, m).filter(p => !/포장|매장/.test(p))[0] || "") + " 위의 안내를 따라 고쳐 볼까요?");
            break;
          }
          go(() => { st.modal = { type: "points" }; });
          break;
        }
        case "points":
          if (v === "yes") { api.info("연습에서는 전화번호를 넣지 않아요", "실제 키오스크에서는 여기서 전화번호를 눌러 포인트를 쌓아요. 연습에서는 개인정보를 넣지 않으니 ‘적립 안 함’을 눌러 주세요."); }
          else go(() => { st.modal = null; st.screen = "pay"; });
          break;
        case "backCart": go(() => { st.screen = "cart"; }); break;
        case "method":
          if (v === "card") go(() => { st.screen = "card"; st.card = "ready"; });
          else api.info("이 연습에서는 ‘카드 결제’만 해 볼 수 있어요", v === "easy" ? "간편결제는 휴대폰에 나온 바코드나 QR을 기계 아래 읽는 곳에 비추는 방식이에요. 지금은 ‘카드 결제’를 눌러 주세요." : "쿠폰·기프티콘은 휴대폰에 받은 바코드를 기계에 비추는 방식이에요. 지금은 ‘카드 결제’를 눌러 주세요.");
          break;
        case "cancelPay": go(() => { st.screen = "pay"; }); break;
        case "card":
          if (st.card === "ready") {
            go(() => { st.card = "processing"; });
            const my = ++token;
            setTimeout(() => { if (my === token && st && st.screen === "card" && st.card === "processing") { st.card = "remove"; render(); } }, fast ? 1200 : 2600);
          } else if (st.card === "processing") {
            api.info("아직 카드를 빼면 안 돼요", "‘결제 중’이라고 나오면 카드를 그대로 두고 잠시 기다려 주세요. 다 되면 ‘카드를 빼 주세요’라고 나와요.");
          } else if (st.card === "remove") {
            go(() => { st.card = "done"; st.screen = "number"; st.orderNo = 100 + Math.floor(Math.random() * 90); st.modal = { type: "receipt" }; });
          }
          break;
        case "receipt": st.receipt = v; st.modal = null; render(); break;
        case "finish": {
          const probs = problemsFor(st, m);
          api.finish({ success: probs.length === 0, problems: probs });
          break;
        }
        case "home":
          if (st.screen === "start") break;
          if (st.screen === "dine" && !st.cart.length) { go(() => { const keep = st.time; st = fresh(); st.time = keep; }); break; }
          st.modal = { type: "confirmHome" }; render();
          break;
        case "homeNo": st.modal = null; render(); break;
        case "homeYes": go(() => { st = fresh(); }); break;
        case "keepGoing": st.time = LIMIT; st.modal = st.prevModal || null; st.prevModal = null; render(); break;
      }
    }

    function kToastKeep(text) { st.modal = { type: "toast", text, back: st.modal }; render(); }

    function addLine(line) {
      const s = sig(line);
      const ex = st.cart.find(l => sig(l) === s);
      if (ex) ex.qty += line.qty; else st.cart.push(clone(line));
    }

    /* 담은 뒤 미션과 어긋나면 (연습 모드) 부드럽게 알려 주기 */
    function checkAdd(line) {
      const a = analyze(st.cart, m);
      const bad = a.extras.find(e => (e.line && e.line.id === line.id) || (e.mi && e.mi.id === line.id));
      if (!bad) return;
      let why;
      if (bad.kind === "over") why = "미션보다 많이 담겼어요. (미션: " + ITEMS[line.id].name + " " + bad.mi.qty + unit(ITEMS[line.id]) + ")";
      else why = diffReason(bad.line, m) || "미션과 다른 메뉴가 담겼어요.";
      api.wrong(why + " ‘되돌리기’를 누르면 담기 전으로 돌아가요.");
    }

    /* ---------- 연습 모드 안내 ---------- */
    function hint() {
      const md = st.modal;
      if (md) {
        switch (md.type) {
          case "option": {
            const it = ITEMS[md.id];
            const a = analyze(st.cart, m);
            const target = (a.missing.find(x => x.mi.id === md.id) || {}).mi;
            if (!target) return { text: q(it.name, "은", "는") + " 이번 미션에 없어요. 아래 ‘취소’를 눌러 닫아요.", key: "opt-cancel" };
            const need = target.qty - ((a.missing.find(x => x.mi === target) || {}).have || 0);
            if (md.temp !== target.temp) return target.temp === "hot" ? { text: "따뜻한 음료예요. 빨간 ‘HOT 뜨겁게’를 눌러요.", key: "temp-hot" } : { text: "차가운 음료예요. 파란 ‘ICE 차갑게’를 눌러요.", key: "temp-ice" };
            if (it.size && md.size !== target.size) return target.size === "large" ? { text: "크기에서 ‘큰 사이즈’를 눌러요.", key: "size-large" } : { text: "크기는 ‘보통’을 눌러요.", key: "size-regular" };
            if (it.shot && md.shot < target.shot) return { text: "‘샷 추가’ 옆의 작은 ＋ 버튼을 " + (target.shot - md.shot) + "번 눌러요.", key: "shot-plus" };
            if (it.shot && md.shot > target.shot) return { text: "샷이 많아요. 작은 － 버튼을 눌러 " + target.shot + "번으로 맞춰요.", key: "shot-minus" };
            if (md.qty < need) return { text: "수량 옆 ＋ 버튼을 눌러 " + j(need + unit(it), "으로", "로") + " 만들어요.", key: "qty-plus" };
            if (md.qty > need) return { text: "수량이 많아요. － 버튼을 눌러 " + j(need + unit(it), "으로", "로") + " 맞춰요.", key: "qty-minus" };
            return { text: "다 골랐어요! 아래 주황색 ‘담기’를 눌러요.", key: "opt-add" };
          }
          case "upsell": return { text: "다른 상품을 사라고 권하는 창이에요. 필요 없으면 아래 작은 글씨 ‘추가 안 함’을 눌러요.", key: "upsell-no" };
          case "points": return { text: "포인트 적립을 묻는 창이에요. 연습에서는 ‘적립 안 함’을 눌러요.", key: "points-no" };
          case "receipt": return { text: "영수증이 필요 없으면 ‘출력 안 함’을 눌러요.", key: "receipt-no" };
          case "confirmHome": return { text: "처음으로 가면 담은 메뉴가 지워져요. 계속 주문하려면 ‘아니요’를 눌러요.", key: "home-no" };
          case "timeout": return { text: "오래 가만히 있으면 이런 경고가 나와요. ‘계속 주문하기’를 눌러요.", key: "timeout-continue" };
          case "toast": return { text: "‘확인’을 눌러 창을 닫아요.", key: "toast-ok" };
        }
      }
      switch (st.screen) {
        case "start": return { text: "화면을 눌러 주문을 시작해 보세요.", key: "start" };
        case "dine": return m.dine === "takeout" ? { text: "가지고 가실 거예요. ‘포장하기’를 눌러 보세요.", key: "dine-takeout" } : { text: "여기서 드실 거예요. ‘매장에서 먹기’를 눌러 보세요.", key: "dine-here" };
        case "menu": {
          const a = analyze(st.cart, m);
          if (a.extras.length) return { text: "미션과 다른 메뉴가 담겨 있어요. 아래 ‘주문하기’를 눌러 확인 화면에서 빼 보세요.", key: "order" };
          const r = a.missing[0];
          if (r) {
            const it = ITEMS[r.mi.id];
            if (it.tab !== st.tab) return { text: "위쪽 ‘" + TAB[it.tab].label + "’ 글자를 눌러 " + TAB[it.tab].label + " 메뉴로 가 보세요.", key: "tab-" + it.tab };
            if (r.have > 0) return { text: q(it.name, "을", "를") + " 한 번 더 눌러요. (지금 " + r.have + unit(it) + ", 미션 " + r.mi.qty + unit(it) + ")", key: "item-" + it.id };
            return { text: (isDrink(it) ? "마시고 싶은 음료를 눌러 보세요. " : "") + q(it.name, "을", "를") + " 눌러요.", key: "item-" + it.id };
          }
          return { text: "미션 메뉴를 다 담았어요! 아래 ‘주문하기’를 눌러요.", key: "order" };
        }
        case "cart": {
          const a = analyze(st.cart, m);
          const wrongLine = a.extras.find(e => e.kind === "wrong");
          if (wrongLine) { const i = st.cart.indexOf(wrongLine.line); return { text: q(ITEMS[wrongLine.line.id].name, "은", "는") + " 미션과 달라요. 그 줄의 ‘삭제’를 눌러 빼요.", key: "del-" + i }; }
          const over = a.extras.find(e => e.kind === "over");
          if (over) { const i = st.cart.findIndex(l => sig(l) === sig(over.mi)); return { text: q(ITEMS[over.mi.id].name, "이", "가") + " 많아요. 작은 － 버튼을 눌러 줄여요.", key: "cq-minus-" + i }; }
          if (a.missing.length) return { text: "빠진 메뉴가 있어요. ‘메뉴 더 고르기’를 눌러요.", key: "more" };
          return { text: "주문 내용이 맞는지 보고 ‘결제하기’를 눌러요.", key: "pay" };
        }
        case "pay": return { text: "카드로 결제할 거예요. ‘카드 결제’를 눌러요.", key: "pay-card" };
        case "card":
          if (st.card === "ready") return { text: "아래 카드를 눌러 투입구에 꽂아 보세요. 금색 칩이 위로 가게 꽂아요.", key: "card" };
          if (st.card === "processing") return { text: "결제 중이에요. 카드를 빼지 말고 잠시 기다려요.", key: null };
          return { text: "결제가 끝났어요. 카드를 눌러 빼 주세요.", key: "card" };
        case "number": return { text: "주문 번호 " + st.orderNo + "번을 기억하세요. ‘확인’을 눌러요.", key: "done", speak: "주문이 끝났어요. 주문 번호는 " + st.orderNo + "번이에요. 확인을 눌러요." };
      }
      return { text: "", key: null };
    }

    /* ---------- 시간 제한 (실제 키오스크처럼) ---------- */
    function timerOn() { return st && !["start", "number"].includes(st.screen) && !(st.screen === "card" && st.card !== "ready"); }
    function onTick() {
      if (!st || !timerOn() || document.getElementById("cSheet")) return;
      if (st.time > 0) st.time--;
      el.querySelectorAll(".k-time").forEach(t => { t.textContent = st.time; });
      if (st.time === WARN && (!st.modal || st.modal.type !== "timeout")) { st.prevModal = st.modal; st.modal = { type: "timeout" }; render(); }
      if (st.time === 0 && st.modal && st.modal.type === "timeout" && !st.timedOut) {
        st.timedOut = true;
        if (practice) {
          api.info("진짜 키오스크라면 지금 처음 화면으로 돌아가요", "오래 가만히 있으면 주문이 지워져요. 지금은 연습이라 기다려 드릴게요. ‘계속 주문하기’를 눌러 이어서 해요.", () => { st.timedOut = false; });
        } else {
          snap(); st = fresh(); render();
          api.info("시간이 지나 처음 화면으로 돌아갔어요", "실제 키오스크도 오래 가만히 있으면 이렇게 돼요. 괜찮아요, 다시 해 볼까요?");
        }
      }
    }
    function onActivity(e) {
      if (!st) return;
      if (st.modal && st.modal.type === "timeout") return; // 경고창은 '계속 주문하기'로만 닫힘
      st.time = LIMIT;
      el.querySelectorAll(".k-time").forEach(t => { t.textContent = st.time; });
    }

    return {
      mount(container) {
        container.innerHTML = '<div class="kiosk" id="kiosk"><div class="k-screen" data-screen="start"></div><div class="k-bezel-bottom"><span class="k-speaker"></span><span class="k-bezel-slot"></span></div></div>';
        el = container.querySelector("#kiosk");
        el.addEventListener("click", onTap);
        el.addEventListener("pointerdown", onActivity, true);
        st = fresh(); hist = [];
        render();
        tick = setInterval(onTick, 1000);
      },
      hint,
      undo() {
        if (!hist.length) { render(); return; }
        token++;
        st = hist.pop(); st.time = LIMIT; render();
      },
      reset() { st = fresh(); hist = []; render(); },
      destroy() { clearInterval(tick); token++; el = null; st = null; },
      _debug: { get state() { return st; }, handle },
    };
  }

  window.DPCoach.run({
    id: "cafe",
    title: "카페 키오스크 · 햇살카페",
    homeHref: "../../",
    missions: D.missions,
    createSim,
  });
})();
