# Ajouter une faction : checklist

Tout ce qui dépend d'une faction, relevé dans le code (décembre 2026). Exemple : une faction `xxx` avec le préfixe `xx`.
**Règle absolue : tout est neuf.** Cadres dessinés pour la faction (jamais recolorés depuis une autre), police Google Font que personne n'utilise encore, curseur, émotes, packs, effets… Aucun alias vers une faction existante.

Après l'ajout, refaire `grep -rn "demons" src server make-cursors.mjs` : chaque liste qui nomme les 6 factions doit aussi nommer la nouvelle.

## 1. Règles et données

- [ ] `src/types.ts` : ajouter `'xxx'` au type `Faction`.
- [ ] `src/factions.ts` : entrée dans `FACTIONS` (id, nom FR/EN, préfixe court, description, couleur, halo, police, accroche).
- [ ] `src/cards/xxx.ts` (+ `xxx2.ts`… par extension) : les cartes, avec `builder('xxx')`. Il faut au moins 20 cartes de base (offertes en 2 exemplaires), des rares, des légendaires, 2 légendes pleine illustration et 1 légende d'or.
- [ ] **Aucune jumelle** : deux cartes d'un même peuple ne peuvent pas avoir exactement les mêmes règles (coût, stats, mots-clés, effets). `node server/test/card-twins.mjs` les refuse ; exception seulement si nom ET illustration sont franchement différents (groupe à ajouter dans `src/cards/jumelles.ts`).
- [ ] **Toutes les métadonnées utiles sur chaque carte**, d'après son illustration : `tags` (métier, espèce), `weapon` pour les créatures de mêlée (`lame`, `hache`, `lance`, `contondant`, `mains`, `crocs`, `griffes` : l'image et le son du coup en dépendent ; un grimoire lancé, c'est `contondant`), `figures` : chaque personnage de l'image, du principal au secondaire, avec son genre ou son espèce (`homme`, `femme`, `enfant`, `animal`, `oiseau`, `insecte`, `reptile`, `poisson`, `plante`, `monstre`, `mort`, `golem`, `objet`) et leur nombre (`n`), `sleeps` si elle dort. Ne jamais compter sur le nom pour deviner ce que montre l'image.
- [ ] `src/cards/index.ts` : importer les cartes, les ajouter à `CARDS_OF`, nom du garde de départ dans `GUARD_NAME`.
- [ ] `src/cards/rarity.ts`, `src/cards/cycle.ts`, `src/cards/legendes.ts` : rareté, Jour/Nuit, légendes de la faction.
- [ ] `src/cards/names-en.ts` : noms anglais de toutes les cartes, jetons compris.
- [ ] `src/heroes.ts` : 3 héros (id `xx_nom`), avec titre et pouvoir FR/EN.
- [ ] Équilibrage : `aicmp.ts`/simulations contre les 6 autres factions ; les IA doivent jouer correctement les nouveaux mots-clés.

## 2. Images (planches Codex + `slice-art.mjs`)

