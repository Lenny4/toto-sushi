/* Recherche dans la carte : tolérante aux fautes de frappe, aux accents, aux pluriels,
   multilingue (toutes les langues du site sont indexées) et avec synonymes. */

/* ---------- Normalisation ---------- */
// Chinois traditionnel → simplifié (caractères utiles pour la carte)
const T2S = { 魚: "鱼", 蝦: "虾", 雞: "鸡", 豬: "猪", 飯: "饭", 麵: "面", 湯: "汤", 壽: "寿", 鰻: "鳗", 鯛: "鲷", 捲: "卷", 醬: "酱", 飲: "饮", 點: "点", 餃: "饺", 燒: "烧", 魷: "鱿", 鮮: "鲜", 龍: "龙", 雙: "双", 蔥: "葱", 薑: "姜", 鹹: "咸", 蓋: "盖", 單: "单", 東: "东", 帶: "带", 鳥: "鸟", 頭: "头", 檸: "柠", 檬: "檬", 瓜: "瓜", 黃: "黄", 綠: "绿", 紅: "红", 鍋: "锅", 鐵: "铁", 炒: "炒", 蘿: "萝", 蔔: "卜", 鰹: "鲣", 鮭: "鲑", 鮪: "鲔", 鱈: "鳕", 鯖: "鲭", 餅: "饼", 糰: "团", 盤: "盘", 撈: "捞", 藍: "蓝", 莓: "莓" };
const CJK = /[぀-ヿ㐀-鿿가-힯ᄀ-ᇿ㄰-㆏]/;

export function norm(s = "") {
  s = s.normalize("NFKC").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ß/g, "ss");
  s = s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)); // hiragana → katakana
  s = s.replace(/[㐀-鿿]/g, (c) => T2S[c] || c);
  // accents latins (sans toucher au coréen ni au japonais)
  s = s.replace(/[a-zà-ÿā-ž]+/g, (w) => w.normalize("NFD").replace(/[̀-ͯ]/g, ""));
  return s.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
const stem = (w) => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w);

