#!/usr/bin/env python3
"""Génère des photos uniformisées pour chaque plat de js/menu.js via l'API OpenAI Images.

Clé : variable OPENAI_API_KEY, ou fichier ~/.config/openai/key.
Exemples :
  python3 tools/generate_photos.py --list                 # affiche les prompts
  python3 tools/generate_photos.py --only A5 D2 --force   # régénère deux plats
  python3 tools/generate_photos.py --quality medium       # génère tout ce qui manque
"""
import argparse, base64, concurrent.futures as cf, json, os, re, sys, time, unicodedata, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MENU_JS = ROOT / "js" / "menu.js"
OUT = ROOT / "img" / "menu"

STYLE = (
    "Professional food photography for a Japanese restaurant menu. Photorealistic, appetizing, sharp focus, "
    "shot at a 45-degree angle, centered composition with some margin around the plate. "
    "Pure matte black background, soft warm studio key light from the upper left, subtle reflections, "
    "no people, no hands, no text, no logos, no watermark. Same setup for every dish of the menu: "
    "served on a simple matte black stoneware plate unless stated otherwise. "
    "Restaurant rule: assorted sushi or sashimi ('assortiment', 'variés') only use salmon, tuna, sea bream and shrimp; "
    "never show tamago omelette, octopus, inari, squid or any ingredient not listed."
)

GROUP_HINTS = {
    "desserts": "",
    "partager": "",
}

SPECIAL = {
    # Boissons et cas particuliers : on décrit précisément le contenant.
    "Coca-Cola": "A single cold red aluminium soda can of cola with condensation droplets, standing upright, no visible brand name.",
    "Coca-Cola zéro": "A single cold black aluminium soda can of zero-sugar cola with condensation droplets, standing upright, no visible brand name.",
    "Orangina": "A single cold orange aluminium soda can of sparkling orange drink with condensation droplets, standing upright, no visible brand name.",
    "Ice tea": "A single cold aluminium can of peach iced tea with condensation droplets next to a glass of iced tea with ice cubes, no visible brand name.",
    "Jus de fruits": "A glass of fresh fruit juice (orange) with a small carafe beside it.",
    "Asahi / Tsingtao 33 cl": "A 33 cl bottle of Japanese lager beer next to a full glass of golden beer with a thin foam head, no visible brand name.",
    "Soupe miso": "A black lacquer bowl of Japanese miso soup with tofu cubes, wakame seaweed and chopped scallions.",
    "Salade de chou": "A small bowl of finely shredded white cabbage salad with a light sesame dressing and carrot threads.",
    "Riz nature": "A bowl of plain steamed white Japanese rice.",
    "Riz vinaigré": "A bowl of Japanese vinegared sushi rice sprinkled with a few white sesame seeds.",
    "Litchi": "A small black bowl of peeled lychees in light syrup.",
    "Perle de coco": "Two Chinese coconut pearls (steamed glutinous rice balls covered with grated coconut) on a small plate with a drizzle of chocolate sauce.",
    "Nougat": "Pieces of Chinese sesame nougat on a small plate.",
    "Petit chirashi": "A small bowl of vinegared sushi rice topped with diced raw salmon tartare and diced avocado, sprinkled with sesame seeds (small salmon-avocado chirashi).",
    "Bento sushi": "A kraft-paper takeaway bento box with compartments: assorted salmon sushi, california maki, edamame, shredded cabbage salad and rice.",
    "Bento sashimi": "A kraft-paper takeaway bento box with compartments: salmon and tuna sashimi, shredded cabbage salad, pickled radish and rice topped with nori.",
    "Bento brochettes": "A kraft-paper takeaway bento box with compartments: Japanese yakitori skewers (chicken meatballs, beef with cheese), shredded cabbage salad, pickled radish and rice topped with nori.",
    "Bento gyoza": "A kraft-paper takeaway bento box with compartments: grilled gyoza dumplings, chicken meatballs, shredded cabbage salad and rice topped with nori.",
}

