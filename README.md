# Duel de cartes — prototype

## Positionnement
Jeu **complet et fini**, vendu/distribué tel quel : chaque faction est un bloc fermé de 40 cartes, équilibré
à sa sortie. On étend le jeu **par factions entières** (Nains, Elfes, Squelettes, Démons déjà ajoutés), pas par un flux régulier de
cartes : pas d'économie de boosters, pas de rotation, pas de méta à entretenir. Une nouvelle faction n'est
publiée qu'une fois équilibrée contre toutes les autres (50 % ± 3).

Vocabulaire propre : **Rempart** (doit être attaqué en premier), **Raid** (attaque dès son arrivée),
**Armure** (absorbe le prochain dégât), Venin, Perforant. Ressource : **Lueur ✦** (au lieu du mana).

Moteur de règles, 2×40 cartes (Humains / Orcs), cartes invoquées, bots, simulateur, optimiseur de decks
et interface web jouable. Node 22+ suffit pour le moteur (le TypeScript s'exécute directement).

```
node src/check.ts              # contrôle du jeu de cartes (comptes, barème)
node src/demo.ts [graine]      # une partie commentée
node src/simulate.ts [n]       # stats sur decks aléatoires (win rate par faction et par carte)
node src/optimize.ts [r] [it]  # decks optimisés par escalade + bilan d'équilibrage (~1 min)
node src/agentcmp.ts           # compare les bots
npm install && npm run play        # construit dist/ et sert le jeu sur http://localhost:8080 (+ adresse réseau local)
npm run build:web                  # dist/index.html (jeu Phaser), dist/dom.html (ancienne interface HTML), dist/art/
BOARD=3 HEART=25 node src/simulate.ts   # surcharger les réglages (voir src/config.ts)
```

## Règles
- **Lueur ✦** (la ressource, `mana` dans le code) : 1 au premier tour, +1 par tour jusqu'à 6. Main de départ : 3 cartes
  chacun ; tout le monde pioche à chaque début de tour, 1er tour compris. Le 2e joueur a +1 Lueur à son 1er tour
  (`SECOND_FIRST`, `SECOND_TURNS` ; à 2 tours, le 1er joueur ne gagnait que 43,5 % des parties, 51,4 % à 1 tour).
- **Deck** : 20 cartes de sa faction, autant d'exemplaires d'une carte classique qu'on en possède, 2 au plus pour une rare, 1 pour une légendaire, parmi les cartes de sa collection. **Mulligan** : avant le 1er tour, on peut
  remplacer des cartes de sa main de départ.
- **Plateau** : 2 lignes de 3 emplacements fixes. La **1re ligne** protège : l'adversaire au corps à corps ne
  peut viser qu'elle (Rempart d'abord) et les créatures de 2e ligne **à découvert** (personne devant elles). En **2e ligne**, seuls les tireurs (archers, mages, chamans, lanceurs gobelins : Pétard, Grouillot,
  Empoisonneur, Bombardier, Lanceur de javelots) attaquent. **Un tir ne subit pas de riposte** (`RANGED_SAFE`) et peut viser
  les deux lignes adverses, Rempart ignoré (`RANGED_REACH`) ; le Cœur reste protégé tant qu'il reste une créature adverse.
  Les voisins sont les emplacements adjacents de la même ligne.
- **Gardes** : chaque joueur commence avec une rangée de 3 Gardes 1/1 en 1re ligne (`GUARDS`), qui n'attaquent pas au tout premier tour.
- **Cœur** (le héros) : 10 PV. Attaquable dès qu'une colonne adverse est vide sur les deux lignes (une **brèche**,
  `HEART_SHIELD`) : toute créature peut alors le viser (un Rempart en 1re ligne d'abord) ; chaque coup retire 1 PV quelle
  que soit l'attaque (Perforant : 1 PV si l'attaque dépasse). Soins du Cœur : +1 PV, maximum 10.
