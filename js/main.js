import { MENU } from "./menu.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const fmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const norm = (s = "") => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* ---------- Liens à adapter ---------- */
// Commande en ligne : pour l'instant le module Wix du site actuel.
// Remplacer par la future page de commande du site quand elle existera.
const ORDER_URL = "https://www.totosushi.com/online-ordering";
// Ouvre l'application Google Maps sur mobile, le site sur ordinateur.
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Toto%20Sushi%2C%20151%20rue%20de%20Charenton%2C%2075012%20Paris";
document.querySelectorAll("[data-order]").forEach((a) => (a.href = ORDER_URL));
document.querySelectorAll("[data-maps]").forEach((a) => (a.href = MAPS_URL));

const SM = (k) => `img/menu/sm/${k}.webp`;
const LG = (k) => `img/menu/${k}.webp`;

/* ---------- Données ---------- */
const DISHES = [];
MENU.forEach((g) =>
  g.sections.forEach((s) =>
    s.items.forEach((it) => {
      it.id = DISHES.length;
      it.note = s.note || "";
      it.search = norm(`${it.c} ${it.n} ${it.d || ""} ${it.t || ""} ${s.title || ""} ${g.title}`);
      DISHES.push(it);
    })
  )
);

/* ---------- Rendu de la carte ---------- */
const card = (d) => `
  <button class="dish" data-id="${d.id}">
    <span class="dish__img">
      <img loading="lazy" decoding="async" src="${SM(d.i)}" alt="" width="640" height="427" />
      ${d.c ? `<span class="dish__code">${esc(d.c)}</span>` : ""}
    </span>
    <span class="dish__name">${esc(d.n)}</span>
    <span class="dish__price">${fmt.format(d.p)}</span>
  </button>`;

$("[data-menu]").innerHTML = MENU.map(
  (g) => `
  <section class="cat" id="${g.id}" data-cat>
    <h2><i class="emo" aria-hidden="true">${g.e}</i>${g.title}<span>${g.jp}</span></h2>
    ${g.sections
      .map(
        (s) => `
      <div class="sub" data-sub>
        ${s.title || s.note ? `<div class="sub__head">${s.title ? `<h3>${s.title}</h3>` : ""}${s.note ? `<span>${s.note}</span>` : ""}</div>` : ""}
        <div class="grid">${s.items.map(card).join("")}</div>
      </div>`
      )
      .join("")}
  </section>`
).join("");

/* ---------- Catégories (barre collante + suivi du défilement) ---------- */
const catsEl = $("[data-cats]");
catsEl.innerHTML = MENU.map((g) => `<a href="#${g.id}" data-target="${g.id}"><i class="emo" aria-hidden="true">${g.e}</i>${g.title}</a>`).join("");
const catLinks = $$("a", catsEl);
const stickyOffset = () => $(".cats").offsetHeight + $(".top").offsetHeight;

function setActive(id) {
  catLinks.forEach((a) => {
    const on = a.dataset.target === id;
    a.classList.toggle("is-active", on);
    if (on) {
      const box = catsEl.getBoundingClientRect();
      const r = a.getBoundingClientRect();
      if (r.left < box.left || r.right > box.right) catsEl.scrollTo({ left: a.offsetLeft - 56, behavior: "smooth" });
    }
  });
}

let lockSpy = false;
catLinks.forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.getElementById(a.dataset.target);
    lockSpy = true;
    setActive(a.dataset.target);
    scrollTo({ top: target.getBoundingClientRect().top + scrollY - stickyOffset() + 2, behavior: "smooth" });
    setTimeout(() => (lockSpy = false), 900);
  })
);

function spyUpdate() {
  if (lockSpy) return;
  const line = stickyOffset() + 40;
  let current = MENU[0].id;
  for (const s of $$("[data-cat]")) {
    if (s.hidden) continue;
    if (s.getBoundingClientRect().top <= line) current = s.id;
  }
  setActive(current);
}
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { spyUpdate(); ticking = false; });
}, { passive: true });
setActive(MENU[0].id);

/* ---------- Recherche ---------- */
const box = $("[data-search-box]");
const input = $("[data-search]");
const empty = $("[data-empty]");

function filter(q) {
  q = norm(q.trim());
  let total = 0;
  $$("[data-cat]").forEach((cat) => {
    let catCount = 0;
    $$("[data-sub]", cat).forEach((sub) => {
      let n = 0;
      $$(".dish", sub).forEach((el) => {
        const show = !q || DISHES[+el.dataset.id].search.includes(q);
        el.hidden = !show;
        n += show;
      });
      sub.hidden = n === 0;
      catCount += n;
    });
    cat.hidden = catCount === 0;
    total += catCount;
  });
  empty.hidden = total > 0;
}

