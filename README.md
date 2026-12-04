# Toto Sushi — refonte du site

Proposition de refonte moderne du site de **Toto Sushi**, restaurant japonais au 151 rue de Charenton, Paris 12e (site actuel : https://www.totosushi.com/).

**🌐 Voir le site : https://lenny4.github.io/toto-sushi/**

## Contenu
- Hero plein écran avec la photo des plats et le vrai logo, badge « Ouvert / Fermé » en temps réel (heure de Paris)
- Carrousel des signatures en grandes photos
- Carte complète (145 plats, 9 catégories) en cartes photo, avec recherche ; un clic ouvre la fiche du plat
- Galerie « Fait maison » (terrasse, découpe, riz, cuisson)
- Infos pratiques en 3 tuiles et plan Google Maps
- Responsive, accessible, données structurées schema.org `Restaurant`

Photos, logo et carte proviennent du site actuel du restaurant. Il s'agit d'un concept de refonte non officiel.

## Stack
HTML, CSS et JavaScript (modules ES), sans dépendance ni build.

```
index.html
css/style.css
js/menu.js   ← la carte (modifier ici les plats et les prix)
js/main.js
```

## Lancer en local
```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Déploiement
Déployé automatiquement sur GitHub Pages à chaque push sur `main` : https://lenny4.github.io/toto-sushi/
