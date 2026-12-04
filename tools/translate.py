#!/usr/bin/env python3
"""Traduit l'interface et la carte (js/menu.js + js/i18n/fr.json) dans les autres langues.

Écrit js/i18n/<lang>.json : {"ui": {...}, "menu": {"g": {id: titre}, "s": {"id/n": {"title", "note"}}, "i": {clé: {"n", "t"}}}}
Usage : OPENAI_API_KEY=... python3 tools/translate.py [en zh ...]
"""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = {
    "en": "English",
    "zh": "Simplified Chinese (zh-Hans, as used by Chinese tourists in Paris)",
    "ja": "Japanese",
    "ko": "Korean",
    "es": "Spanish (Spain)",
    "it": "Italian",
    "de": "German",
}
MODEL = "gpt-5.5"


def source():
    t = (ROOT / "js/menu.js").read_text(encoding="utf-8")
    menu = json.loads(t[t.index("["): t.rindex("]") + 1])
    g, s, i = {}, {}, {}
    for grp in menu:
        g[grp["id"]] = grp["title"]
        for n, sec in enumerate(grp["sections"]):
            if sec.get("title") or sec.get("note"):
                s[f"{grp['id']}/{n}"] = {"title": sec.get("title") or "", "note": sec.get("note") or ""}
            for it in sec["items"]:
                i[it["i"]] = {"n": it["n"], "t": it.get("t") or it.get("d") or ""}
    ui = json.loads((ROOT / "js/i18n/fr.json").read_text(encoding="utf-8"))["ui"]
    return {"ui": ui, "menu": {"g": g, "s": s, "i": i}}


RULES = """You translate the website of Toto Sushi, a Japanese restaurant in Paris, from French into {lang}.
Return the SAME JSON structure with the SAME keys, only the string values translated.
Rules:
- Natural, appetizing, concise restaurant-menu style in {lang}; keep the meaning exactly (piece counts, ingredients, choices). Never add ingredients or claims.
- Keep dish codes (A6, K3, M21…), brand names (Coca-Cola, Orangina, Fuze Tea, Asahi Super Dry, Tsingtao, Google Maps), phone numbers, the street address "151 rue de Charenton", "Reuilly–Diderot" and "Gare de Lyon" unchanged (you may add the local word for metro/station).
- Use the usual names of Japanese dishes in {lang} (e.g. sushi, sashimi, maki, temaki, california roll, gyoza, edamame, donburi, chirashi, yakitori, katsudon, tonkatsu, udon, miso soup). In Japanese use the normal Japanese names (寿司, 刺身, 巻き寿司, 手巻き, 餃子, 枝豆, 丼, ちらし, 焼き鳥, 味噌汁…); in Chinese use the usual Chinese names (寿司, 刺身, 卷寿司, 手卷, 煎饺, 毛豆, 盖饭, 散寿司, 烤串, 味噌汤…).
- "Menu A6" style names are set meals: translate "Menu" as the local word for a set menu (Set, 套餐, セット, 세트, Menú, Menù, Menü) and keep the code.
- "langName" = the language's own name written in that language (English, 中文, 日本語, 한국어, Español, Italiano, Deutsch). "langLabel" = the word for "Language".
- Keep placeholders like {{phone}}, {{online}}, {{h}} exactly.
- Hours "slots16"/"slots0": write the times the way locals write them (24-hour clock is fine, e.g. 12:00–15:00).
- "introAddress": keep "151 rue de Charenton" and write the district naturally (e.g. "Paris 12th", "巴黎12区", "パリ12区").
- "title" and "metaDesc": SEO-friendly, keep the phone number.
Output only the JSON."""


def translate(code, src, key):
    body = {
        "model": MODEL,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": RULES.format(lang=LANGS[code])},
            {"role": "user", "content": json.dumps(src, ensure_ascii=False)},
        ],
    }
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        out = json.loads(json.loads(r.read())["choices"][0]["message"]["content"])
    # contrôle : mêmes clés partout
    for part in ("ui",):
        miss = set(src[part]) - set(out.get(part, {}))
        assert not miss, f"{code}: ui manquant {miss}"
    for part in ("g", "s", "i"):
        miss = set(src["menu"][part]) - set(out["menu"].get(part, {}))
        assert not miss, f"{code}: menu.{part} manquant {sorted(miss)[:5]}"
    (ROOT / f"js/i18n/{code}.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return code


if __name__ == "__main__":
    key = os.environ["OPENAI_API_KEY"]
    codes = sys.argv[1:] or list(LANGS)
    src = source()
    with ThreadPoolExecutor(len(codes)) as ex:
        for f in [ex.submit(translate, c, src, key) for c in codes]:
            try:
                print("✓", f.result())
            except Exception as e:
                print("✗", e)
