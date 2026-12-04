import { MENU } from "./menu.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Carte ---------- */
const fmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function highlight(text, q) {
  if (!q) return esc(text);
  const i = norm(text).indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}

const state = { cat: "all", q: "", filters: new Set() };
const tabsEl = $("[data-tabs]");
const listEl = $("[data-menu]");
const emptyEl = $("[data-empty]");

tabsEl.innerHTML = [{ id: "all", title: "Tout" }, ...MENU]
  .map((c, i) => `<button class="tab" role="tab" data-cat="${c.id}" aria-selected="${i === 0}">${c.title}</button>`)
  .join("");

function render() {
  const q = norm(state.q.trim());
  let count = 0;
  const html = MENU.filter((c) => state.cat === "all" || c.id === state.cat)
    .map((c) => {
      const items = c.items.filter(([code, name, desc, , tag]) => {
        if (state.filters.size && !state.filters.has(tag)) return false;
        return !q || norm(`${code} ${name} ${desc}`).includes(q);
      });
      if (!items.length) return "";
      count += items.length;
      return `
        <div class="cat">
          <div class="cat__head">
            <h3>${c.title}</h3><span class="cat__jp">${c.jp}</span>
            ${c.note ? `<span class="cat__note">${c.note}</span>` : ""}
          </div>
          <div class="items">
            ${items
              .map(
                ([code, name, desc, price, tag]) => `
              <div class="item">
                <span class="item__code">${esc(code)}</span>
                <span class="item__name">${highlight(name, q)}${
                  tag === "veggie" ? '<span class="tag" title="Végétarien">🌱</span>' : tag === "signature" ? '<span class="tag" title="Signature">★</span>' : ""
                }</span>
                <span class="item__price">${fmt.format(price)}</span>
                ${desc ? `<span class="item__desc">${highlight(desc, q)}</span>` : ""}
              </div>`
              )
              .join("")}
          </div>
        </div>`;
    })
    .join("");
  listEl.innerHTML = html;
  emptyEl.hidden = count > 0;
}

tabsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  state.cat = btn.dataset.cat;
  $$(".tab", tabsEl).forEach((t) => t.setAttribute("aria-selected", t === btn));
  btn.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  render();
});

$("[data-search]").addEventListener("input", (e) => {
  state.q = e.target.value;
  if (state.q && state.cat !== "all") {
    state.cat = "all";
    $$(".tab", tabsEl).forEach((t) => t.setAttribute("aria-selected", t.dataset.cat === "all"));
  }
  render();
});

$$("[data-filter]").forEach((chip) =>
  chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    state.filters.has(f) ? state.filters.delete(f) : state.filters.add(f);
    chip.setAttribute("aria-pressed", state.filters.has(f));
    render();
  })
);

render();

/* ---------- Ouvert / fermé (heure de Paris) ---------- */
function parisNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, min: +get("hour") * 60 + +get("minute") };
}

const slots = (day) => (day === 0 ? [[19 * 60, 23 * 60]] : [[12 * 60, 15 * 60], [19 * 60, 23 * 60]]);
const hhmm = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;

function updateStatus() {
  const { day, min } = parisNow();
  const el = $("[data-status]");
  const txt = $("[data-status-text]");
  const open = slots(day).find(([a, b]) => min >= a && min < b);
  if (open) {
    el.className = "status is-open";
    txt.textContent = `Ouvert · jusqu'à ${hhmm(open[1])}`;
  } else {
    const next = slots(day).find(([a]) => min < a);
    el.className = "status is-closed";
    txt.textContent = next ? `Fermé · ouvre à ${hhmm(next[0])}` : "Fermé · à demain";
  }
  $$("[data-hours] tr").forEach((tr) => tr.classList.toggle("is-today", +tr.dataset.day === day));
}
updateStatus();
setInterval(updateStatus, 60_000);

/* ---------- Navigation ---------- */
const nav = $(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 30);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const burger = $(".burger");
burger.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  burger.setAttribute("aria-expanded", open);
});
$$(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    burger.setAttribute("aria-expanded", false);
  })
);

const links = $$(".nav__links a");
const spy = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((l) => l.classList.toggle("is-active", l.hash === `#${e.target.id}`));
    }),
  { rootMargin: "-45% 0px -50% 0px" }
);
["carte", "maison", "avis", "infos"].forEach((id) => spy.observe(document.getElementById(id)));

/* ---------- Apparition au scroll ---------- */
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        reveal.unobserve(e.target);
      }
    }),
  { threshold: 0.12 }
);
$$(".section__head, .sig, .review, .maison__text, .maison__visual, .infos__card, .infos__map").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.transitionDelay = `${(i % 3) * 90}ms`;
  reveal.observe(el);
});

$("[data-year]").textContent = new Date().getFullYear();
