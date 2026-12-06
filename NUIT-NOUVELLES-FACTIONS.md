# Nuit du 4 décembre 2026 : 4 nouvelles factions

Rien n'est déployé. Tout est en local (build : `node build-web.mjs`, test sur localhost:8761).

## Fait
- **Factions** Fées (`fe`), Sauriens (`sa`), Pirates (`pi`), Dragons (`dr`) : `src/factions.ts`, type `Faction`, `ORIGINAL_FACTIONS` (les 6 d'origine).
- **Cartes** : 150 par faction + jetons, un fichier chacune (`src/cards/<faction>.ts`) avec raretés, cartes de base, pleine illustration / or, noms anglais, descriptions d'art et 3 héros (`HEROES_<F>`, branchés dans `src/heroes.ts`).
- **Équilibrage** (`npx tsx src/balance-faction.ts <faction> [parties] [graine]`, IA tacticien, 1350 parties) :
  fées 52,1 % · sauriens 49,2 % · pirates 47,9 % · dragons 52,7 % (anciennes : humains 53,2, orcs 52,5, elfes 50,6, nains 50,3, démons 50,1, **squelettes 43,2** : les plus faibles, déjà avant).
- **Tireurs** ajoutés : `fee`, `cracheur`, `canonnier`, `mousquetaire`, `dragonnier` (`RANGED_TAGS`).
- **Cadres** : recolorés depuis une faction proche (`art/prompts/cadres-recolor.mjs` : Elfes→Fées, Orcs→Sauriens, Humains→Pirates, Démons→Dragons), parchemin gardé d'origine ; mesures recopiées (`src/game/frame-alias.ts`). Cadres de portrait aussi.
- **Images Codex** : image de faction (`factions-03`), packs + emblèmes (`packs-06`), gardes (`gardes-02`), 8 émotes par faction, portraits des 12 héros (`heros-04`, `heros-05`), illustrations des cartes (`art/prompts/cartes5.mjs`, planches `planche-<préfixe>-NN`, `fullart-<p>-N`, `gold-<p>-N`).
- **Campagne 1** figée sur les 6 peuples d'origine. Répliques du joueur ajoutées pour les nouvelles factions.
- **Chargement** : illustrations des cartes et images de l'histoire chargées en fond (`src/game/art-loader.ts`) : menu en 3 s au lieu de 9 s en local.

- **Campagne 2 « Les Éclats »** : écran de choix de campagne, 4 royaumes (Fées, Sauriens, Pirates, Dragons), 12 héros, boss « le Reflet » (`x_reflet`, pouvoir : renvoie une créature en main et pioche). Textes FR/EN dans `src/game/campaign2-data.ts`, sauvegarde `crepuscule.campagne2`, 87 images d'histoire + 4 cartes de royaume + portrait du boss (`art/prompts/campagne2.mjs`). La campagne 1 est inchangée (decks identiques).
- **Curseurs** des 4 factions (planche `curseurs-03`, `make-cursors.mjs`), avec version doigt appuyé.
- **Vérifié dans Chrome** : partie Pirates contre Vorlag (illustrations, cadres, héros, jour/nuit), liste des 10 factions, choix de campagne, carte des royaumes, royaume des Fées, fiche de Morgane, intro et dialogue du combat.

## À faire
- Campagne 2 : jouer un combat jusqu'au bout (récompense, retour), voir la case du boss (n'apparaît qu'après les 12 héros), tester en téléphone.
- Le pack mystère montre 6 symboles de faction (image d'origine).
- `build-artifact.mjs` pas relancé (artifact sans les nouvelles images).
- Mise en ligne : déployer puis **redémarrer le serveur alwaysdata** (nouvelles cartes à valider côté serveur).