- [ ] Illustrations de toutes les cartes → `art/xxx/`.
- [ ] Cadres de carte DESSINÉS pour la faction (jamais recolorés) : prompts `art/prompts/cadres-med2-*.txt` / `cadres-sort2-*.txt` comme modèle (grille 2×2, marge magenta autour de chaque cadre, AUCUN ornement qui touche le bord, AUCUN médaillon/logement rond), manifeste avec `trim: true`. Puis `cadres-nettoyage.mjs`, `fenetres.mjs`, `cadres-marges.mjs`, et mesurer le bandeau du nom des cadres de plateau dans `PLATE_NAME` (card.ts). Vérifier la planche de contrôle.
- [ ] Cadres de carte : `cadre_xx_creature`, `_rare`, `_leg`, `cadre_xx_sort`, `_rare`, `_leg`, `cadre_xx_plateau`. Puis régler les retraits du cadre dans `src/game/card.ts` / `frame-inset.ts` (vérifier à l'écran).
- [ ] Emblème `embleme_xxx` (liste `ICONS` de `Boot.ts`) et `art/i_embleme_xxx.webp` (règles HTML).
- [ ] Portraits des 3 héros `art/heros/heros_xx_*.png` + cadre `cadre_heros_xxx` (et coordonnées dans `Heroes.ts`).
- [ ] Pack `pack_xxx` (boutique, récompenses).
- [ ] Carte de faction `carte_xxx` + `carte_xxx_l` (écran de choix ; recadrage dans `Factions.ts`).
- [ ] **8 émotes** : `emote_xxx_salut|bravo|merci|oups|wow|grr|attends|hein` (`art/prompts/emotes*.mjs`, liste `EMOTES` de `Boot.ts`).
- [ ] Curseur `cur_xxx` (`make-cursors.mjs`, `hotspots.json`).
- [ ] `art/faction_xxx.webp` (éventail de l'e-mail dans `src/game/account.ts`).
- [ ] Tout ajouter aux listes de `Boot.ts` (`ICONS`, `DECOR`, `EMOTES`), sinon l'image ne se charge pas.

## 3. Campagne (histoire)

**La campagne « Crépuscule » est une histoire fermée à 6 peuples** : six lettres, dix-huit héros, une Éclipse au deck des six peuples. Une nouvelle faction va dans une **nouvelle campagne**, pas dans celle-ci.

- [ ] **Piège** : `FOES` (dans `campaign.ts`) est construit à partir de `FACTION_IDS`. Telle quelle, une nouvelle faction s'ajouterait toute seule à la 1re campagne. Le boss (débloqué à `beatenCount() >= FOES.length`) se reverrouillerait alors pour ceux qui l'ont déjà atteint, et les textes « dix-huit / six » deviendraient faux. Il faut figer la 1re campagne sur les 6 factions d'origine.
- [ ] Nouvelle campagne : son histoire, son boss, sa progression (clé de sauvegarde à part), et un écran de choix de campagne.
- [ ] Textes du royaume, répliques d'impatience, contexte et épilogue de chaque héros.
- [ ] Images riches comme les autres (pas le style des cartes) : `royaume_xxx`, `_2`, `_3`, `libre_xxx`, et par héros `scene_`, `eveil_`, `indice_`, `chap_…_1`, `chap_…_2`.
- [ ] `src/game/scenes/Campaign.ts` : positions des étapes sur la carte (`[x, y]` par niveau).

## 4. Interface et textes

- [ ] Écran de choix de faction (`Factions.ts`) et liste d'adversaires (`opponent.ts`) : vérifier que la grille tient avec une faction de plus (téléphone ET paysage), et qu'aucun texte ne dépasse.
- [ ] Quêtes « Gagne avec les … », boutique et collection : elles lisent `FACTIONS`, mais il faut vérifier l'affichage.
- [ ] Règles `src/regles/regles.html` + `regles-en.html` : présentation de la faction et de ses mots-clés.
- [ ] Glossaire `src/game/glossary.ts` si la faction apporte un nouveau mot-clé.
- [ ] Effets visuels propres à la faction dans `Play.ts` (ex. `fx_lumiere`/`fx_poison` selon la faction).
- [ ] Tout texte visible en FR/EN via `L()`.

## 5. Mise en ligne

- [ ] Tests dans le vrai Chrome : choix de faction, collection, deck, partie solo, émotes, campagne, boutique.
- [ ] `node build-web.mjs && ./deploy.sh`, puis **redémarrer le site alwaysdata** (le serveur valide les decks avec la liste des cartes).
- [ ] Sauvegardes existantes : `collection.ts` ajoute déjà les nouvelles cartes de base au chargement ; vérifier sur un compte de test. Côté serveur, vérifier que les comptes en ligne les reçoivent aussi.

## Mode Défi

- [ ] 3 défis dans `src/challenges.ts` (normal, moyen, dur : tags du thème, héros adverse de campagne), puis `node src/challenge-build.ts`.
- [ ] 1 carte exclusive dans `src/cards/defis.ts` (+ nom anglais, art pleine illustration), et son titre dans `TITLES` de `src/game/challenges.ts`.
