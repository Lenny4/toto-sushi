#!/usr/bin/env python3
"""Crée les miniatures 640 px (img/menu/sm) et 360 px (img/menu/xs) et relie chaque plat de js/menu.js à sa photo générée."""
import json, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_photos import MENU_JS, OUT, dish_list, load_menu, slug  # noqa: E402

SM = OUT / "sm"
SM.mkdir(parents=True, exist_ok=True)
XS = OUT / "xs"  # 360 px : cartes sur mobile
XS.mkdir(parents=True, exist_ok=True)

made = 0
for f in sorted(OUT.glob("*.webp")):
    t = SM / f.name
    if t.exists() and t.stat().st_mtime >= f.stat().st_mtime:
        continue
    im = Image.open(f).convert("RGB")
    im.thumbnail((640, 640))
    im.save(t, "WEBP", quality=78, method=6)
    im.thumbnail((360, 360))
    im.save(XS / f.name, "WEBP", quality=74, method=6)
    made += 1

menu = load_menu()
missing = []
for g in menu:
    for sec in g["sections"]:
        for it in sec["items"]:
            key = slug(f"{it.get('c') or ''} {it['n']}")
            if (OUT / f"{key}.webp").exists():
                it["i"] = key
            else:
                it.pop("i", None)
                missing.append(key)

txt = MENU_JS.read_text(encoding="utf-8")
head = txt[: txt.index("export const MENU")]
head = head.replace("i = photo (Wix)", "i = photo (img/menu/<i>.webp)")
MENU_JS.write_text(head + "export const MENU = " + json.dumps(menu, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print(f"{made} miniature(s) créée(s), {len(missing)} plat(s) sans photo{': ' + ', '.join(missing) if missing else ''}")
