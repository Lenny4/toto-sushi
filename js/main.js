import { MENU } from "./menu.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const fmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const norm = (s = "") => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const img = (id, w, h) => `https://static.wixstatic.com/media/${id}/v1/fill/w_${w},h_${h},al_c,q_80,enc_auto/plat.jpg`;

function highlight(text, q) {
  if (!q) return esc(text);
  const i = norm(text).indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}

// Index plat par identifiant, pour la fenêtre de détail
const DISHES = [];
MENU.forEach((g) => g.sections.forEach((s) => s.items.forEach((it) => { it.id = DISHES.length; DISHES.push(it); })));

/* ---------- Signatures ---------- */
const SIG_NAMES = ["Grand dragon roll épicé", "California royal arc-en-ciel", "Box Sakura", "Sushi grillé caramélisé", "Donburi poisson", "Menu A8", "Poke bowl", "Maki grillé"];
const sigs = SIG_NAMES.map((n) => DISHES.find((d) => d.n === n)).filter(Boolean);
$("[data-signatures]").innerHTML = sigs
  .map(
    (d) => `
    <button class="sig" data-id="${d.id}">
      <img loading="lazy" src="${img(d.i, 640, 800)}" srcset="${img(d.i, 420, 525)} 420w, ${img(d.i, 840, 1050)} 840w" sizes="(max-width: 760px) 80vw, 420px" alt="${esc(d.n)}" />
      <div class="sig__info"><h3>${esc(d.n)}</h3><span class="price">${fmt.format(d.p)}</span></div>
    </button>`
  )
  .join("");
$$("[data-strip]").forEach((b) =>
  b.addEventListener("click", () => {
    const t = $("[data-signatures]");
    t.scrollBy({ left: +b.dataset.strip * (t.firstElementChild.offsetWidth + 19), behavior: "smooth" });
  })
);

/* ---------- Carte ---------- */
const state = { cat: MENU[0].id, q: "" };
const tabsEl = $("[data-tabs]");
const listEl = $("[data-menu]");
const emptyEl = $("[data-empty]");

tabsEl.innerHTML = MENU.map(
  (g) => `<button class="tab" role="tab" data-cat="${g.id}" aria-selected="${g.id === state.cat}"><span>${g.jp}</span>${g.title}</button>`
).join("");

const card = (d, q) => `
  <button class="card" data-id="${d.id}">
    ${
      d.i
        ? `<div class="card__img"><img loading="lazy" src="${img(d.i, 480, 360)}" srcset="${img(d.i, 320, 240)} 320w, ${img(d.i, 640, 480)} 640w" sizes="(max-width: 760px) 50vw, 300px" alt="${esc(d.n)}" onload="this.classList.add('is-loaded')" />`
        : `<div class="card__img card__img--empty">寿`
    }
      ${d.c ? `<span class="card__code">${esc(d.c)}</span>` : ""}
      ${d.s ? `<span class="card__star">★</span>` : ""}
    </div>
    <div class="card__body">
      <span class="card__name">${highlight(d.n, q)}</span>
      <span class="price">${fmt.format(d.p)}</span>
    </div>
  </button>`;

function render() {
  const q = norm(state.q.trim());
  let count = 0;
  const groups = q ? MENU : MENU.filter((g) => g.id === state.cat);
  listEl.innerHTML = groups
    .flatMap((g) =>
      g.sections.map((s) => {
        const items = s.items.filter((d) => !q || norm(`${d.c} ${d.n} ${d.d || ""}`).includes(q));
        if (!items.length) return "";
        count += items.length;
        const title = s.title || g.title;
        return `
          <div class="group">
            <div class="group__head"><h3>${title}</h3>${s.note ? `<span class="group__note">${s.note}</span>` : ""}</div>
            <div class="grid">${items.map((d) => card(d, q)).join("")}</div>
          </div>`;
      })
    )
    .join("");
  emptyEl.hidden = count > 0;
}

tabsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  state.cat = btn.dataset.cat;
  state.q = "";
  $("[data-search]").value = "";
  $$(".tab", tabsEl).forEach((t) => t.setAttribute("aria-selected", t === btn));
  btn.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  render();
  const top = $("#carte").getBoundingClientRect().top + scrollY;
  if (scrollY > top + 200) scrollTo({ top: top + 60, behavior: "smooth" });
});

$("[data-search]").addEventListener("input", (e) => {
  state.q = e.target.value;
  $$(".tab", tabsEl).forEach((t) => t.setAttribute("aria-selected", !state.q && t.dataset.cat === state.cat));
  render();
});

render();

/* ---------- Fenêtre de détail ---------- */
const dlg = $("[data-dish]");
function openDish(id) {
  const d = DISHES[id];
  const im = $("[data-dish-img]");
  im.hidden = !d.i;
  if (d.i) { im.src = img(d.i, 1120, 840); im.alt = d.n; }
  $("[data-dish-code]").textContent = d.c || "";
  $("[data-dish-name]").textContent = d.n;
  $("[data-dish-desc]").textContent = d.d || "";
  $("[data-dish-price]").textContent = fmt.format(d.p);
  dlg.showModal();
}
document.addEventListener("click", (e) => {
  const el = e.target.closest(".card, .sig");
  if (el) openDish(+el.dataset.id);
});
dlg.addEventListener("click", (e) => {
  if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
});

/* ---------- Ouvert / fermé (heure de Paris) ---------- */
function parisNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")), min: +get("hour") * 60 + +get("minute") };
}
const slots = (day) => (day === 0 ? [[1140, 1380]] : [[720, 900], [1140, 1380]]);
function updateStatus() {
  const { day, min } = parisNow();
  const open = slots(day).find(([a, b]) => min >= a && min < b);
  const next = slots(day).find(([a]) => min < a);
  $("[data-status]").className = `status ${open ? "is-open" : "is-closed"}`;
  $("[data-status-text]").textContent = open ? "Ouvert" : next ? `Ouvre à ${next[0] / 60}h` : "Fermé";
}
updateStatus();
setInterval(updateStatus, 60_000);

/* ---------- Navigation ---------- */
const nav = $(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 30);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const burger = $(".burger");
burger.addEventListener("click", () => burger.setAttribute("aria-expanded", nav.classList.toggle("is-open")));
$$(".nav__links a").forEach((a) => a.addEventListener("click", () => { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", false); }));

const links = $$(".nav__links a");
const spy = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) links.forEach((l) => l.classList.toggle("is-active", l.hash === `#${e.target.id}`)); }),
  { rootMargin: "-45% 0px -50% 0px" }
);
["carte", "maison", "infos"].forEach((id) => spy.observe(document.getElementById(id)));

/* ---------- Apparition au scroll ---------- */
const reveal = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); reveal.unobserve(e.target); } }),
  { threshold: 0.1 }
);
$$(".g, .tile, .infos__map").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
  reveal.observe(el);
});

$("[data-year]").textContent = new Date().getFullYear();