/* ---------- Synonymes (toutes langues, écrits en forme normalisée) ---------- */
const GROUPS = [
  "saumon somon saumond salmon salmone lachs sake shake 三文鱼 鲑鱼 鲑 サーモン 鮭 シャケ 연어",
  "thon tuna atun tonno thunfisch maguro 金枪鱼 吞拿鱼 鲔鱼 マグロ 鮪 참치",
  "daurade dorade sea bream bream dorada orata brasse tai 鲷鱼 鲷 タイ 鯛 도미",
  "maquereau mackerel caballa sgombro makrele saba 鲭鱼 サバ 鯖 고등어",
  "anguille eel anguila anguilla aal unagi 鳗鱼 鳗 ウナギ 鰻 장어",
  "crevette shrimp prawn gamba gambas camaron gambero gamberi gamberetto gamberetti garnele garnelen ebi 虾 大虾 エビ 海老 새우",
  "poulet chicken pollo hahnchen huhn haehnchen tori 鸡 鸡肉 鶏 チキン 鳥 닭 치킨",
  "boeuf beef ternera vacuno manzo rind gyu 牛 牛肉 ビーフ 소고기",
  "porc pork cerdo maiale schwein buta 猪 猪肉 豚 ポーク 돼지",
  "avocat avocado aguacate palta 牛油果 鳄梨 アボカド 아보카도",
  "cheese fromage formage queso formaggio kase kaese philadelphia 奶酪 芝士 起司 チーズ 치즈",
  "concombre cucumber pepino cetriolo gurke kyuri 黄瓜 キュウリ 胡瓜 오이",
  "riz rice arroz riso reis gohan 米饭 饭 米 ライス ご飯 ゴハン 밥 쌀",
  "soupe soup sopa zuppa suppe 汤 スープ 汁 수프 국",
  "miso 味噌 ミソ 미소",
  "nouille noodle fideo noodles fideos nudel nudeln <ramen <soba <pate <pasta 拉面 ラーメン 라멘 そば 面 面条 麺 ヌードル 국수 면",
  "udon 乌冬 ウドン 우동",
  "biere beer cerveza birra bier 啤酒 ビール 맥주 asahi tsingtao",
  "tsingtao 青岛 青岛啤酒 チンタオ 칭따오",
  "asahi 朝日 アサヒ 아사히",
  "coca coke cola 可乐 コーラ 콜라",
  "<the tea tee ice+tea icetea iced glace eistee 冰茶 茶 アイスティー 紅茶 아이스티",
  "jus juice zumo jugo succo saft 果汁 ジュース 주스",
  "boisson drink beverage bebida bevanda getrank getraenk <soft softdrink soda refresco bibita limonade 饮料 ドリンク 飲み物 음료",
  "dessert postre <dolce nachtisch nachspeise 甜点 甜品 デザート 디저트",
  "epice spicy picante piccante scharf piquant pimente hot 辣 辣味 辛い ピリ辛 スパイシー 매운 매콤",
  "vegetarien vegetarian veggie vege vegetariano vegetarisch vegetarienne vegetal vegan 素食 素 ベジタリアン 菜食 채식",
  "frit fried crispy croustillant frito fritto frittiert knusprig 炸 脆 フライ 揚げ 튀김",
  "grille grilled grill plancha asado grigliato gegrillt 烤 焼き 炙り 구이",
  "tempura 天妇罗 天ぷら テンプラ 튀김",
  "gyoza gyoza dumpling dumplings ravioli raviolis jiaozi 饺子 煎饺 ギョーザ 餃子 교자 만두",
  "nem nems eggroll <spring+roll 春卷 ネム 春巻き 넴 스프링롤",
  "printemps spring+roll 라이스페이퍼",
  "edamame soja soy soybean 毛豆 枝豆 エダマメ 에다마메 풋콩",
  "algue seaweed wakame alga alghe alge 海藻 海带 裙带菜 ワカメ 海藻 미역 해초",
  "sushi sushis nigiri 寿司 スシ 握り 스시 초밥",
  "sashimi 刺身 生鱼片 サシミ 사시미 회",
  "maki makis 卷寿司 卷 巻き 巻き寿司 마키 김밥",
  "california californian californie 加州卷 加州 カリフォルニア 캘리포니아",
  "temaki handroll hand+roll 手卷 手巻き テマキ 테마키",
  "brochette brochet skewer skewers yakitori brocheta spiedino spiedini spiess spiesse 烤串 串 烧鸟 焼き鳥 ヤキトリ 串焼き 꼬치 야키토리",
  "menu set formule combo 套餐 セット 定食 세트",
  "chirashi chirachi 散寿司 ちらし チラシ 지라시",
  "donburi 盖饭 盖浇饭 どんぶり ドンブリ 덮밥 돈부리",
  "poke poke+bowl pokebowl ポケ 포케",
  "bobun bo+bun 越南米粉 ブンボー 분보",
  "tartare tartar 塔塔 タルタル 타르타르",
  "carpaccio 生牛肉片 カルパッチョ 카르파초",
  "omelette omelet tamago egg oeuf huevo uovo ei 蛋 鸡蛋 卵 玉子 タマゴ 계란 달걀",
  "katsudon katsu tonkatsu pane breaded empanado impanato paniert 炸猪排 カツ とんかつ 돈카츠 카츠",
  "gyudon 牛丼 牛肉盖饭 규동",
  "unagidon unadon 鳗鱼饭 鰻丼 うな丼 장어덮밥",
  "box plateau platter tray bandeja vassoio platte 拼盘 盛り合わせ 모둠 bateau boat",
  "bento lunchbox 便当 弁当 ベントー 벤토 도시락",
  "litchi lychee lichi litchis 荔枝 ライチ 리치",
  "coco coconut 椰子 ココナッツ 코코넛",
  "nougat 牛轧糖 ヌガー 누가",
  "salade salad ensalada insalata salat 沙拉 サラダ 샐러드",
  "chou cabbage col cavolo kohl 卷心菜 キャベツ 양배추",
  "cuit cooked cocido cotto gekocht 熟 火を通した 익힌",
  "dragon dragon drache 龙 ドラゴン 드래곤",
  "neige snow nieve neve schnee 雪 스노우",
  "courgette zucchini calabacin 西葫芦 ズッキーニ 주키니 애호박",
  "radis radish takuan 萝卜 たくあん 沢庵 단무지",
  "curry cari 咖喱 カレー 카레",
  "cantonais cantonese canton 广东 扬州 炒饭 チャーハン 볶음밥",
  "orangina orange naranja arancia 橙",
  "eau water agua acqua wasser 水",
];
// Renvois à sens unique : chercher « poisson » montre saumon, thon…
const EXPAND = [
  ["poisson fish pescado pesce fisch sakana 鱼 鱼肉 魚 サカナ 생선", "saumon thon daurade maquereau anguille sashimi"],
  ["crabe crab cangrejo granchio krabbe kani 蟹 カニ 게", "surimi"],
  ["cru raw crudo roh nama 生", "sashimi tartare carpaccio"],
  ["japonais japanese japones giapponese japanisch 日本 日本の 일본", "asahi"],
  ["chinois chinese chino cinese chinesisch 中国 中国の 중국", "tsingtao nougat"],
];
const SYN = new Map();
for (const g of GROUPS) {
  const parts = g.split(" ").filter(Boolean);
  const clean = (p) => stem(p.replace(/^</, "").split("+").map(norm).join(""));
  const words = [...new Set(parts.filter((p) => !p.startsWith("<")).map(clean))];
  const aliases = parts.filter((p) => p.startsWith("<")).map(clean);
  for (const w of [...words, ...aliases]) SYN.set(w, [...new Set([...(SYN.get(w) || []), ...words])]);
}
// Mots de remplissage, jamais indexés (« pièce » dans toutes les langues…)
const NOISE = new Set(["piece", "pieza", "pezzi", "pezzo", "stuck", "stueck", "unidad", "unita", "pc", "pcs", "cl"]);
for (const [from, to] of EXPAND) {
  const targets = norm(to).split(" ").map(stem);
  for (const w of norm(from).split(" ").map(stem)) SYN.set(w, [...new Set([...(SYN.get(w) || []), w, ...targets])]);
}
// Mots génériques : comptent pour le classement mais ne sont pas obligatoires
const OPTIONAL = new Set(["the", "roll", "piece", "plat", "dish", "portion", "pc", "pcs"]);
// Mots sans intérêt pour la recherche
const STOP = new Set(norm("pas cher bon bonne prix price cheap barato economico de du des d la le les l un une et avec au aux a en sur pour ou the an of with and in on for or el los las con y una il lo i gli di e al alla der die das und mit ein eine im am zum zur sans without no sin senza ohne").split(" "));

