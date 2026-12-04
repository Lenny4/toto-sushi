# Toto Sushi — refonte du site

Proposition de refonte moderne du site de **Toto Sushi**, restaurant japonais au 151 rue de Charenton, Paris 12e (site actuel : https://www.totosushi.com/).

**🌐 Voir le site : https://lenny4.github.io/toto-sushi/**

## Contenu
Site pensé pour le mobile et centré sur la carte : les visiteurs viennent voir les plats puis appellent pour commander.
- En-tête compact avec logo, statut « Ouvert / Fermé » en temps réel (heure de Paris) et numéro de téléphone
- Carte complète (145 plats) sur une seule page, catégories collantes qui suivent le défilement, recherche
- Fiche plat en panneau glissant (mobile) ou fenêtre (ordinateur) avec bouton « Commander » qui lance l'appel
- Barre d'actions toujours visible sur mobile : Appeler, Commander en ligne, Google Maps
- Commande en ligne : renvoie pour l'instant vers le module Wix du site actuel (`ORDER_URL` en haut de `js/main.js`, à remplacer par la future page de commande)
- Infos pratiques (horaires avec le jour courant, adresse, itinéraire), photos du restaurant, réseaux sociaux
- Données structurées schema.org `Restaurant`

Les photos de la carte sont générées par IA (OpenAI `gpt-image-2.6-sunburst`) à partir de la description de chaque plat, avec un style uniforme (fond noir, assiette noire, vue à 45°). Elles sont non contractuelles. Le logo, les photos de la galerie et la carte proviennent du site actuel du restaurant. Il s'agit d'un concept de refonte non officiel.

### Régénérer les photos
```bash
export OPENAI_API_KEY=...
python3 tools/generate_photos.py --model gpt-image-2.6-sunburst --only A5 D2 --force   # plats choisis
python3 tools/finalize_photos.py                                                        # miniatures + liens dans js/menu.js
```

## Langues

Le site est disponible en 8 langues : français, anglais, chinois (simplifié), japonais, coréen, espagnol, italien et allemand.
La langue est choisie automatiquement d'après le navigateur ; en cas de doute (langue non proposée, français parmi les langues du visiteur, seulement de l'anglais annoncé sur un appareil à l'heure de Paris, comme en navigation privée Chrome), c'est le français. Diagnostic : ajouter `?debuglang` à l'adresse. Le visiteur peut en changer avec le sélecteur à côté de « La carte » ; son choix est mémorisé. On peut aussi forcer une langue dans l'adresse : `?lang=zh`.

Chaque langue a sa propre page, que Google indexe séparément et qui s'affiche dans la bonne langue quand on partage le lien : [/en/](https://lenny4.github.io/toto-sushi/en/), [/zh/](https://lenny4.github.io/toto-sushi/zh/), [/ja/](https://lenny4.github.io/toto-sushi/ja/), [/ko/](https://lenny4.github.io/toto-sushi/ko/), [/es/](https://lenny4.github.io/toto-sushi/es/), [/it/](https://lenny4.github.io/toto-sushi/it/), [/de/](https://lenny4.github.io/toto-sushi/de/). Le français est à la racine. Ces pages, les balises `hreflang`, l'aperçu de lien (Open Graph, image `img/og/toto-sushi.jpg`) et `sitemap.xml` sont générés à partir d'`index.html` :

```sh
python3 tools/build_pages.py
```

- Textes de l'interface en français : `js/i18n/fr.json`.
- Traductions (interface + carte) : `js/i18n/<langue>.json`, générées par `tools/translate.py` à partir du français :

```sh
OPENAI_API_KEY=... python3 tools/translate.py          # toutes les langues
OPENAI_API_KEY=... python3 tools/translate.py zh ja    # seulement certaines
```

Après une modification de la carte (`js/menu.js`, `tools/descriptions.py`) ou de `js/i18n/fr.json`, relancer la traduction, puis `tools/build_pages.py`. Après une modification d'`index.html`, relancer `tools/build_pages.py`.

## Recherche

La recherche de la carte (`js/search.js`) tolère les fautes de frappe (« saumno », « califronia »), les accents, les pluriels, et comprend toutes les langues du site quelle que soit la langue affichée (« salmon », « lachs », « 三文鱼 », « 연어 » trouvent le saumon), ainsi que des synonymes (« veggie », « spicy », « poisson », « ramen »…).
Synonymes et mots-clés (végétarien, épicé) : listes `GROUPS`, `EXPAND` et `TAGS` dans `js/search.js`.

Les résultats sont classés par pertinence : plats dont le nom contient le mot cherché d'abord (« saumon » → sashimi saumon, sushi saumon…), puis les autres (menus qui en contiennent).

Tests (près de 360 recherches réalistes dans 8 langues, avec et sans fautes) :

```sh
node tests/search.test.mjs
```

## Crédits photos

Les photos de la carte sont générées par IA, sauf les boissons Coca-Cola, Coca-Cola Zero, Orangina, Ice tea et bières : elles ont été mises en scène (fond noir, assiette) à partir de ces photos de Wikimedia Commons, pour garder les vrais logos.

- Coca-Cola : « Coca-Cola Trio: Zero Sugar, Original, and Diet Coke », James Larrison, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), [source](https://commons.wikimedia.org/wiki/File:Coca-Cola_Trio-_Zero_Sugar,_Original,_and_Diet_Coke.jpg)
- Coca-Cola Zero : « 2 cans of Coca-Cola Zero Sugar 20220124 », Solomon203, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [source](https://commons.wikimedia.org/wiki/File:2_cans_of_Coca-Cola_Zero_Sugar_20220124.jpg). L'image dérivée `img/menu/coca-cola-zero.webp` est diffusée sous la même licence.
- Orangina : « 025l MW Orangina Original », CF496233, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [source](https://commons.wikimedia.org/wiki/File:025l_MW_Orangina_Original.png)
- Ice tea : « Soguk bir cay », Birbayi1, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [source](https://commons.wikimedia.org/wiki/File:Soguk_bir_cay.jpg). L'image dérivée `img/menu/ice-tea.webp` est diffusée sous la même licence.
- Bières : « AsahiSuperDry.jpg » et « TsingtaoBeer.jpg », Miguel Andrade, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), sources [Asahi](https://commons.wikimedia.org/wiki/File:AsahiSuperDry.jpg) et [Tsingtao](https://commons.wikimedia.org/wiki/File:TsingtaoBeer.jpg)

La photo de la terrasse (`img/lieu/`) vient du site actuel du restaurant.

Les marques citées appartiennent à leurs propriétaires.

## Polices

Les polices (Inter, Cormorant Garamond, Noto Serif JP) sont hébergées sur le site (`fonts/`, déclarées en tête de `css/style.css`) : aucune requête vers Google Fonts, donc pas de transfert de l'adresse IP des visiteurs à Google (RGPD). Noto Serif JP ne contient que les caractères japonais des titres de la carte (champ `jp` de `js/menu.js`, 7 Ko) ; si on en ajoute, retélécharger le sous-ensemble depuis Google Fonts avec le paramètre `text=`.

## Logo, icônes, Google

- Logo et icônes hébergés sur le site (`img/logo.webp`, `img/icons/`), plus rien n'est chargé depuis Wix. `manifest.webmanifest` : « Ajouter à l'écran d'accueil » ouvre le site en plein écran avec l'icône Toto Sushi.
- Chaque page de langue contient la carte complète au format schema.org (`Menu` → sections → plats avec prix, photo, mention végétarienne) : Google lit les plats sans exécuter le JavaScript. Généré par `tools/build_pages.py`.
- Photos des cartes en deux tailles (`img/menu/xs` 360 px pour mobile, `img/menu/sm` 640 px), créées par `tools/finalize_photos.py`.
- Lighthouse (décembre 2026) : performance 95 sur mobile et 100 sur ordinateur ; accessibilité, bonnes pratiques et référencement 100.

## Stack
HTML, CSS et JavaScript (modules ES), sans dépendance ni build.

```
index.html
css/style.css
js/menu.js   ← la carte (modifier ici les plats et les prix)
js/main.js
img/menu/     ← photos des plats (1536 px) et sm/ (640 px)
tools/        ← scripts de génération des photos
```

## Lancer en local
```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Déploiement
Déployé automatiquement sur GitHub Pages à chaque push sur `main` : https://lenny4.github.io/toto-sushi/