# Descriptions plus précises que celles de la carte (intérieur / extérieur des rolls)
DESC_OVERRIDE = {
    "D2": "8 uramaki pieces filled with cream cheese and tempura shrimp, topped with overlapping thin slices of green avocado and raw salmon (avocado clearly visible), dusted with red spicy powder and drizzled with spicy mayo",
    "B": "8 crispy california roll pieces coated on the outside with orange crunchy tempura flakes (no sesame seeds), filled with fried salmon and cucumber, drizzled with spicy mayo",
    "G": "8 california roll pieces filled with cooked tuna and avocado, the top drizzled with stripes of dark sweet brown sauce and sesame sauce",
    "C": "about 8 small bite-size square pieces of layered pressed sushi (mille-feuille): alternating layers of sushi rice, raw salmon and raw tuna, each square topped with orange masago roe, with a drizzle of sweet sauce",
    "E2": "4 elongated golden tempura-fried cheese sticks with a few fresh mint leaves",
    "N5": "A bowl of white rice topped with large cubes of seared salmon, glazed and lightly grilled, with a small mix of sautéed vegetables",
    "N7": "Katsudon: a bowl of white rice topped with a sliced breaded pork cutlet simmered together with beaten egg and onion",
    "A22": "8 pieces of 'royal' california roll (avocado inside, each piece topped with a thin slice of raw salmon) and exactly 4 salmon nigiri sushi; 12 pieces in total",
    "A19": "exactly 8 nigiri sushi (2 salmon, 2 tuna, 2 sea bream, 2 shrimp) and 6 classic salmon maki pieces with nori on the outside",
    "A23": "8 pieces of 'royal' california roll (avocado inside, each piece topped with a thin slice of raw salmon) and 6 slices of raw salmon SASHIMI (plain sliced fish without rice) on shredded daikon; plus a separate small bowl of steamed white rice",
    "A5": "6 california roll pieces salmon avocado (sesame outside), 5 nigiri sushi (2 salmon, 1 tuna, 1 sea bream, 1 shrimp), 3 salmon sashimi slices and 3 tuna sashimi slices (plain fish without rice); plus a separate small bowl of steamed white rice",
    "K3": "exactly 6 nigiri sushi: 2 salmon, 2 tuna, 1 sea bream, 1 shrimp",
    "H": "8 grilled uramaki pieces filled with fried surimi and cucumber, topped with torched cream cheese and orange tobiko fish roe",
    "A": "8 rainbow california roll pieces topped alternately with raw salmon, avocado, raw tuna and sea bream slices",
    "M1": "6 pieces of 'salmon roll': small rolls of sushi rice wrapped on the outside with a thin slice of raw salmon (no nori, no sesame), filled with cream cheese",
    "M2": "6 pieces of 'salmon roll': small rolls of sushi rice wrapped on the outside with a thin slice of raw salmon (no nori, no sesame), filled with raw salmon",
    "M3": "6 pieces of 'salmon roll': small rolls of sushi rice wrapped on the outside with a thin slice of raw salmon (no nori, no sesame), filled with cream cheese and avocado",
    "M4": "6 pieces of 'salmon roll': small rolls of sushi rice wrapped on the outside with a thin slice of raw salmon (no nori, no sesame), filled with avocado",
    "M5": "6 pieces of 'salmon roll': small rolls of sushi rice wrapped on the outside with a thin slice of raw salmon (no nori, no sesame), filled with cream cheese and topped with finely chopped chives",
    "A7": "15 slices of assorted sashimi (salmon, tuna, sea bream) on the plate, plus a separate small bowl of steamed white rice clearly visible next to the plate",
    "F": "8 nigiri sushi each covered with a baked, gratinated layer of creamy Japanese mayonnaise, lightly browned on top like a gratin: 4 salmon, 2 sea bream, 1 shrimp, 1 eel; a small dish of spicy sauce beside them",
}

SIDE_NOTES = {
    "Avec soupe miso & salade": "On the side, a small bowl of miso soup and a small bowl of shredded cabbage salad.",
    "Avec soupe, salade & riz": "On the side, a small bowl of miso soup, a small bowl of shredded cabbage salad and a small bowl of white rice.",
    "Avec soupes, salades & riz": "On the side, small bowls of miso soup, shredded cabbage salad and white rice for each guest.",
}

GROUP_CONTEXT = {
    "Sashimi": "Slices of raw fish sashimi",
    "Sushi": "Nigiri sushi",
    "California": "California maki rolls (rice on the outside, sesame seeds), cut pieces",
    "Temaki": "Temaki hand rolls (cone-shaped nori)",
    "Maki": "Classic maki rolls (nori on the outside), cut pieces",
    "Saumon roll & printemps": "Rolls",
    "Neige roll": "'Neige' rolls (snow-white rice rolls without nori), cut pieces",
    "Yakitori": "Japanese yakitori skewers",
}


