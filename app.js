const form = document.querySelector(".search-form");
const tabs = [...document.querySelectorAll(".deal-tabs button")];
const cards = [...document.querySelectorAll(".listing-card")];
const empty = document.createElement("div");
empty.className = "empty-state";
empty.hidden = true;
empty.innerHTML =
  "<h3>검색 결과가 없습니다</h3><p>다른 지역이나 조건으로 검색해 보세요.</p><button>조건 초기화</button>";
document.querySelector(".listing-grid").after(empty);

const normalize = (text) => text.replace(/\s/g, "").toLowerCase();
function filter() {
  const deal = tabs.find((tab) => tab.classList.contains("active")).textContent;
  const query = normalize(form.querySelector("input").value);
  const type = form.querySelector("select").value;
  let count = 0;
  for (const card of cards) {
    const location = card.querySelector(".card-location").textContent;
    const title = card.querySelector("h3").textContent;
    card.hidden = !(
      (deal === "전체" ||
        card.querySelector(".deal-badge").textContent === deal) &&
      (type === "전체 유형" ||
        card.querySelector(".card-meta").textContent.includes(type)) &&
      normalize(
        location +
          title +
          card.querySelector(".card-meta").textContent +
          card.querySelector(".card-footer").textContent,
      ).includes(query)
    );
    if (!card.hidden) count++;
  }
  empty.hidden = count > 0;
  document.querySelector(".result-count strong").textContent = count;
}
tabs.forEach(
  (tab) =>
    (tab.onclick = () => {
      tabs.forEach((item) => item.classList.toggle("active", item === tab));
      filter();
    }),
);
form.onsubmit = (event) => {
  event.preventDefault();
  filter();
  document.querySelector(".listing-section").scrollIntoView();
};
form.querySelector("select").onchange = filter;
empty.querySelector("button").onclick = () => {
  form.reset();
  tabs[0].click();
  form.querySelector("input").focus();
};
for (const card of cards) {
  const button = card.querySelector(".save-button");
  const key = "favorites:" + card.querySelector("a").pathname;
  function paint(saved) {
    button.classList.toggle("saved", saved);
    button.setAttribute("aria-pressed", saved);
    button.setAttribute(
      "aria-label",
      card.querySelector("h3").textContent +
        " 관심 매물 " +
        (saved ? "해제" : "등록"),
    );
    button
      .querySelector("svg")
      .setAttribute("fill", saved ? "currentColor" : "none");
  }
  try {
    paint(localStorage.getItem(key) === "1");
  } catch {}
  button.onclick = () => {
    const saved = !button.classList.contains("saved");
    paint(saved);
    try {
      if (saved) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch {}
  };
}