- **Un seul temps par tour**, dans l'ordre voulu :
  - poser une carte (créature sur un emplacement libre, ou sort) ;
  - **déplacer** une créature vers un emplacement libre (gratuit, 1×/tour, elle n'attaque plus ce tour-ci ; impossible après avoir attaqué) ;
  - **rappeler** une créature en main (1 Lueur ; pas rejouable avant le tour suivant) ;
  - **Ravitaillement** : 2 Lueur pour piocher 1 carte (1×/tour) ;
  - **Pouvoir du héros** (1×/tour, coût en Lueur ; héros choisi avant le deck, `src/heroes.ts`) :
    Humains — Dame Aube « Bénédiction » 2 : +1/+1 à un allié · Sire Brandon « Appel aux armes » 2 : invoque une Recrue 1/1 ·
    Maître Flèche « Carreau » 2 : 1 dégât à une créature ennemie ;
    Orcs — Grok « Rage » 2 : +2 ATQ à un allié · Zog « Renfort gobelin » 2 : invoque un Gobelin 1/1 ·
    Mère Vipère « Venin rampant » 3 : empoisonne une créature ennemie ;
  - attaquer avec chaque créature prête (pas le tour de sa pose, sauf Raid). Les dégâts restent.
- **Jour / Nuit** : alterne à chaque manche (les deux joueurs). Bonus de jour surtout Humains, de nuit surtout Orcs.
- **Événements de bataille** : une manche sur trois (manches 2, 5, 8, 11), le temps de cette manche, pour les deux camps (Brouillard, Pluie de
  flèches, Convoi de ravitaillement, Éclipse, Aube sacrée, Terre brûlée, Charge, Marché noir — voir `EVENTS` dans `src/engine.ts`).
- **Fin** : Cœur à 0. Pas de limite de tours ; pioche vide = **usure** : 1 PV de Cœur perdu à chaque début de tour sans carte à piocher (`FATIGUE`).

### Emplacements marqués (pièges et bénédictions)
Certaines cartes posent une **marque** sur un emplacement **vide** : chez l'adversaire, c'est un **piège** (dégâts,
malus, poison, sommeil) ; chez soi, une **bénédiction** (bonus d'ATQ / PV, Armure, Raid). La prochaine créature qui
arrive sur cet emplacement (pose, invocation, déplacement, poussée) en subit l'effet, puis la marque disparaît.
Un emplacement ne porte qu'une marque : une nouvelle marque remplace l'ancienne. Les marques restent visibles
des deux joueurs : sol dessiné propre à chaque effet (piège ou bénédiction) et son icône ; toucher l'emplacement dit ce qui
l'attend. Effets : `markEnemySlot` / `markAllySlot` (sort à cible `enemySlot` / `allySlot`), `markEnemySlots` /
`markAllySlots` (tous les emplacements vides), `markAdjacentSlots` (voisins d'une créature), `markOwnSlot` (à sa mort).
Moteur : `placeMark`, `landOn` (`src/engine.ts`) ; textes : `src/marks.ts` ; cartes : `src/cards/marques.ts`.

### Stats évolutives
ATQ/PV se recalculent en continu selon le plateau : par voisin allié (gauche/droite dans la rangée), par allié
d'un type, par ennemi, par allié mort, si seul, si le Cœur est bas…

### Mots-clés
Raid, Venin (empoisonne : −1 PV au début des 3 prochains tours du camp touché, sauf Armure), Perforant (si l'attaque dépasse, 1 PV au Cœur), Armure (absorbe le prochain dégât), Rempart (à attaquer en premier dans la 1re ligne).

### Deux types d'invocation
- `summon` : invoque une carte **prédéfinie** hors deck (ex. Fermier → Recrue, Dresseur de loups → Louveteau).
- `summonFromDeck` : pose les premières **créatures de ton deck** (ex. Le Général, Chef de meute).
Elles apparaissent à droite de la source, sans déclencher leur effet d'entrée, s'il reste de la place.

## Collection, boutique, packs
- Raretés : 3 niveaux, classique, rare, légendaire (`src/cards/rarity.ts`) : chacun son habillage de carte (cadres `cadre_<h|o>_<creature|sort>[_rare|_leg]`,
  planche `cadres-02`), sa gemme sur l'étiquette du deck et son halo à l'ouverture. Les créatures ont un médaillon de type dans le cadre
  (arc = à distance, épée et hache = corps à corps).
- Départ : les 20 cartes de base de chaque faction (liste `BASIC`) en 2 exemplaires, et 100 gemmes (un pack offert).
- Gemmes : +30 par victoire, +10 par défaite. Pack : 100 gemmes, 5 cartes hors cartes de base, la 5e au moins rare
  (chances 70 / 27 / 3 %) ; un exemplaire au-delà du maximum est rendu en gemmes (5 / 15 / 60).
- Sauvegarde dans le navigateur (`localStorage`, clé `crepuscule.collection`) : `src/game/collection.ts`.
- Écrans : `scenes/Shop.ts` (boutique, ouverture animée : le pack tremble, éclate, 5 cartes face cachée au halo de leur rareté),
  `scenes/Deck.ts` (cartes verrouillées, pastilles d'exemplaires, « nouveau »).
- 80 cartes par faction : les 40 d'origine (`humains.ts`, `orcs.ts`) et 40 d'extension (`humains2.ts`, `orcs2.ts`), illustrées
  par les planches 12 à 20. L'adversaire (bot) pioche dans toute sa faction.

## En ligne : https://crepuscule.alwaysdata.net
- Serveur `server/index.mjs` (Node 22.18+, aucune dépendance ; couches http → controllers → services → repositories) : sert `dist/` et gère les comptes (inscription / connexion
  pseudo + mot de passe, sauvegarde). Un fichier JSON par compte dans `data/users/` (sel + hash scrypt, sessions, sauvegarde) ;
  10 essais de connexion par minute et par adresse. `BASE_PATH` si le site est servi sous un chemin.
  Architecture, ajout de routes, branchement d'une base de données : [server/ARCHITECTURE.md](server/ARCHITECTURE.md).
  Test de non-régression de l'API : `node server/test/api-smoke.mjs` ; mise en forme : `npm run format:server`.
- Client `src/game/account.ts` : formulaire au lancement, la sauvegarde (gemmes, collection, decks, héros, son) suit le compte ;
  sans serveur (artifact claude.ai), tout reste local.
- Hébergement : alwaysdata, compte « crepuscule », site Node.js (`node server/index.mjs`, dossier `~/crepuscule`).
  Déployer : `./deploy.sh` (construit puis envoie `dist/` et `server/` par rsync avec la clé `~/.ssh/crepuscule_deploy` ;
  `data/` n'est jamais touché), puis redémarrer le site depuis l'admin si `server/` a changé.
- Local : `PORT=8790 node server/index.mjs` puis http://localhost:8790.
- **Espace admin** (`/admin.html`, lien « Admin » dans l'en-tête du menu pour les comptes admin) : tableau de bord (14 derniers jours),
  joueurs (recherche, tri), fiche joueur (connexions, parties, boutique, collection, actions admin) et journal filtrable.
  Actions : nommer admin, suspendre / réactiver, fermer les sessions, nouveau mot de passe, changer les gemmes, supprimer.
  Premier admin : `node server/role.mjs <pseudo> admin` sur le serveur (dans `~/crepuscule`). Code : `src/admin/`, routes `/api/admin/*`.
- Journal : `data/logs/AAAA-MM.jsonl` (`server/repositories/json/event-repo.mjs`), une ligne par connexion, partie, pack, revente ou action admin.
  La boutique et les parties contre l'ordinateur sont déclarées par le jeu (`report()` dans `account.ts`) : ça trace, ça ne vérifie pas.

## Où modifier quoi
- `src/cards/humains.ts`, `src/cards/orcs.ts` : les cartes (une ligne par carte, texte généré automatiquement).
- `src/config.ts` : Cœur, Lueur max, taille du plateau, main, durée.
- `src/engine.ts` : règles. `src/types.ts` : vocabulaire des effets. `src/agents.ts` : bots.
- `src/game/` : le jeu (Phaser 4) — `scenes/` (Boot, Menu, Deck, Play), `card.ts` (carte dessinée), `ui.ts` (boutons, panneaux, effets).
  `src/web/frames.ts` : fenêtres d'illustration des cadres (l'ancienne interface HTML de `src/web/` n'est plus construite).
  Les images se chargent en HTTP : `npm run play`.

## Équilibrage (bot « prudent »)
- 6 factions de 82 cartes (dont 2 légendes pleine illustration, src/cards/legendes.ts) (Humains, Orcs, Squelettes, Elfes, Nains, Démons) (40 de base + 40 d'extension ; 38 classiques, 34 rares, 8 légendaires), environ 12 cartes de pioche
  chacune. `node src/cardstats.ts 8000 7` (puis graine 11) : parties entre deux factions tirées au hasard, decks et héros aléatoires.
  Résultat : chaque faction entre 49 et 52 %, 1er joueur ≈ 52,5 %, chaque héros entre 47 et 53 %, ≈ 9,6 tours par joueur.
  La sortie détaille aussi chaque duel (Humains–Orcs…) et l'écart de chaque carte à la moyenne de sa faction
  (3e argument : une faction pour ne lister que ses cartes).
- Leviers : `SECOND_BONUS`, `SECOND_TURNS`, `SECOND_FIRST`, `FIRST_DRAW`, `EVENTS`, `RECALL`, `SUPPLY`, `ROW`, `HEART`,
  `RANGED_SAFE`, `RANGED_REACH`, `HEART_SHIELD`, `FATIGUE`, `POISON_TURNS` dans `src/config.ts`.
- Factions : `src/factions.ts` (nom, préfixe des identifiants, couleurs, description) ; cartes dans `src/cards/<faction>.ts`
  et `<faction>2.ts` ; héros dans `src/heroes.ts`.
- Stats et coûts finaux : table `src/cards/paliers.ts`, GÉNÉRÉE par `npx tsx outils/appliquer-paliers.ts` depuis
  `propositions/refonte-7/cumul.json` (jamais à la main). Le générateur part toujours des valeurs des fichiers de cartes
  (`AVANT_PALIERS`), puis : stats selon le coût, rareté cohérente, pas de jumelles. `--verifier` est lancé par `npm test`.
- Score d'équilibre (`src/cards/bareme.ts`, colonne « Équilibre » de l'admin) : ratio valeur au barème / valeur d'une
  carte typique du même coût et du même type (médiane des cartes d'origine), × (1 + décalage du peuple calé par
  simulation). × 1,00 = typique ; fourchette −15 % / +12 à +30 % selon la rareté. Une créature hors fourchette est
  recalée par ses stats ; si ses stats sont au minimum, elle monte d'un coût. Un sort hors fourchette change d'un coût ;
  si ça le rendrait jumeau d'un autre ou le ferait sortir de l'autre côté, son effet est décalé d'un point (la table
  `paliers.ts` porte alors son `onPlay`). La courbe par peuple (`outils/courbe-cible.ts`) bouge donc à peine.
- Versions des cartes « x.y » (comme les campagnes) : x = version du code de la carte (`src/cards/versions.ts`, monte
  toute seule au build quand ses règles changent, `node outils/versions-cartes.ts`), y = retouches de l'admin sur cette
  version. Si le code passe en x + 1, la retouche est « dépassée » : les règles du code gagnent, nom et illustration de
  la retouche restent.

## Interface
Animations : entrée des cartes, élan d'attaque, dégâts/soins flottants, morts, bannière de tour, transition Jour/Nuit
(désactivées si le système demande « réduire les animations »). Héros : avatar rond dans la barre du joueur,
ses cœurs à côté ; toucher son avatar lance le pouvoir (ou l'arme, puis toucher la cible) ; toucher l'avatar adverse attaque son Cœur.
Effets : Bénédiction = rayon doré ; Rage = explosion rouge, carte qui tremble ; Carreau = trait rapide ; Venin = fiole qui ondule ;
Renfort = poussière et onde autour de la recrue. Les tireurs tirent un projectile au lieu de charger. Icônes de rôle sur les créatures :
badge rond en haut à gauche, arc sur cercle vert (tir) ou épée et hache sur cercle rouge (corps à corps).

Son (`src/game/audio.ts`) : enregistrements libres CC0 d'OpenGameArt (sources dans `art/son/CREDITS.md`), copiés dans `dist/art/son/`.
Musique en flux avec fondu : menu (« Market Day »), bataille (« Medieval: Battle » et « Epic March » en alternance), thème de victoire.
Bruitages WAV mono courts (cartes Kenney, épées, sorts, rugissement, cloche grave pour les événements…), avec variantes et légère variation de hauteur.
Bouton ♪ (menu et partie) pour tout couper, mémorisé dans le navigateur. Consigne : bandeau d'une ligne entre les deux fronts.

## Illustrations
Générées par Codex (`codex exec`, outil d'image intégré) sous forme de **planches** : une image en grille
(bandes noires entre les cases) par appel, découpée ensuite en local.
- Héros : planche `art/planches/heros-01.png` (6 portraits, prompt dans `art/planches/logs/heros-01.prompt.txt`), découpée par slice-art ;
  `node art/prompts/avatars.mjs` en fait les avatars ronds `art/web/avatar_<id>.webp`. Icônes de rôle : `icones-02`. Badge d'attaque à distance : variante A de `icones-04` (jumeau du badge d'attaque), teinte bleu acier (`sharp().modulate({ hue: 200, saturation: 0.5, brightness: 0.85 })`) : orange = corps à corps, bleu = à distance ; le vert est réservé aux effets (poison, feu, sommeil).
- `art/prompts/cartes.mjs [n…]` : planches de cartes 02–10 (prompts et style communs). `art/prompts/ui.mjs [icones|decor]` :
  planche d'icônes 4×4 (fond magenta rendu transparent) et décor (fond du menu, plateau jour/nuit, logo).
- **Nouvelles cartes (chaîne à suivre à chaque extension)** : décrire l'illustration de chaque carte dans son fichier
  (tableau `ART_…`, une pose et une expression différentes par carte), écrire prompts et manifestes
  (`node art/prompts/cartes-terres.mjs`, sur le modèle duquel écrire le script d'une nouvelle extension ; les outils
  communs sont dans `art/prompts/planches.mjs`, qui donne à chaque case une carte existante proche comme modèle),
  puis `node art/generer-planches.mjs planche-terres [--parallele 3] [--refaire]` : génère chaque planche manquante
  avec Codex et la découpe (journaux dans `art/planches/logs/`). Enfin `node build-web.mjs`.
- `node slice-art.mjs art/planches/planche-NN.png` : découpe selon le manifeste `planche-NN.json` voisin.
  Sorties : `art/humains|orcs|autres/<id>.png` (pleine taille), `art/icones/`, `art/decor/`, et `art/web/*.webp` pour l'interface.
- Style : cartoon comique (grosses têtes, contours épais) pour les cartes ; logo et décor dans une ambiance de bataille.
- Interface « jeu » : `art/prompts/interface.mjs [cadres|ui|effets]` génère cadres de cartes, éléments d'UI (gemme, badges,
  boutons, panneau, tablette, bannière) et effets fx_* ; `node art/prompts/fenetres.mjs` mesure la fenêtre d'illustration
  de chaque cadre et écrit `src/web/frames.ts`.
- Interface : `npm run build:web` copie `art/web/` dans `dist/art/` en l'allégeant (cartes 192 px, icônes 64 px ; ≈ 1,4 Mo).
  Ouvrir `dist/index.html` en gardant `dist/art/` à côté.