/* ---------- Distance d'édition (Damerau, transpositions comprises) ---------- */
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}
const maxTypos = (len) => (len >= 8 ? 2 : len >= 4 ? 1 : 0);

/* ---------- Index ---------- */
// texts : liste de chaînes (nom, description, section… dans toutes les langues) ; tags : mots ajoutés
export function buildEntry(id, code, texts, tags = []) {
  const words = new Set(), pairs = new Set(), cjk = [];
  for (const t of [...texts, ...tags]) {
    const n = norm(t);
    if (!n) continue;
    const latin = n.split(" ").filter((w) => w && !CJK.test(w)).map(stem).filter((w) => !NOISE.has(w));
    latin.forEach((w) => words.add(w));
    for (let i = 0; i + 1 < latin.length; i++) pairs.add(latin[i] + latin[i + 1]); // « bo bun » → « bobun »
    const c = n.replace(/[a-z0-9 ]/g, "");
    if (c) cjk.push(c); // un texte par morceau : pas de faux mots à cheval sur deux textes
  }
  return { id, code: norm(code || ""), words: [...words], pairs: [...pairs], cjk: cjk.join("|") };
}

// Mots-clés ajoutés à certains plats (clé de photo → mots), pour « végétarien », « épicé »…
const TAGS = {
  vegetarien: ["menu-vegetarien", "e2-tempura-cheese", "e3-edamame", "e4-salade-dalgues", "salade-de-chou", "riz-nature", "riz-vinaigre", "m23-concombre-avocat", "m24-avocat-cheese", "t4-concombre-avocat", "m37-radis-marines", "m39-cheese", "m40-concombre", "m41-avocat", "m10-printemps-concombre-avocat", "m11-printemps-avocat-cheese", "m15-cheese", "m16-avocat", "s7-sushi-avocat", "y7-courgette", "d4-litchi", "d6-perle-de-coco", "d5-nougat"],
  epice: ["d2-grand-dragon-roll-epice", "b-california-saumon-grille", "f-sushi-grille-caramelise", "c6-poulet-pane-aigre-doux"],
};
const tagsOf = (key) => Object.keys(TAGS).filter((t) => TAGS[t].includes(key));

