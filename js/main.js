import { MENU } from "./menu.js";
import { buildIndex, search } from "./search.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* ---------- Liens à adapter ---------- */
// Commande en ligne : pour l'instant le module Wix du site actuel.
// Remplacer par la future page de commande du site quand elle existera.
const ORDER_URL = "https://www.totosushi.com/online-ordering";
// Ouvre l'application Google Maps sur mobile, le site sur ordinateur.
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Toto%20Sushi%2C%20151%20rue%20de%20Charenton%2C%2075012%20Paris";
document.querySelectorAll("[data-order]").forEach((a) => (a.href = ORDER_URL));
document.querySelectorAll("[data-maps]").forEach((a) => (a.href = MAPS_URL));

// Racine du site (fonctionne aussi depuis les pages /en/, /zh/…)
const ROOT = new URL("../", import.meta.url).href;
const SM = (k) => `${ROOT}img/menu/sm/${k}.webp`;
const XS = (k) => `${ROOT}img/menu/xs/${k}.webp`;
const LG = (k) => `${ROOT}img/menu/${k}.webp`;

/* ---------- Langues ---------- */
const LANGS = { fr: "Français", en: "English", zh: "中文", ja: "日本語", ko: "한국어", es: "Español", it: "Italiano", de: "Deutsch" };
const LOCALE = { fr: "fr-FR", en: "en-GB", zh: "zh-Hans", ja: "ja-JP", ko: "ko-KR", es: "es-ES", it: "it-IT", de: "de-DE" };
// Priorité : ?lang= dans l'adresse, puis le choix mémorisé, puis la langue du navigateur.
// Au moindre doute, français.
// Page d'une langue (/en/, /zh/…) : <html data-page-lang="en">
const PAGE_LANG = document.documentElement.dataset.pageLang;
function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (LANGS[q]) return q;
  if (LANGS[PAGE_LANG] && PAGE_LANG !== "fr") return PAGE_LANG;
  try { const saved = localStorage.getItem("lang"); if (LANGS[saved]) return saved; } catch {}
  const list = (navigator.languages?.length ? navigator.languages : [navigator.language || ""]).map((l) => l.toLowerCase());
  const codes = list.map((l) => l.split("-")[0]);
  // Le français figure parmi les langues du visiteur : français.
  if (codes.includes("fr")) return "fr";
  // Seulement de l'anglais annoncé, sur un appareil à l'heure de Paris ou en UTC : doute → français.
  // C'est le cas de la navigation privée de Chrome (elle ne garde que la 1re langue des réglages)
  // et des navigateurs « anti-pistage » (Firefox, Brave, Tor) qui annoncent toujours en-US + UTC.
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const onlyEnglish = codes.every((c) => c === "en");
  if (onlyEnglish && /^(Europe\/Paris|UTC|Etc\/UTC|Etc\/GMT|GMT)$/i.test(tz)) return "fr";
  const first = codes.find((c) => LANGS[c]);
  return first || "fr";
}
const cache = {};
const loadLang = (l) => (cache[l] ||= fetch(`${ROOT}js/i18n/${l}.json`).then((r) => r.json()).then((d) => ({ ui: d.ui || {}, menu: d.menu || {} })));
let lang = pickLang();
let T = { ui: {}, menu: {} };
let fmt;
const ui = (k, vars = {}) => (T.ui[k] ?? "").replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");

/* ---------- Données ---------- */
const DISHES = [];
MENU.forEach((g) =>
  g.sections.forEach((s, n) =>
    s.items.forEach((it) => {
      it.id = DISHES.length;
      it.g = g.id;
      it.sk = `${g.id}/${n}`;
      it.sec = s;
      DISHES.push(it);
    })
  )
);
// Textes dans la langue courante (repli sur le français)
const gTitle = (g) => T.menu.g?.[g.id] || g.title;
const sText = (g, n, s) => ({ title: T.menu.s?.[`${g.id}/${n}`]?.title || s.title || "", note: T.menu.s?.[`${g.id}/${n}`]?.note || s.note || "" });
const dName = (d) => T.menu.i?.[d.i]?.n || d.n;
const dDesc = (d) => T.menu.i?.[d.i]?.t || d.t || d.d || "";
const dNote = (d) => T.menu.s?.[d.sk]?.note || d.sec.note || "";