$("[data-search-toggle]").addEventListener("click", () => {
  box.hidden = false;
  input.focus();
});
$("[data-search-close]").addEventListener("click", () => {
  input.value = "";
  filter("");
  box.hidden = true;
});
input.addEventListener("input", () => {
  filter(input.value);
  const top = $(".menu").getBoundingClientRect().top + scrollY - stickyOffset();
  scrollTo({ top: Math.max(0, top) });
});

/* ---------- Fiche plat ---------- */
const sheet = $("[data-sheet]");
const sheetImg = $("[data-sheet-img]");
const panel = $(".sheet__panel");

let closeTimer = 0;
function openDish(id) {
  const d = DISHES[id];
  // Si une fermeture est en cours, on l'annule proprement.
  clearTimeout(closeTimer);
  if (sheet.open) sheet.close();
  sheet.classList.remove("is-closing");
  sheet.dataset.id = id;
  // Miniature déjà décodée (affichée dans la grille) : ouverture instantanée.
  sheetImg.src = SM(d.i);
  sheetImg.alt = d.n;
  $("[data-sheet-code]").textContent = d.c || "";
  $("[data-sheet-name]").textContent = d.n;
  $("[data-sheet-desc]").textContent = d.t || d.d || "";
  $("[data-sheet-note]").textContent = d.note;
  $("[data-sheet-price]").textContent = fmt.format(d.p);
  panel.scrollTop = 0;
  sheet.showModal();
  // Le focus initial ne doit jamais faire défiler la fiche.
  sheet.scrollTop = 0;
  sheet.focus({ preventScroll: true });
  // Grande image : décodée hors du fil principal, puis échangée sans à-coup.
  if (sheetImg.clientWidth * devicePixelRatio > 700) {
    const big = new Image();
    big.decoding = "async";
    big.src = LG(d.i);
    big.decode().then(() => {
      if (sheet.open && sheet.dataset.id == id) sheetImg.src = big.src;
    }).catch(() => {});
  }
}
function closeSheet() {
  if (!sheet.open || sheet.classList.contains("is-closing")) return;
  sheet.classList.add("is-closing");
  closeTimer = setTimeout(() => {
    sheet.close();
    sheet.classList.remove("is-closing");
  }, 220);
}
sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(); });
sheet.addEventListener("click", (e) => {
  if (e.target === sheet || e.target.closest("[data-close]")) closeSheet();
});
$("[data-menu]").addEventListener("click", (e) => {
  const el = e.target.closest(".dish");
  if (el) openDish(+el.dataset.id);
});

// Glisser vers le bas pour fermer (mobile)
let startY = null;
panel.addEventListener("touchstart", (e) => { if (panel.scrollTop <= 0) startY = e.touches[0].clientY; }, { passive: true });
panel.addEventListener("touchmove", (e) => {
  if (startY === null) return;
  const dy = e.touches[0].clientY - startY;
  if (dy > 0) { panel.style.transition = "none"; panel.style.transform = `translateY(${dy}px)`; }
}, { passive: true });
panel.addEventListener("touchend", (e) => {
  if (startY === null) return;
  const dy = e.changedTouches[0].clientY - startY;
  panel.style.transition = "";
  panel.style.transform = "";
  startY = null;
  if (dy > 110) closeSheet();
});

/* ---------- Ouvert / fermé (heure de Paris) ---------- */
function parisNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")), min: (+get("hour") % 24) * 60 + +get("minute") };
}
const slots = (day) => (day === 0 ? [[1140, 1380]] : [[720, 900], [1140, 1380]]);
const h = (m) => `${m / 60}h`;
function updateStatus() {
  const { day, min } = parisNow();
  const open = slots(day).find(([a, b]) => min >= a && min < b);
  const laterToday = slots(day).find(([a]) => min < a);
  const el = $("[data-status]");
  el.className = `status ${open ? "is-open" : "is-closed"}`;
  $("[data-status-text]").textContent = open
    ? `Ouvert · jusqu'à ${h(open[1])}`
    : laterToday
      ? `Fermé · ouvre à ${h(laterToday[0])}`
      : `Fermé · ouvre demain à ${h(slots((day + 1) % 7)[0][0])}`;
  $$("[data-hours] tr").forEach((tr) => tr.classList.toggle("is-today", tr.dataset.days.split(",").includes(String(day))));
}
updateStatus();
setInterval(updateStatus, 60_000);

$("[data-year]").textContent = new Date().getFullYear();