/* Index de toute la carte. menu : MENU de menu.js ; langs : { code: contenu de js/i18n/<code>.json } */
export function buildIndex(menu, langs = {}) {
  const out = [];
  let id = 0;
  for (const g of menu) {
    g.sections.forEach((s, n) => {
      for (const it of s.items) {
        const texts = [it.n, it.t || "", it.d || "", s.title || "", g.title];
        const names = [it.n], secs = [s.title || ""];
        for (const L of Object.values(langs)) {
          const m = L.menu || {};
          texts.push(m.i?.[it.i]?.n || "", m.i?.[it.i]?.t || "", m.s?.[`${g.id}/${n}`]?.title || "", m.g?.[g.id] || "");
          names.push(m.i?.[it.i]?.n || "");
          secs.push(m.s?.[`${g.id}/${n}`]?.title || "");
        }
        const e = buildEntry(id++, it.c, texts, tagsOf(it.i));
        e.name = buildEntry(e.id, "", names); // pour le classement : le mot est-il dans le nom du plat ?
        e.sec = buildEntry(e.id, "", secs);
        e.size = norm(it.n + " " + (it.t || "")).split(" ").length;
        out.push(e);
      }
    });
  }
  return out;
}

/* ---------- Requête ---------- */
export function alternatives(tok) {
  if (SYN.has(tok)) return SYN.get(tok);
  if (!CJK.test(tok)) {
    const max = maxTypos(tok.length);
    if (max) for (const [k, v] of SYN) if (!CJK.test(k) && k[0] === tok[0] && Math.abs(k.length - tok.length) <= max && dist(tok, k, max) <= max) return v;
  }
  return [];
}

// Mots chinois / japonais / coréens collés (« 연어초밥 » = saumon + sushi) : découpage avec le dictionnaire
const CJK_KEYS = () => (CJK_KEYS.v ||= [...SYN.keys()].filter((k) => CJK.test(k)).sort((a, b) => b.length - a.length));
function segments(tok) {
  const out = [];
  let i = 0;
  while (i < tok.length) {
    const k = CJK_KEYS().find((k) => tok.startsWith(k, i));
    if (k) { out.push(k); i += k.length; } else i++;
  }
  return out.length > 1 ? out : [];
}
const cjkHas = (e, k) => e.cjk.includes(k) || (SYN.get(k) || []).some((a) => (CJK.test(a) ? a.length > 1 && e.cjk.includes(a) : e.words.includes(a)));