/* ---------- Rendu de la carte ---------- */
// Premières photos (visibles dès l'ouverture) chargées tout de suite, les autres au défilement
const card = (d) => `
  <button class="dish" data-id="${d.id}">
    <span class="dish__img">
      <img ${d.id < 2 ? 'fetchpriority="high"' : d.id < 10 ? "" : 'loading="lazy"'} decoding="async" src="${SM(d.i)}" srcset="${XS(d.i)} 360w, ${SM(d.i)} 640w" sizes="(min-width: 1200px) 230px, (min-width: 960px) calc(25vw - 2rem), (min-width: 640px) calc(33vw - 1.5rem), calc(50vw - 1.4rem)" alt="" width="640" height="427" />
      ${d.c ? `<span class="dish__code">${esc(d.c)}</span>` : ""}
    </span>
    <span class="dish__name">${esc(dName(d))}</span>
    <span class="dish__price">${fmt.format(d.p)}</span>
  </button>`;

const catsEl = $("[data-cats]");
let catLinks = [];
const stickyOffset = () => $(".cats").offsetHeight + $(".top").offsetHeight;
// Hauteur réelle de la barre (elle peut passer sur 2 lignes sur ordinateur) pour les ancres
const syncCatsH = () => document.documentElement.style.setProperty("--cats-h-real", `${$(".cats").offsetHeight}px`);
addEventListener("resize", syncCatsH);

function renderMenu() {
  $("[data-menu]").innerHTML = MENU.map(
    (g) => `
  <section class="cat" id="${g.id}" data-cat>
    <h2><i class="emo" aria-hidden="true">${g.e}</i>${esc(gTitle(g))}${lang === "ja" ? "" : `<span>${g.jp}</span>`}</h2>
    ${g.sections
      .map((s, n) => {
        const { title, note } = sText(g, n, s);
        return `
      <div class="sub" data-sub>
        ${title || note ? `<div class="sub__head">${title ? `<h3>${esc(title)}</h3>` : ""}${note ? `<span>${esc(note)}</span>` : ""}</div>` : ""}
        <div class="grid">${s.items.map(card).join("")}</div>
      </div>`;
      })
      .join("")}
  </section>`
  ).join("");
  catsEl.innerHTML = MENU.map((g) => `<a href="#${g.id}" data-target="${g.id}"><i class="emo" aria-hidden="true">${g.e}</i>${esc(gTitle(g))}</a>`).join("");
  catLinks = $$("a", catsEl);
  syncCatsH();
  refreshIndex();
}

/* ---------- Textes fixes de la page ---------- */
function applyUI() {
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  document.title = ui("title");
  $('meta[name="description"]').content = ui("metaDesc");
  $$("[data-i18n]").forEach((el) => (el.textContent = ui(el.dataset.i18n)));
  $$("[data-i18n-attr]").forEach((el) =>
    el.dataset.i18nAttr.split(",").forEach((pair) => {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr, ui(key));
    })
  );
  const addr = lang === "fr" ? "151 rue de Charenton, Paris 12<sup>e</sup>" : esc(ui("introAddress"));
  $("[data-intro]").innerHTML = `${esc(ui("introKind"))} · <a href="${MAPS_URL}" target="_blank" rel="noopener">${addr}</a><br />` +
    esc(T.ui.introOrder || "")
      .replace("{phone}", `<a href="tel:0143469719">${esc(ui("introPhone"))}</a>`)
      .replace("{online}", `<a href="${ORDER_URL}" target="_blank" rel="noopener">${esc(ui("introOnline"))}</a>`);
  const sel = $("[data-lang]");
  sel.innerHTML = Object.entries(LANGS).map(([c, name]) => `<option value="${c}"${c === lang ? " selected" : ""}>${name}</option>`).join("");
}

async function setLang(l, { remember = false } = {}) {
  T = await loadLang(l);
  lang = l;
  if (remember) {
    try { localStorage.setItem("lang", l); } catch {}
    // L'adresse suit la langue choisie (/en/, /zh/… ; le français est à la racine)
    history.replaceState(null, "", `${ROOT}${l === "fr" ? "" : l + "/"}${location.hash}`);
  }
  fmt = new Intl.NumberFormat(LOCALE[l], { style: "currency", currency: "EUR" });
  if (sheet.open) sheet.close();
  applyUI();
  renderMenu();
  if (input.value) filter(input.value);
  updateStatus();
  spyUpdate();
}
$("[data-lang]").addEventListener("change", (e) => setLang(e.target.value, { remember: true }));

/* ---------- Catégories (barre collante + suivi du défilement) ---------- */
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
catsEl.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-target]");
  if (!a) return;
  e.preventDefault();
  const target = document.getElementById(a.dataset.target);
  lockSpy = true;
  setActive(a.dataset.target);
  scrollTo({ top: target.getBoundingClientRect().top + scrollY - stickyOffset() + 2, behavior: "smooth" });
  setTimeout(() => (lockSpy = false), 900);
});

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

/* ---------- Recherche ---------- */
const box = $("[data-search-box]");
const input = $("[data-search]");
const empty = $("[data-empty]");

