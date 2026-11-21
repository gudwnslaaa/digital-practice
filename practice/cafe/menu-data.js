/* 햇살카페 (가상 매장) — 메뉴와 미션
   가격·메뉴는 연습용으로 지어낸 것입니다. 실제 매장과 관계없어요.
   temps: 고를 수 있는 온도 (hot = 뜨겁게, ice = 차갑게)
   shot: 샷 추가 가능 여부, size: 크기 선택 가능 여부 */
window.CAFE_DATA = {
  shopName: "햇살카페",
  tabs: [
    { id: "coffee", label: "커피" },
    { id: "drink", label: "음료" },
    { id: "dessert", label: "디저트" },
  ],
  items: [
    { id: "americano", tab: "coffee", name: "아메리카노", price: 3000, temps: ["hot", "ice"], size: true, shot: true, art: "coffee", color: "#4b2e1e", best: true },
    { id: "latte", tab: "coffee", name: "카페라떼", price: 3800, temps: ["hot", "ice"], size: true, shot: true, art: "latte", color: "#b07a4f" },
    { id: "vanilla", tab: "coffee", name: "바닐라라떼", price: 4300, temps: ["hot", "ice"], size: true, shot: true, art: "latte", color: "#d9b77e" },
    { id: "cappuccino", tab: "coffee", name: "카푸치노", price: 3800, temps: ["hot"], size: true, shot: true, art: "latte", color: "#a0714b" },
    { id: "caramel", tab: "coffee", name: "카라멜마키아토", price: 4500, temps: ["hot", "ice"], size: true, shot: true, art: "latte", color: "#c98a3b" },
    { id: "decaf", tab: "coffee", name: "디카페인 아메리카노", price: 3500, temps: ["hot", "ice"], size: true, shot: false, art: "coffee", color: "#5e3b28" },

    { id: "yuja", tab: "drink", name: "유자차", price: 4000, temps: ["hot", "ice"], size: true, shot: false, art: "tea", color: "#f2b705" },
    { id: "grapefruit", tab: "drink", name: "자몽에이드", price: 4500, temps: ["ice"], size: true, shot: false, art: "ade", color: "#f26b5b" },
    { id: "lemon", tab: "drink", name: "레몬에이드", price: 4500, temps: ["ice"], size: true, shot: false, art: "ade", color: "#f5d90a" },
    { id: "greentea", tab: "drink", name: "녹차라떼", price: 4300, temps: ["hot", "ice"], size: true, shot: false, art: "latte", color: "#7fae4e" },
    { id: "strawberry", tab: "drink", name: "딸기우유", price: 4500, temps: ["ice"], size: true, shot: false, art: "ade", color: "#f4a3b5" },
    { id: "choco", tab: "drink", name: "핫초코", price: 4000, temps: ["hot"], size: true, shot: false, art: "latte", color: "#6b3e26" },

    { id: "cheesecake", tab: "dessert", name: "치즈케이크", price: 5000, art: "cake", color: "#f7e3a1" },
    { id: "chococake", tab: "dessert", name: "초코케이크", price: 5500, art: "cake", color: "#5a3420" },
    { id: "croissant", tab: "dessert", name: "크루아상", price: 3500, art: "croissant", color: "#d9973f" },
    { id: "cookie", tab: "dessert", name: "초코쿠키", price: 2500, art: "cookie", color: "#c98b4b" },
    { id: "macaron", tab: "dessert", name: "마카롱", price: 2500, art: "macaron", color: "#f4a3c4" },
    { id: "honeybread", tab: "dessert", name: "허니브레드", price: 6000, art: "bread", color: "#e9b04f" },
  ],
  extra: { large: 500, shot: 500 },
  /* 추가 상품 권유 창에 나오는 상품 (미션에는 없음 → '추가 안 함'을 연습) */
  upsellItem: "macaron",

  missions: [
    {
      id: "m1", level: 1,
      title: "따뜻한 아메리카노와 치즈케이크 포장",
      short: "기본 주문 순서를 익혀요",
      text: "따뜻한 아메리카노 1잔과 치즈케이크 1개를 포장 주문해 보세요.",
      checklist: ["포장하기", "아메리카노 · 뜨겁게 · 1잔", "치즈케이크 · 1개", "카드로 결제"],
      dine: "takeout",
      items: [
        { id: "americano", temp: "hot", size: "regular", shot: 0, qty: 1 },
        { id: "cheesecake", qty: 1 },
      ],
      praise: "포장 주문을 처음부터 끝까지 혼자 해내셨어요.",
    },
    {
      id: "m2", level: 2,
      title: "차가운 카페라떼 큰 사이즈, 매장에서",
      short: "크기 고르기를 연습해요",
      text: "차가운 카페라떼를 큰 사이즈로 1잔, 매장에서 먹고 가게 주문해 보세요.",
      checklist: ["매장에서 먹기", "카페라떼 · 차갑게 · 큰 사이즈 · 1잔", "카드로 결제"],
      dine: "here",
      items: [{ id: "latte", temp: "ice", size: "large", shot: 0, qty: 1 }],
      praise: "온도와 크기까지 정확하게 고르셨어요.",
    },
    {
      id: "m3", level: 3,
      title: "아이스 아메리카노 2잔, 샷 추가",
      short: "작은 버튼과 수량을 연습해요",
      text: "차가운 아메리카노 2잔을 샷 1번 추가해서 포장 주문해 보세요.",
      checklist: ["포장하기", "아메리카노 · 차갑게 · 샷 추가 1번 · 2잔", "카드로 결제"],
      dine: "takeout",
      items: [{ id: "americano", temp: "ice", size: "regular", shot: 1, qty: 2 }],
      praise: "작은 버튼과 수량까지, 어려운 부분을 해내셨어요.",
    },
    {
      id: "m4", level: 3,
      title: "여러 메뉴 한 번에 주문",
      short: "탭을 옮겨 다니며 담아요",
      text: "따뜻한 유자차 1잔, 자몽에이드 1잔, 초코쿠키 2개를 매장에서 먹고 가게 주문해 보세요.",
      checklist: ["매장에서 먹기", "유자차 · 뜨겁게 · 1잔", "자몽에이드 · 1잔", "초코쿠키 · 2개", "카드로 결제"],
      dine: "here",
      items: [
        { id: "yuja", temp: "hot", size: "regular", shot: 0, qty: 1 },
        { id: "grapefruit", temp: "ice", size: "regular", shot: 0, qty: 1 },
        { id: "cookie", qty: 2 },
      ],
      praise: "여러 메뉴를 한 번에 주문하셨어요. 이제 키오스크 박사님이세요!",
    },
  ],
};
