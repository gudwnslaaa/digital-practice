/* 연습 목록 (새 연습을 추가할 때 여기에 한 줄 추가)
   - path: practice/<id>/ 폴더
   - 연습이 1개뿐이면 첫 화면에서 바로 그 연습으로 갑니다.
   - 2개 이상이면 첫 화면 → '무엇을 연습할까요?' 고르기 화면이 나옵니다. */
window.DP_PRACTICES = [
  { id: "cafe", title: "카페 키오스크", icon: "☕", desc: "햇살카페에서 음료와 디저트를 주문해요", path: "practice/cafe/", ready: true },
  // 앞으로 추가할 연습 (지금은 만들지 않음)
  // { id: "train",  title: "기차표 예매",   icon: "🚆", path: "practice/train/",  ready: false },
  // { id: "clinic", title: "병원 접수",     icon: "🏥", path: "practice/clinic/", ready: false },
  // { id: "send",   title: "메신저 송금",   icon: "💸", path: "practice/send/",   ready: false },
  // { id: "taxi",   title: "택시 호출",     icon: "🚕", path: "practice/taxi/",   ready: false },
];
