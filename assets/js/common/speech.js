/* 음성 안내 (브라우저 TTS, 한국어)
   - 안드로이드 카카오톡 인앱 브라우저(WebView)는 speechSynthesis 를 지원하지 않습니다.
     → 이 경우 '크롬으로 열기'(kakaotalk://web/openExternal) 를 안내합니다.
   - 아이폰 카카오톡(WKWebView)은 대부분 소리가 납니다. 첫 소리는 화면을 누른 뒤에만 납니다. */
(function () {
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  const ua = navigator.userAgent || "";
  const env = {
    isKakao: /KAKAOTALK/i.test(ua),
    isAndroid: /Android/i.test(ua),
    isIOS: /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
  };

  const supported = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  let voice = null;
  function pickVoice() {
    if (!supported) return;
    const list = window.speechSynthesis.getVoices() || [];
    voice = list.find(v => /^ko(-|_)?KR/i.test(v.lang) && /google|yuna|heami|sora|premium|enhanced/i.test(v.name))
      || list.find(v => /^ko/i.test(v.lang)) || null;
  }
  if (supported) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  let enabled = store.get("dp-sound", "on") === "on";
  let lastText = "";

  function speak(text, opts) {
    lastText = text || lastText;
    if (!enabled || !supported || !text) return false;
    try {
      const s = window.speechSynthesis;
      s.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/[“”"'‘’]/g, ""));
      u.lang = "ko-KR";
      if (voice) u.voice = voice;
      u.rate = (opts && opts.rate) || 0.92;
      u.pitch = 1;
      if (opts && opts.onstart) u.onstart = opts.onstart;
      // 크롬 일부 버전에서 cancel 직후 speak 가 무시되는 문제 회피
      setTimeout(() => s.speak(u), 60);
      return true;
    } catch (e) { return false; }
  }

  /* 실제로 소리가 나는지 시험: 1.8초 안에 시작 신호가 오면 성공 */
  function test(text, cb) {
    if (!supported) { cb(false, "unsupported"); return; }
    let started = false;
    const wasEnabled = enabled; enabled = true;
    speak(text, { onstart: () => { started = true; } });
    enabled = wasEnabled;
    setTimeout(() => {
      const speaking = started || (window.speechSynthesis && window.speechSynthesis.speaking);
      cb(!!speaking, speaking ? "ok" : "silent");
    }, 1800);
  }

  function stop() { if (supported) try { window.speechSynthesis.cancel(); } catch (e) {} }
  function setEnabled(on) { enabled = !!on; store.set("dp-sound", on ? "on" : "off"); if (!on) stop(); }

  /* 카카오톡 → 외부 브라우저로 여는 주소 */
  function externalUrl(url) {
    return "kakaotalk://web/openExternal?url=" + encodeURIComponent(url || location.href);
  }

  /* 소리가 안 날 때 보여줄 안내 문구 */
  function fallbackAdvice() {
    if (env.isKakao && env.isAndroid) {
      return { text: "카카오톡 안에서는 소리 안내가 나오지 않아요. 아래 버튼을 눌러 크롬(인터넷)으로 열면 소리가 나와요.", external: true };
    }
    if (env.isKakao && env.isIOS) {
      return { text: "소리가 안 나오면 휴대폰 옆 무음 스위치와 볼륨을 확인해 주세요. 그래도 안 되면 오른쪽 아래 ‘공유’ 버튼 → ‘Safari로 열기’를 눌러 주세요.", external: false };
    }
    if (!supported) {
      return { text: "이 인터넷 앱은 소리 안내를 지원하지 않아요. 크롬이나 삼성 인터넷, 사파리로 열어 주세요. 글씨 안내는 그대로 볼 수 있어요.", external: false };
    }
    return { text: "소리가 안 나오면 볼륨을 키워 주세요. 글씨 안내는 그대로 볼 수 있어요.", external: false };
  }

  window.DPSpeech = {
    env, supported, speak, test, stop, setEnabled, externalUrl, fallbackAdvice,
    get enabled() { return enabled; },
    get lastText() { return lastText; },
    store,
  };
})();
