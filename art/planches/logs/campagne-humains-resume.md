# Pilote : histoire des Humains

« La cloche et la digue » propose trois pages d'introduction, cinq combats successifs, quatre scènes intermédiaires et un épilogue. Les adversaires reprennent les decks de campagne ; les réglages de Cœur et de Lueur emploient les mécanismes des défis. Les récompenses de première victoire alternent gemmes et packs Humains, puis une carte légendaire exclusive et un titre.

Fichiers modifiés : `src/game/faction-stories.ts` (données et progression), `src/game/scenes/Campaign.ts` (choix et decks), `src/game/scenes/Play.ts` (combats et récompenses), `src/game/scenes/Boot.ts` (illustrations), `src/game/challenges.ts` (titres), `src/cards/defis.ts`, `src/cards/index.ts`, `src/cards/names-en.ts` (carte exclusive), `art/prompts/histoire-humains.txt`, `art/planches/histoire-humains.json` et ce résumé. Aucun fichier serveur modifié pour ce pilote. La clé `crepuscule.histoires` est synchronisée par le filtre existant de `account.ts`.

Pour ajouter les neuf autres factions, généraliser les fonctions de progression et les vues actuellement raccordées aux Humains, puis renseigner `STORIES` avec les textes, chapitres, récompenses et illustrations de chaque faction. Ajouter leurs cartes exclusives, traductions et titres.

À faire : générer la planche à partir du prompt, la découper avec `node slice-art.mjs art/planches/histoire-humains.png`, puis vérifier les illustrations, les mises en page et l'équilibrage en partie sur ordinateur et téléphone.
