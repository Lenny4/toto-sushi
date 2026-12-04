#!/usr/bin/env python3
"""Génère une page par langue (/en/, /zh/, /ja/…) à partir d'index.html (la page française).

Chaque page a son <html lang>, son titre, sa description, ses textes d'interface déjà traduits
et les balises hreflang / Open Graph : Google indexe ainsi chaque langue séparément, et un lien
partagé affiche un aperçu dans la bonne langue. La carte elle-même est remplie par js/main.js.

À relancer après toute modification d'index.html ou des traductions :
    python3 tools/build_pages.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://lenny4.github.io/toto-sushi/"
LANGS = ["fr", "en", "zh", "ja", "ko", "es", "it", "de"]
HTML_LANG = {"zh": "zh-Hans"}
OG_LOCALE = {"fr": "fr_FR", "en": "en_GB", "zh": "zh_CN", "ja": "ja_JP", "ko": "ko_KR", "es": "es_ES", "it": "it_IT", "de": "de_DE"}
OG_IMAGE = SITE + "img/og/toto-sushi.jpg"

url = lambda l: SITE if l == "fr" else f"{SITE}{l}/"
attr = lambda s: html.escape(s, quote=True)


def load_menu():
    t = (ROOT / "js/menu.js").read_text(encoding="utf-8")
    return json.loads(t[t.index("["):t.rindex("]") + 1])


def menu_ld(lang, menu, tr):
    """La carte au format schema.org (Menu → sections → plats + prix) : Google lit les plats sans exécuter le JavaScript."""
    m = tr.get("menu", {}) if lang != "fr" else {}
    sections = []
    for g in menu:
        gname = m.get("g", {}).get(g["id"]) or g["title"]
        subs = []
        for n, sec in enumerate(g["sections"]):
            items = []
            for it in sec["items"]:
                t = m.get("i", {}).get(it["i"], {})
                name = t.get("n") or it["n"]
                item = {"@type": "MenuItem", "name": f'{it["c"]} · {name}' if it.get("c") and it["c"] not in name else name,
                        "description": t.get("t") or it.get("t") or it.get("d") or "",
                        "image": f'{SITE}img/menu/sm/{it["i"]}.webp',
                        "offers": {"@type": "Offer", "price": f'{it["p"]:.2f}', "priceCurrency": "EUR"}}
                if it["i"] in VEGGIE:
                    item["suitableForDiet"] = "https://schema.org/VegetarianDiet"
                items.append(item)
            title = (m.get("s", {}).get(f'{g["id"]}/{n}', {}).get("title")) or sec.get("title")
            subs.append({"@type": "MenuSection", "name": title or gname, "hasMenuItem": items})
        sections.append({"@type": "MenuSection", "name": gname, "hasMenuSection": subs} if len(subs) > 1 else {**subs[0], "name": gname})
    ld = {"@context": "https://schema.org", "@type": "Menu", "@id": url(lang) + "#carte", "name": "Toto Sushi", "url": url(lang),
          "inLanguage": HTML_LANG.get(lang, lang), "hasMenuSection": sections}
    return '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"


def veggie_keys():
    t = (ROOT / "js/search.js").read_text(encoding="utf-8")
    block = re.search(r"vegetarien: \[(.*?)\]", t).group(1)
    return set(re.findall(r'"([^"]+)"', block))


VEGGIE = veggie_keys()


def seo_block(lang, ui, ld=""):
    alts = "\n".join(f'  <link rel="alternate" hreflang="{HTML_LANG.get(l, l)}" href="{url(l)}" />' for l in LANGS)
    others = "\n".join(f'  <meta property="og:locale:alternate" content="{OG_LOCALE[l]}" />' for l in LANGS if l != lang)
    return f"""<!-- seo (généré par tools/build_pages.py) -->
  <link rel="canonical" href="{url(lang)}" />
{alts}
  <link rel="alternate" hreflang="x-default" href="{SITE}" />
  <meta property="og:type" content="restaurant" />
  <meta property="og:site_name" content="Toto Sushi" />
  <meta property="og:title" content="{attr(ui['title'])}" />
  <meta property="og:description" content="{attr(ui['metaDesc'])}" />
  <meta property="og:url" content="{url(lang)}" />
  <meta property="og:image" content="{OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Toto Sushi" />
  <meta property="og:locale" content="{OG_LOCALE[lang]}" />
{others}
  <meta name="twitter:card" content="summary_large_image" />
  {ld}
  <!-- /seo -->"""


def with_seo(page, lang, ui, ld=""):
    block = seo_block(lang, ui, ld)
    if "<!-- seo" in page:
        return re.sub(r"<!-- seo.*?<!-- /seo -->", lambda _: block, page, flags=re.S)
    return page.replace("  <link rel=\"stylesheet\" href=\"css/style.css\" />", f"  <link rel=\"stylesheet\" href=\"css/style.css\" />\n  {block}", 1)


def translate(page, lang, ui):
    page = re.sub(r'<html lang="[^"]*"[^>]*>', f'<html lang="{HTML_LANG.get(lang, lang)}" data-page-lang="{lang}">', page, 1)
    page = re.sub(r"<title>.*?</title>", f"<title>{html.escape(ui['title'])}</title>", page, 1)
    page = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + attr(ui["metaDesc"]), page, 1)

    # Textes : <x data-i18n="key" …>texte<
    def text(m):
        k = m.group(2)
        return m.group(1) + html.escape(ui[k], quote=False) + "<" if k in ui and "{" not in ui[k] else m.group(0)
    page = re.sub(r'(<[^>]*\sdata-i18n="(\w+)"[^>]*>)[^<]*<', text, page)

    # Attributs : data-i18n-attr="attr:key,attr:key"
    def attrs(m):
        tag = m.group(0)
        spec = re.search(r'data-i18n-attr="([^"]*)"', tag).group(1)
        for pair in spec.split(","):
            a, k = pair.split(":")
            if k in ui:
                tag = re.sub(rf'(\s{a}=")[^"]*"', lambda x: x.group(1) + attr(ui[k]) + '"', tag, 1)
        return tag
    page = re.sub(r'<[^>]*\sdata-i18n-attr="[^"]*"[^>]*>', attrs, page)

    # Chemins relatifs → un niveau au-dessus
    page = re.sub(r'(\s(?:src|href)=")(?=(?:css|js|img|fonts)/|manifest\.webmanifest)', r"\1../", page)
    page = re.sub(r'(\s(?:srcset|imagesrcset)=")([^"]*)', lambda m: m.group(1) + re.sub(r"(^|,\s*)(img/)", r"\1../\2", m.group(2)), page)
    return page


def main():
    src = (ROOT / "index.html").read_text()
    trs = {l: json.loads((ROOT / f"js/i18n/{l}.json").read_text()) for l in LANGS}
    uis = {l: trs[l]["ui"] for l in LANGS}
    menu = load_menu()
    src = with_seo(src, "fr", uis["fr"], menu_ld("fr", menu, trs["fr"]))
    (ROOT / "index.html").write_text(src)
    for l in LANGS[1:]:
        out = ROOT / l / "index.html"
        out.parent.mkdir(exist_ok=True)
        out.write_text(with_seo(translate(src, l, uis[l]), l, uis[l], menu_ld(l, menu, trs[l])))

    # Plan du site pour Google
    entries = "\n".join(
        "  <url><loc>{}</loc>\n{}\n  </url>".format(
            url(l), "\n".join(f'    <xhtml:link rel="alternate" hreflang="{HTML_LANG.get(o, o)}" href="{url(o)}"/>' for o in LANGS)
        )
        for l in LANGS
    )
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        f'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{entries}\n</urlset>\n'
    )
    print("pages :", ", ".join(f"/{l}/" for l in LANGS[1:]), "+ sitemap.xml")


if __name__ == "__main__":
    main()