// Index de recherche : toutes les langues chargées (toutes le sont dès qu'on ouvre la recherche)
let searchIndex = [];
async function refreshIndex() {
  const loaded = {};
  for (const l of Object.keys(cache)) loaded[l] = await cache[l];
  searchIndex = buildIndex(MENU, loaded);
}
let allLoading = null;
function loadAllLangs() {
  return (allLoading ||= Promise.all(Object.keys(LANGS).map(loadLang)).then(refreshIndex).then(() => input.value && filter(input.value)));
}

// Remet des éléments frères dans l'ordre donné (sans toucher aux autres enfants du parent)
function reorder(els, key) {
  if (els.length < 2) return;
  const sorted = [...els].sort((a, b) => key(b) - key(a) || a._pos - b._pos);
  if (sorted.every((el, i) => el === els[i])) return;
  const anchor = els[els.length - 1].nextSibling, parent = els[0].parentNode;
  sorted.forEach((el) => parent.insertBefore(el, anchor));
}

function filter(q) {
  const res = search(searchIndex, q);
  const score = (id) => (res ? res.get(id) || 0 : 0);
  let total = 0;
  const cats = $$("[data-cat]");
  cats.forEach((cat, ci) => {
    cat._pos ??= ci;
    let catCount = 0, catBest = 0;
    const subs = $$("[data-sub]", cat);
    subs.forEach((sub, si) => {
      sub._pos ??= si;
      let n = 0, best = 0;
      const dishes = $$(".dish", sub);
      dishes.forEach((el) => {
        el._pos ??= +el.dataset.id;
        const show = !res || res.has(+el.dataset.id);
        el.hidden = !show;
        n += show;
        best = Math.max(best, score(+el.dataset.id));
      });
      // Résultats de recherche : les plats les plus pertinents d'abord (ordre de la carte sinon)
      reorder(dishes, (el) => score(+el.dataset.id));
      sub._best = best;
      sub.hidden = n === 0;
      catCount += n;
      catBest = Math.max(catBest, best);
    });
    reorder(subs, (el) => el._best);
    cat._best = catBest;
    cat.hidden = catCount === 0;
    total += catCount;
  });
  reorder(cats, (el) => el._best);
  empty.hidden = total > 0;
}

$("[data-search-toggle]").addEventListener("click", () => {
  loadAllLangs();
  box.hidden = false;
  input.focus();
});
$("[data-search-close]").addEventListener("click", () => {
  input.value = "";
  filter("");
  box.hidden = true;
});
input.addEventListener("focus", loadAllLangs);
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
  sheetImg.alt = dName(d);
  $("[data-sheet-code]").textContent = d.c || "";
  $("[data-sheet-name]").textContent = dName(d);
  $("[data-sheet-desc]").textContent = dDesc(d);
  $("[data-sheet-note]").textContent = dNote(d);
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
const h = (m) => (lang === "fr" ? `${m / 60}h` : `${String(m / 60).padStart(2, "0")}:00`);
function updateStatus() {
  const { day, min } = parisNow();
  const open = slots(day).find(([a, b]) => min >= a && min < b);
  const laterToday = slots(day).find(([a]) => min < a);
  const el = $("[data-status]");
  el.className = `status ${open ? "is-open" : "is-closed"}`;
  $("[data-status-text]").textContent = open
    ? ui("openUntil", { h: h(open[1]) })
    : laterToday
      ? ui("closedOpensAt", { h: h(laterToday[0]) })
      : ui("closedOpensTomorrow", { h: h(slots((day + 1) % 7)[0][0]) });
  $$("[data-hours] tr").forEach((tr) => tr.classList.toggle("is-today", tr.dataset.days.split(",").includes(String(day))));
}
setInterval(updateStatus, 60_000);

$("[data-year]").textContent = new Date().getFullYear();

/* ---------- Démarrage ---------- */
setLang(lang);

// Diagnostic : ajouter ?debuglang à l'adresse pour voir ce que le navigateur annonce
if (new URLSearchParams(location.search).has("debuglang")) {
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;left:8px;right:8px;top:8px;z-index:99;background:#222;color:#fff;border:1px solid #c8a35a;padding:10px;font:12px/1.4 monospace;white-space:pre-wrap;border-radius:8px";
  let saved = "";
  try { saved = localStorage.getItem("lang") || "(aucune)"; } catch { saved = "(inaccessible)"; }
  box.textContent = `navigator.languages : ${JSON.stringify(navigator.languages)}\nnavigator.language : ${navigator.language}\nfuseau : ${Intl.DateTimeFormat().resolvedOptions().timeZone}\nlangue mémorisée : ${saved}\nlangue choisie : ${lang}`;
  box.addEventListener("click", () => box.remove());
  document.body.append(box);
}
