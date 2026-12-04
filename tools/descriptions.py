#!/usr/bin/env python3
"""Textes affichés sur la fiche de chaque plat (champ "t" de js/menu.js).

Le champ "d" reste la composition officielle de la carte (utilisée pour générer les photos).
Clé : code du plat, ou nom quand il n'y a pas de code. Lancer ce script pour réécrire js/menu.js.
"""
import json
from pathlib import Path

MENU_JS = Path(__file__).resolve().parent.parent / "js" / "menu.js"

T = {
    # Spécial rolls
    "D2": "8 pièces généreuses : cœur de crevette tempura et cream cheese, coiffées de saumon et d'avocat, relevées de mayo épicée et d'une pointe de piment.",
    "B": "8 pièces à l'enrobage doré et croustillant, garnies de saumon frit et de concombre, avec un filet de mayo épicée.",
    "D": "8 pièces garnies de crevette tempura et de concombre, enveloppées d'avocat fondant et nappées de sauce sucrée.",
    "A": "8 pièces arc-en-ciel : chaque california est coiffée tour à tour de saumon, d'avocat, de thon et de daurade.",
    "G": "8 pièces frites et dorées, garnies de thon cuit et d'avocat, nappées de sauce sésame et de sauce sucrée.",
    "H": "8 pièces gratinées : surimi frit et concombre à l'intérieur, cream cheese doré au chalumeau et œufs de poisson tobiko sur le dessus.",
    "I": "5 grosses tranches à la nori grillée, garnies de saumon, crevette tempura, avocat, radis et concombre.",
    # Entrées
    "E1": "4 crevettes en tempura, dans une panure légère et croustillante.",
    "E2": "4 bâtonnets de fromage en tempura, croustillants dehors, fondants dedans.",
    "NP": "4 nems dorés et croustillants, farcis au poulet.",
    "V4": "6 raviolis japonais au poulet, saisis à la poêle pour une base grillée et croustillante.",
    "V3": "6 gyoza grillés, reliés par une fine dentelle croustillante : le « flocon de neige ».",
    "NC": "4 nems dorés et croustillants, farcis à la crevette.",
    "E3": "Fèves de soja dans leur cosse, cuites à la vapeur et légèrement salées, à grignoter du bout des doigts.",
    "E4": "Algues wakame marinées et parsemées de sésame, fraîches et croquantes.",
    "E5": "Salade verte croquante, dés de saumon cru et avocat.",
    "E6": "Riz sauté au wok façon cantonaise, parfumé au curry : œuf, jambon et petits pois.",
    "E7": "Riz sauté au wok façon cantonaise : œuf, jambon et petits pois.",
    "Soupe miso": "Bouillon miso au tofu, aux algues wakame et à la ciboule.",
    "Salade de chou": "Chou blanc finement émincé et carotte, assaisonnement léger.",
    "Riz nature": "Un bol de riz japonais blanc, cuit à la vapeur.",
    "Riz vinaigré": "Un bol de riz à sushi vinaigré, parsemé de sésame.",
    "Petit chirashi": "Un petit bol de riz vinaigré garni de tartare de saumon et d'avocat, parsemé de sésame.",
    # Menus maki
    "A6": "18 pièces : 6 maki saumon, 6 maki thon et 6 california saumon avocat. Le trio classique.",
    "A15": "20 pièces : 6 printemps saumon avocat en feuille de riz, 6 saumon roll et 8 california croustillants.",
    "A12": "18 california : 6 saumon avocat, 6 thon cuit avocat et 6 poulet avocat.",
    "A13": "16 california croustillants : 8 saumon avocat et 8 saumon avocat à l'oignon frit.",
    "Menu végétarien": "18 pièces sans poisson ni viande : 6 california avocat cheese, 6 maki avocat et 6 maki concombre.",
    "E": "12 pièces grillées, garnies de saumon, thon cuit, avocat et surimi, nappées de mayo japonaise et d'une touche de confiture de fraise.",
    "A16": "12 pièces : 6 saumon roll à la ciboulette et 6 rolls enroulés dans l'omelette, au cheese et à l'avocat.",
    "C": "Petits carrés de mille-feuilles : couches de riz, saumon et thon, coiffées d'œufs de poisson masago.",
    "K20": "16 pièces : 8 dragon roll avocat saumon et 8 grands maki royal au cheese.",
    # Menus sushi & sashimi
    "A1": "8 sushi saumon, de belles tranches posées sur leur riz vinaigré.",
    "A22": "12 pièces : 8 royal saumon avocat, coiffés d'une tranche de saumon, et 4 sushi saumon.",
    "A19": "8 sushi assortis (saumon, thon, daurade, crevette) et 6 maki saumon.",
    "A23": "8 royal saumon avocat et 6 sashimi de saumon, avec un bol de riz.",
    "A5": "6 california saumon avocat, 5 sushi assortis, 3 sashimi saumon et 3 sashimi thon, avec un bol de riz.",
    "A7": "15 sashimi assortis (saumon, thon, daurade) ou tout saumon, avec un bol de riz.",
    "A8": "20 sashimi assortis : saumon, thon, daurade, maquereau et crevette, avec du riz.",
    "F": "8 sushi gratinés à la mayo japonaise, dorés en surface : 4 saumon, 2 daurade, 1 crevette, 1 anguille. Sauce épicée au choix.",
    # Menus mixtes
    "G1": "6 california saumon avocat et 2 sushi saumon.",
    "G2": "6 maki saumon, 3 sushi saumon et 3 sashimi saumon.",
    "G3": "6 sushi : 2 thon, 2 saumon, 2 daurade.",
    "G4": "5 brochettes grillées : boulette de poulet, poulet, aile de poulet, bœuf et bœuf au fromage.",
    "K1": "8 royal saumon avocat, chaque pièce coiffée d'une tranche de saumon.",
    "K2": "6 printemps saumon avocat, roulés dans une feuille de riz avec de la salade croquante.",
    "K3": "6 sushi assortis (saumon, thon, daurade, crevette) ou tout saumon.",
    "K4": "6 california saumon avocat, roulés dans le sésame.",
    "K5": "9 belles tranches de sashimi de saumon.",
    "K6": "6 maki saumon, 3 sashimi saumon et 3 sushi saumon : le saumon sous toutes ses formes.",
    # Menus brochettes
    "B1": "5 brochettes grillées : boulette de poulet, poulet, aile de poulet, bœuf et bœuf au fromage.",
    "B2": "6 brochettes de bœuf roulé autour d'un cœur de fromage fondant.",
    "B4": "7 brochettes grillées : 2 boulettes de poulet, 1 poulet, 1 aile de poulet, 1 bœuf et 2 bœuf au fromage.",
    "B5": "6 brochettes grillées : 3 bœuf au fromage et 3 saumon.",
    # Chirashi & donburi
    "N3": "Un bol de riz garni de 12 sashimi (saumon, thon, daurade), d'un sushi d'anguille grillée et d'un sushi de crevette grillée.",
    "C1": "Une rosace de tranches de saumon sur un lit de riz vinaigré.",
    "C3": "Tartare de saumon et avocat, dressé sur un riz vinaigré.",
    "C4": "Thon cuit et avocat sur un riz vinaigré, avec une sauce sésame.",
    "N7": "Porc pané et œuf brouillé fondant sur un bol de riz, façon katsudon.",
    "N1": "Côtelette de porc panée et croustillante, avec salade verte et riz.",
    "N2": "Anguille grillée et laquée sur un lit d'œuf et d'oignon, avec du riz.",
    "N6": "Bœuf émincé sur un lit d'œuf et d'oignon, avec du riz.",
    "C6": "Poulet pané nappé de sauce aigre-douce sur un lit de riz. Existe aussi en sauce chili.",
    "C5": "Poulet pané sur un lit d'œuf et d'oignon, avec du riz.",
    "N5": "Gros cubes de saumon grillé sur un bol de riz, avec un mélange de légumes.",
    "F2": "Saumon mi-cuit, sauce maison et mayo japonaise, avec du riz et des légumes.",
    "07": "18 fines tranches de saumon cru disposées en rosace, avec soupe, salade et riz.",
    "08": "Tartare de saumon relevé d'une sauce spéciale, avec soupe, salade et riz.",
    # Bowls & nouilles
    "Poke bowl": "Bol de riz garni au choix de saumon, crevette tempura ou tofu frit, avec avocat et crudités. Servi avec une soupe ou une canette.",
    "Bo bun": "Vermicelles de riz, crudités et cacahuètes, garnis au choix de bœuf, crevettes ou poulet. Servi avec une soupe ou une canette.",
    "06": "Bouillon chaud aux nouilles et au bœuf émincé, avec des légumes et une salade de chou.",
    "05": "Nouilles udon sautées aux légumes, garnies de crevettes frites.",
    # Sashimi
    "SA1": "10 tranches de saumon cru.",
    "SA2": "10 tranches de thon cru.",
    "SA3": "10 tranches de daurade, chair blanche et délicate.",
    "SA4": "10 tranches de maquereau à la peau argentée.",
    "SA5": "12 sashimi assortis : saumon, thon et daurade.",
    # Sushi
    "S1": "2 sushi saumon sur leur riz vinaigré.",
    "S2": "2 sushi thon sur leur riz vinaigré.",
    "S3": "2 sushi daurade sur leur riz vinaigré.",
    "S4": "2 sushi crevette sur leur riz vinaigré.",
    "S6": "2 sushi d'anguille grillée, laquée à la sauce sucrée.",
    "S7": "2 sushi à l'avocat, tenus par une bande de nori.",
    # California
    "M21": "6 california saumon avocat, roulés dans le sésame.",
    "M22": "6 california thon avocat, roulés dans le sésame.",
    "M23": "6 california concombre avocat, roulés dans le sésame.",
    "M24": "6 california avocat et cream cheese, roulés dans le sésame.",
    "M25": "6 california crevette tempura et avocat.",
    "M26": "6 california crevette et avocat, roulés dans le sésame.",
    "M27": "6 california croustillants saumon avocat.",
    "M28": "California thon cuit et avocat, roulés dans le sésame.",
    "M29": "6 california royal saumon avocat.",
    "M30": "6 california poulet avocat, roulés dans le sésame.",
    # Temaki
    "T1": "2 cornets de nori garnis de riz, de saumon et d'avocat.",
    "T2": "2 cornets de nori garnis de riz, de thon et d'avocat.",
    "T3": "2 cornets de nori garnis de riz, de crevette et d'avocat.",
    "T4": "2 cornets de nori garnis de riz, de concombre et d'avocat.",
    # Maki
    "M33": "6 maki saumon, roulés dans la feuille de nori.",
    "M34": "6 maki thon, roulés dans la feuille de nori.",
    "M35": "6 maki à l'anguille grillée.",
    "M36": "6 maki au choix : saumon cheese ou saumon avocat.",
    "M37": "6 maki au radis jaune mariné, doux et croquant.",
    "M38": "6 maki au thon cuit.",
    "M39": "6 maki au cream cheese.",
    "M40": "6 maki au concombre, frais et croquants.",
    "M41": "6 maki à l'avocat.",
    # Saumon roll & printemps
    "M6": "6 rouleaux de printemps en feuille de riz : saumon, avocat et salade croquante.",
    "M7": "6 rouleaux de printemps en feuille de riz : thon, avocat et salade croquante.",
    "M8": "6 rouleaux de printemps en feuille de riz : thon cuit, avocat et salade croquante.",
    "M10": "6 rouleaux de printemps en feuille de riz : concombre, avocat et salade croquante.",
    "M11": "6 rouleaux de printemps en feuille de riz : avocat, cream cheese et salade croquante.",
    "M12": "6 rouleaux de printemps en feuille de riz : crevette tempura, avocat et salade croquante.",
    "M1": "6 pièces enroulées dans une tranche de saumon, avec un cœur de cream cheese.",
    "M2": "Rolls enroulés dans une tranche de saumon, avec un cœur de saumon.",
    "M3": "Rolls enroulés dans une tranche de saumon, avec un cœur de cream cheese et d'avocat.",
    "M4": "Rolls enroulés dans une tranche de saumon, avec un cœur d'avocat.",
    "M5": "Rolls enroulés dans une tranche de saumon, cœur de cream cheese, parsemés de ciboulette.",
    # Neige roll
    "M13": "6 rolls tout blancs, sans nori, garnis de saumon.",
    "M14": "6 rolls tout blancs, sans nori, garnis de saumon et de cream cheese.",
    "M15": "6 rolls tout blancs, sans nori, garnis de cream cheese.",
    "M16": "6 rolls tout blancs, sans nori, garnis d'avocat.",
    # Yakitori
    "Y1": "2 brochettes de boulettes de poulet grillées et laquées.",
    "Y2": "2 brochettes de poulet grillé et laqué.",
    "Y3": "2 brochettes d'ailes de poulet grillées et laquées.",
    "Y4": "2 brochettes de bœuf grillé et laqué.",
    "Y5": "3 brochettes de bœuf roulé autour d'un cœur de fromage fondant.",
    "Y6": "2 brochettes de saumon grillé.",
    "Y7": "2 brochettes de courgette grillée.",
    "Y8": "2 brochettes de thon grillé.",
    # À partager
    "Box à partager": "Pour 2, dans un bateau en bois : 12 sashimi et 8 sushi variés, 4 futomaki, 4 maki saumon et 4 maki thon.",
    "Box Sakura": "Pour 3, dans un bateau en bois : 10 sashimi et 10 sushi variés, et 24 maki (croustillant saumon avocat, california tempura crevette avocat, royal saumon avocat, printemps saumon avocat).",
    "Box duo": "Pour 2, dans un bateau en bois : 12 sashimi et 8 sushi assortis, 8 california saumon avocat, 4 maki saumon et 4 maki thon.",
    "Bento sushi": "Coffret à emporter : sushi saumon, california, edamame, salade de chou et riz.",
    "Bento sashimi": "Coffret à emporter : sashimi saumon et thon, salade de chou, radis mariné et riz.",
    "Bento brochettes": "Coffret à emporter : brochettes yakitori, salade de chou, radis mariné et riz.",
    "Bento gyoza": "Coffret à emporter : gyoza grillés, boulettes de poulet, salade de chou et riz.",
    # Desserts & boissons
    "D4": "Litchis au sirop léger, servis bien frais.",
    "D6": "Boules de riz gluant cuites à la vapeur, roulées dans la noix de coco.",
    "D5": "Nougat chinois au sésame, croquant.",
    "Coca-Cola": "Canette bien fraîche.",
    "Coca-Cola zéro": "Canette bien fraîche, sans sucres.",
    "Orangina": "La petite bouteille ronde, bien fraîche.",
    "Ice tea": "Canette de Fuze Tea à la pêche, bien fraîche.",
    "Jus de fruits": "Un verre de jus de fruits bien frais.",
    "Asahi / Tsingtao 33 cl": "Au choix : Asahi Super Dry, la blonde japonaise, ou Tsingtao, la blonde chinoise. Bouteille de 33 cl bien fraîche.",
}

if __name__ == "__main__":
    txt = MENU_JS.read_text(encoding="utf-8")
    head = txt[: txt.index("export const MENU")]
    menu = json.loads(txt[txt.index("["): txt.rindex("]") + 1])
    missing, used = [], set()
    for g in menu:
        for s in g["sections"]:
            for it in s["items"]:
                k = it.get("c") or it["n"]
                if k in T:
                    it["t"] = T[k]; used.add(k)
                else:
                    missing.append(k)
    MENU_JS.write_text(head + "export const MENU = " + json.dumps(menu, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"{len(used)} texte(s) appliqué(s)", "manquants:", missing, "inutilisés:", sorted(set(T) - used))
