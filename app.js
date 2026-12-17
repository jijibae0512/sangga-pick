const form = document.querySelector(".search-form");
const tabs = [...document.querySelectorAll(".deal-tabs button")];
const cards = [...document.querySelectorAll(".listing-card")];
const empty = document.createElement("div");
empty.className = "empty-state";
empty.hidden = true;
empty.innerHTML =
  "<h3>검색 결과가 없습니다</h3><p>다른 지역이나 조건으로 검색해 보세요.</p><button>조건 초기화</button>";
document.querySelector(".listing-grid").after(empty);

const normalize = (text) =>
  text.replace(/\s/g, "").replaceAll("고깃집", "고기집").toLowerCase();
const input = form.querySelector("input");
const select = form.querySelector("select");
function filter() {
  const deal = tabs.find((tab) => tab.classList.contains("active")).textContent;
  const query = normalize(form.querySelector("input").value);
  const type = form.querySelector("select").value;
  let count = 0;
  for (const card of cards) {
    card.hidden = !(
      (deal === "전체" ||
        card.querySelector(".deal-badge").textContent === deal) &&
      (type === "전체 유형" ||
        card.querySelector(".card-meta").textContent.includes(type)) &&
      normalize(card.querySelector(".card-body").textContent).includes(query)
    );
    if (!card.hidden) count++;
  }
  const url = new URL(window.location.href);
  for (const [key, value] of [
    ["q", input.value.trim()],
    ["deal", deal === "전체" ? "" : deal],
    ["type", select.selectedIndex > 0 ? type : ""],
  ]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(history.state, "", url);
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

function restoreSearch() {
  const params = new URLSearchParams(location.search);
  input.value = params.get("q") || "";
  select.value = params.get("type") || select.options[0].value;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
  (
    tabs.find((tab) => tab.textContent === params.get("deal")) || tabs[0]
  ).click();
}
restoreSearch();
window.addEventListener("pageshow", (event) => {
  if (event.persisted) restoreSearch();
});

const controls = document.querySelector(".slide-controls");
const toggle = controls.querySelector(".toggle");
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const carousel = new HeroSwiper(".hero-image .swiper", {
  loop: true,
  speed: reduceMotion ? 0 : 500,
  autoplay: {
    enabled: !reduceMotion,
    delay: 3000,
    disableOnInteraction: false,
    waitForTransition: false,
  },
  on: {
    realIndexChange(swiper) {
      controls.querySelector(".slide-count").textContent =
        String(swiper.realIndex + 1).padStart(2, "0") + " / 03";
    },
  },
});
controls.querySelector(".prev").onclick = () => carousel.slidePrev();
controls.querySelector(".next").onclick = () => carousel.slideNext();
function updateToggle() {
  const playing = carousel.autoplay.running;
  toggle.textContent = playing ? "Ⅱ" : "▶";
  toggle.setAttribute(
    "aria-label",
    playing ? "자동 재생 일시정지" : "자동 재생 시작",
  );
}
toggle.onclick = () => {
  if (carousel.autoplay.running) carousel.autoplay.stop();
  else carousel.autoplay.start();
  updateToggle();
};
updateToggle();
