/* 햇살카페 메뉴 그림 (직접 그린 단순한 그림, 실제 상품 사진 아님) */
window.CAFE_ART = function (kind, color, temp) {
  const c = color || "#8b5a2b";
  const steam = '<path d="M38 18c-4 5 4 7 0 12M50 14c-4 5 4 7 0 12M62 18c-4 5 4 7 0 12" stroke="#bbb" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const ice = '<rect x="38" y="44" width="10" height="10" rx="2" fill="#fff" opacity=".75"/><rect x="52" y="52" width="10" height="10" rx="2" fill="#fff" opacity=".75"/>';
  let body = "";
  switch (kind) {
    case "coffee":
    case "latte": {
      if (temp === "ice") {
        body = '<path d="M30 30h40l-5 56H35z" fill="#e6f0f7" stroke="#9fb6c8" stroke-width="2"/><path d="M33 42h34l-4 42H37z" fill="' + c + '"/>' + ice + '<rect x="56" y="12" width="5" height="34" rx="2" fill="#2f2f2f" transform="rotate(12 58 30)"/>';
      } else {
        body = steam + '<ellipse cx="50" cy="84" rx="34" ry="6" fill="#e5e1da"/><path d="M26 40h48v22a22 22 0 0 1-22 22h-4a22 22 0 0 1-22-22z" fill="#fff" stroke="#cfc8bc" stroke-width="2"/>' +
          '<path d="M74 46h6a8 8 0 0 1 0 16h-7" fill="none" stroke="#cfc8bc" stroke-width="4"/><ellipse cx="50" cy="41" rx="23" ry="5" fill="' + c + '"/>' +
          (kind === "latte" ? '<path d="M50 44c-3-4-8-1-5 2l5 4 5-4c3-3-2-6-5-2z" fill="#fff" opacity=".85"/>' : "");
      }
      break;
    }
    case "tea":
      body = (temp === "ice" ? "" : steam) + '<path d="M28 36h44v30a18 18 0 0 1-18 18h-8a18 18 0 0 1-18-18z" fill="#fff7e0" stroke="#e0c98a" stroke-width="2"/><path d="M31 46h38v20a15 15 0 0 1-15 15h-8a15 15 0 0 1-15-15z" fill="' + c + '" opacity=".85"/><circle cx="44" cy="60" r="4" fill="#fff" opacity=".6"/>';
      break;
    case "ade":
      body = '<path d="M32 26h36l-4 62H36z" fill="#eef6fb" stroke="#9fb6c8" stroke-width="2"/><path d="M34 40h32l-3 46H37z" fill="' + c + '"/>' + ice +
        '<rect x="54" y="8" width="5" height="40" rx="2" fill="#e11d48" transform="rotate(10 56 28)"/><circle cx="66" cy="30" r="9" fill="' + c + '" stroke="#fff" stroke-width="2"/>';
      break;
    case "cake":
      body = '<path d="M18 70 L82 52 L82 78 L18 86z" fill="' + c + '"/><path d="M18 70 L82 52 L76 46 L22 62z" fill="#fff6dd"/><path d="M18 70 L18 86" stroke="#00000022" stroke-width="2"/>' +
        (c === "#5a3420" ? '<path d="M22 62 L76 46 L82 52 L18 70z" fill="#3b2213"/>' : '<circle cx="66" cy="48" r="6" fill="#e11d48"/>');
      break;
    case "cookie":
      body = '<circle cx="50" cy="56" r="30" fill="' + c + '"/><circle cx="40" cy="46" r="4" fill="#3b2213"/><circle cx="58" cy="50" r="4" fill="#3b2213"/><circle cx="46" cy="66" r="4" fill="#3b2213"/><circle cx="62" cy="66" r="3" fill="#3b2213"/>';
      break;
    case "macaron":
      body = '<ellipse cx="50" cy="44" rx="30" ry="12" fill="' + c + '"/><rect x="22" y="50" width="56" height="8" rx="4" fill="#fff"/><ellipse cx="50" cy="64" rx="30" ry="12" fill="' + c + '"/>';
      break;
    case "croissant":
      body = '<path d="M14 66 C20 36 80 36 86 66 C78 60 72 62 68 66 C62 52 38 52 32 66 C28 62 22 60 14 66z" fill="' + c + '"/><path d="M32 66 C38 52 62 52 68 66" stroke="#a8671d" stroke-width="3" fill="none"/>';
      break;
    case "bread":
      body = '<rect x="20" y="38" width="60" height="44" rx="6" fill="' + c + '"/><rect x="20" y="38" width="60" height="12" rx="6" fill="#f6d27a"/><path d="M36 50v10a4 4 0 0 0 8 0V50M58 50v6a4 4 0 0 0 8 0v-6" fill="#f6b73c"/>';
      break;
    case "tray":
      body = '<ellipse cx="50" cy="72" rx="38" ry="8" fill="#9ca3af"/><path d="M34 42h20v22a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill="#fff" stroke="#9ca3af" stroke-width="2"/><path d="M58 60 L80 54 L80 66 L58 70z" fill="#f7e3a1"/><path d="M40 30c-3 4 3 5 0 9M48 28c-3 4 3 5 0 9" stroke="#bbb" stroke-width="3" fill="none"/>';
      break;
    case "bag":
      body = '<path d="M24 36h52l-4 52H28z" fill="#d6a46a"/><path d="M38 36v-6a12 12 0 0 1 24 0v6" stroke="#8b5a2b" stroke-width="5" fill="none"/><circle cx="50" cy="60" r="10" fill="#f59e0b"/>';
      break;
    case "sun":
      body = '<circle cx="50" cy="50" r="20" fill="#f59e0b"/><g stroke="#f97316" stroke-width="6" stroke-linecap="round"><path d="M50 10v12M50 78v12M10 50h12M78 50h12M22 22l8 8M70 70l8 8M22 78l8-8M70 30l8-8"/></g>';
      break;
  }
  return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + body + "</svg>";
};
