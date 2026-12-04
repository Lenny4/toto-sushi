# Toto Sushi — refonte du site

Proposition de refonte moderne du site de **Toto Sushi**, restaurant japonais au 151 rue de Charenton, Paris 12e (site actuel : https://www.totosushi.com/).

**🌐 Voir le site : https://lenny4.github.io/toto-sushi/**

## Contenu
- Hero avec badge « Ouvert / Fermé » calculé en temps réel (heure de Paris)
- Signatures de la maison
- Carte complète et interactive : onglets par catégorie, recherche sans accents, filtres végétarien / signatures
- Présentation, points forts relevés dans les avis, infos pratiques (horaires avec le jour courant mis en avant, carte Google Maps)
- Liens vers la commande en ligne, Instagram et TikTok, bouton d'appel flottant sur mobile
- Responsive, accessible (navigation clavier, `prefers-reduced-motion`), données structurées schema.org `Restaurant` pour le SEO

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