def load_menu():
    txt = MENU_JS.read_text(encoding="utf-8")
    data = txt[txt.index("["): txt.rindex("]") + 1]
    return json.loads(data)


def slug(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def dish_list():
    out = []
    for g in load_menu():
        for sec in g["sections"]:
            for it in sec["items"]:
                key = slug(f"{it.get('c') or ''} {it['n']}")
                out.append(dict(group=g["id"], section=sec.get("title") or g["title"], note=sec.get("note", ""), key=key, **it))
    return out


def build_prompt(d):
    name, desc = d["n"], d.get("d", "")
    if name in SPECIAL:
        subject = SPECIAL[name]
    else:
        ctx = GROUP_CONTEXT.get(d["section"], "")
        parts = [f"Dish name (French menu): \"{name}\"."]
        if ctx:
            parts.append(f"Category: {ctx}.")
        if d.get("c") in DESC_OVERRIDE:
            desc = DESC_OVERRIDE[d["c"]]
        if d["section"] == "Plateaux":
            parts.append("Everything is presented on a traditional wooden Japanese sushi boat platter (bateau en bois), not on a plate.")
        if desc:
            parts.append(f"The plate must show exactly these components, with these piece counts (French description): {desc}.")
        parts.append("Every listed component must be clearly visible and recognisable; do not add other dishes.")
        side = SIDE_NOTES.get(d["note"])
        if side:
            parts.append(side)
        subject = " ".join(parts)
    return f"{STYLE}\n\n{subject}"


def api_key():
    k = os.environ.get("OPENAI_API_KEY")
    if not k:
        f = Path.home() / ".config" / "openai" / "key"
        if f.exists():
            k = f.read_text().strip()
    if not k:
        sys.exit("Aucune clé : définir OPENAI_API_KEY ou créer ~/.config/openai/key")
    return k


def generate(d, args, key):
    body = {
        "model": args.model,
        "prompt": build_prompt(d),
        "size": args.size,
        "quality": args.quality,
        "n": 1,
        "output_format": "webp",
        "output_compression": 82,
    }
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                res = json.load(r)
            (OUT / f"{d['key']}.webp").write_bytes(base64.b64decode(res["data"][0]["b64_json"]))
            return d["key"], "ok"
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:300]
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(15 * (attempt + 1))
                continue
            return d["key"], f"HTTP {e.code}: {msg}"
        except Exception as e:  # réseau
            if attempt < 3:
                time.sleep(10)
                continue
            return d["key"], f"erreur: {e}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="gpt-image-1")
    ap.add_argument("--quality", default="medium", choices=["low", "medium", "high"])
    ap.add_argument("--size", default="1536x1024")
    ap.add_argument("--only", nargs="*", help="codes ou slugs à générer")
    ap.add_argument("--limit", type=int)
    ap.add_argument("--force", action="store_true", help="régénère même si l'image existe")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--list", action="store_true")
    args = ap.parse_args()

    dishes = dish_list()
    if args.only:
        want = {w.lower() for w in args.only}
        dishes = [d for d in dishes if (d.get("c") or "").lower() in want or d["key"] in want]
    if args.list:
        for d in dishes:
            print(f"--- {d['key']}\n{build_prompt(d).split(chr(10)+chr(10))[1]}\n")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    # Photos faites à partir de vraies photos (voir README, Crédits photos) : jamais écrasées.
    KEEP = {"coca-cola", "coca-cola-zero", "orangina", "ice-tea", "asahi-tsingtao-33-cl"}
    todo = [d for d in dishes if d["key"] not in KEEP and (args.force or not (OUT / f"{d['key']}.webp").exists())]
    if args.limit:
        todo = todo[: args.limit]
    print(f"{len(todo)} image(s) à générer ({args.model}, {args.quality}, {args.size})")
    key = api_key()
    fails = 0
    with cf.ThreadPoolExecutor(args.workers) as ex:
        for k, status in ex.map(lambda d: generate(d, args, key), todo):
            print(f"{'✓' if status == 'ok' else '✗'} {k} {'' if status == 'ok' else status}", flush=True)
            fails += status != "ok"
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