// Score d'un mot de la requête pour un plat (0 = pas trouvé)
function tokenScore(e, tok, alts, segs = []) {
  if (CJK.test(tok)) {
    if (e.cjk.includes(tok)) return 5;
    for (const a of alts) if (CJK.test(a) ? e.cjk.includes(a) : e.words.includes(a)) return 4;
    if (segs.length && segs.every((k) => cjkHas(e, k))) return 4;
    // mots longs : au moins 2 caractères consécutifs sur 3 trouvés
    if (tok.length >= 3) {
      let hit = 0;
      for (let i = 0; i + 1 < tok.length; i++) if (e.cjk.includes(tok.slice(i, i + 2))) hit++;
      if (hit >= Math.ceil((tok.length - 1) * 0.66)) return 2;
    }
    return 0;
  }
  if (e.code && tok === e.code) return 10;
  let best = 0;
  const max = maxTypos(tok.length);
  for (const w of e.words) {
    if (w === tok) return 6;
    if (tok.length >= 2 && w.startsWith(tok)) best = Math.max(best, 4);
    else if (tok.length >= 4 && w.includes(tok)) best = Math.max(best, 3);
    // faute de frappe : même première lettre, 1 erreur (2 pour les mots longs)
    else if (max && best < 2 && w[0] === tok[0]) {
      if (dist(tok, w, max) <= max || (tok.length >= 5 && w.length > tok.length && dist(tok, w.slice(0, tok.length), 1) <= 1)) best = 2;
    }
  }
  for (const p of e.pairs) {
    if (p === tok) return 6;
    if (tok.length >= 4 && p.startsWith(tok)) best = Math.max(best, 4);
  }
  if (best >= 4) return best;
  // Requête en alphabet latin : synonymes latins seulement (toutes les langues latines sont indexées)
  for (const a of alts) if (!CJK.test(a) && (e.words.includes(a) || e.pairs.includes(a))) return Math.max(best, 4);
  return best;
}

/* Renvoie une Map id → score, ou null si la requête est vide. */
export function search(entries, query) {
  let toks = norm(query).split(" ").filter(Boolean).map(stem);
  // Expressions en deux mots connues (« spring rolls », « ice tea », « bo bun »)
  for (let i = 0; i + 1 < toks.length; i++) {
    const j = stem(toks[i] + toks[i + 1]);
    if (SYN.has(j)) toks.splice(i, 2, j);
  }
  toks = [...new Set(toks)].filter((t) => !STOP.has(t) || SYN.has(t));
  if (!toks.length) return null;
  // Mots génériques seuls (« roll ») : on les garde obligatoires
  const optional = new Set(toks.filter((t) => OPTIONAL.has(t) || STOP.has(t)));
  if (optional.size === toks.length) optional.clear();
  const alts = new Map(toks.map((t) => [t, alternatives(t)]));
  const required = toks.filter((t) => !optional.has(t));
  const segs = new Map(toks.map((t) => [t, CJK.test(t) ? segments(t) : []]));
  const raw = entries.map((e) => toks.map((t) => tokenScore(e, t, alts.get(t), segs.get(t))));
  // Pour chaque mot : s'il existe tel quel dans la carte, on ignore les correspondances approximatives
  const strong = toks.map((_, i) => raw.some((r) => r[i] >= 4));
  const scored = entries.map((e, k) => {
    let score = 0, hits = 0;
    toks.forEach((t, i) => {
      const s = strong[i] && raw[k][i] < 4 ? 0 : raw[k][i];
      score += s;
      if (s && !optional.has(t)) hits++;
    });
    // Classement : mot présent dans le nom du plat, puis texte court (plat « centré » sur la recherche)
    // (mot dans le nom : +5 ; sinon, mot dans le titre de la section : +2)
    if (e.name) toks.forEach((t, i) => {
      if (!raw[k][i]) return;
      if (tokenScore(e.name, t, alts.get(t), segs.get(t)) >= 4) score += 5;
      else if (tokenScore(e.sec, t, alts.get(t), segs.get(t)) >= 4) score += 2;
    });
    if (score && e.size) score += 1 / e.size;
    return { id: e.id, score, hits };
  });
  const need = required.length;
  let res = need ? scored.filter((r) => r.hits === need) : scored.filter((r) => r.score > 0);
  // Rien ne correspond à tous les mots : on garde les plats qui en contiennent le plus
  if (!res.length && need > 1) {
    const best = Math.max(...scored.map((r) => r.hits));
    if (best > 0) res = scored.filter((r) => r.hits === best);
  }
  // Du plus pertinent au moins pertinent
  return new Map(res.sort((a, b) => b.score - a.score || a.id - b.id).map((r) => [r.id, r.score]));
}
