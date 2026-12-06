# Campagnes des factions (« Histoires des factions »)

Demande (2026-12-06) : une campagne scénarisée PAR faction, jouée obligatoirement avec un deck de cette faction,
avec une vraie histoire inédite à chaque faction (illustrations…) et des récompenses uniques.

## Choix retenus
- 5 combats par faction : intro illustrée → 5 chapitres (dialogue avant / après chaque combat, une scène illustrée
  entre les chapitres) → épilogue illustré.
- Pilote : **Humains** d'abord (validation du ton et de la forme), puis les autres factions sur le même modèle.
- La **seule contrainte imposée au joueur** : la faction de son deck (celle de la campagne). Il joue un de ses decks
  de cette faction, comme d'habitude ; aucune autre restriction (pas de deck imposé, pas de cartes interdites…).
- Adversaires : selon le scénario, d'autres factions OU la même faction (rivaux, traîtres, guerre civile…) —
  pas obligatoire dans chaque campagne : la variété se juge sur l'ensemble des 10 histoires ;
  héros/decks choisis pour l'histoire. Combats en **règles normales** par défaut ; une **règle spéciale**
  (ex. Cœur du boss renforcé, renforts ennemis au tour N) seulement pour **certains boss**, avec parcimonie
  (décision utilisateur 2026-12-06 : « faut faire attention à ça… à la limite pour certains boss »).
  Réutiliser ce qui existe déjà dans le moteur / les Défis (src/challenges.ts) avant d'inventer une mécanique.
- Rangement : dans l'écran **Campagne**, à côté des campagnes existantes, une entrée « Histoires des factions »
  (une carte/couverture par faction, verrouillée tant que l'histoire n'existe pas).
- **Récompenses uniques**, introuvables ailleurs : par chapitre des gemmes / un pack de la faction ; à la fin de
  l'histoire une carte légendaire exclusive de la faction (EXCLUSIVE, hors packs) + un titre + un dos de carte ou
  cadre de héros exclusif si l'infrastructure le permet.
- **Chaque** campagne a ses récompenses propres : gemmes / packs par chapitre, un **trophée** par boss vaincu
  (comme les tr_<héros> des campagnes existantes : objet doré sur socle en bois, silhouette sombre tant qu'il
  n'est pas gagné, rangé dans la **Salle des trophées** du profil avec une rangée par campagne
  « <nom de la campagne> · x/y » ; affiché aussi à la victoire), des **cartes
  exclusives** (au moins une légendaire, éventuellement d'autres raretés), un titre.
- **Un 4e héros caché par faction**, débloqué en terminant la campagne de la faction : héros JOUABLE
  (portrait, pouvoir, cadre de héros comme les 3 autres), personnage important de l'histoire (allié, rescapé,
  ou ennemi repenti), silhouette « ? » dans le choix des héros tant qu'il est verrouillé (idée utilisateur 2026-12-06).
- Progression sauvegardée côté serveur comme le reste (clé `crepuscule.*` synchronisée, voir account.ts).

- **Chaque campagne doit être ÉPIQUE** : grands enjeux (un royaume, une ville, un peuple en danger), guerre,
  trahisons, sacrifices, retournements ; ton grave avec des touches d'humour du jeu. Pas d'intrigue anecdotique
  (refusé le 2026-12-06 : « on s'en bat les c… du battant de la cloche »). Proposer 2-3 pitchs à l'utilisateur
  avant d'écrire une campagne.
- **Pas de spoil** : un chapitre verrouillé ne montre ni son titre, ni son adversaire, ni son illustration
  (« Chapitre 4 · ??? », vignette en silhouette) ; et aucun titre de chapitre ne révèle un retournement
  (refusé : « Le retour et la trahison »).
- **Les factions ne sont pas toutes « gentilles »** : on joue la faction telle qu'elle est. Orcs, Démons, Squelettes
  sont des MÉCHANTS : leur campagne raconte une conquête, un pillage, une invasion, une domination — le joueur est
  du côté obscur, assumé (ton brutal ou sinistre, avec l'humour du jeu), pas des victimes qui se défendent.
  (Retour utilisateur 2026-12-06 : « orcs, démons, squelettes, c'est pas des gentils ».) Pirates : canailles.
  MAIS jamais tout noir ou tout blanc : chaque faction a un BUT compréhensible (survie, honneur, faim de terres,
  vengeance, foi, prophétie…), ses adversaires « gentils » ont aussi leurs torts, et l'histoire laisse de la
  nuance (« ils doivent avoir un but, pas tout noir ou tout blanc »).
- **Doser les combats internes** : les factions se battent surtout contre D'AUTRES factions ; un combat contre sa
  propre faction reste l'exception (au plus un, et seulement si l'histoire l'exige). Squelettes et Pirates : jamais
  entre eux (les morts sont unis contre tous, comme les Nécrons). Retours utilisateur 2026-12-06.

## Scénarios validés / à valider (2026-12-06)
- Humains — « Le Siège de Hautemure » (fait). Héros caché : Varn repenti.
- Orcs — « La Couronne brisée » : la horde conquiert les terres humaines et elfes pour reprendre les sept Anneaux du Serment, forgés avec la couronne volée d’Ourzak, et libérer les esprits orcs. Héros caché : la Chamane des cendres.
- Squelettes — les vivants (humains, nains, elfes, fées) pillent la Nécropole pour voler le Phylactère ; la légion
  des morts s'éveille, unie, pour le reprendre. Jamais de combat entre squelettes.
- Elfes — « La Prison de lune » (fait). Héros caché : Aélune.
- Nains — « Les Profondeurs » (fait) : démons et Sauriens ; héros caché Runa. Boss Tharok : 77,2 % sur 600 parties.
- Démons — Le Trône vide : quelques princes démons rivaux MAIS aussi un autre adversaire (ex. croisade humaine qui
  envahit les Enfers profitant du trône vide).
- Sauriens — L'Éveil du Volcan : ennemis clairement identifiés, SANS pirates (déjà adversaires des Pirates) :
  nains qui assèchent les marais pour leurs mines, colons humains, dragons attirés par le volcan… ; boss le dieu-volcan.
- **Rencontres variées, mais pas un carnaval** : selon l'histoire, une campagne affronte UNE seule faction, DEUX au
  plus, ou au contraire une coalition de plusieurs ; il faut varier d'une campagne à l'autre (retours 2026-12-06).
  | Campagne   | Ennemis                                               | Boss                          |
  |------------|-------------------------------------------------------|-------------------------------|
  | Humains    | orcs, squelettes, elfes, un humain (fait)             | Varn (humain + liche)         |
  | Orcs       | deux : humains + elfes ; la horde CONQUIERT leurs terres, l'Alliance tente de l'arrêter | Haut-Paladin Solmar |
  | Squelettes | multiples : la légion des morts s'éveille et envahit le monde des vivants (humains, nains, elfes, fées) | archimage humain |
  | Elfes      | UN seul ennemi : les dragons                          | dragon ancestral              |
  | Nains      | deux : démons des profondeurs + sauriens              | chose des profondeurs         |
  | Démons     | deux : princes démons rivaux + croisade humaine       | prince démon / paladin        |
  | Fées       | UN seul ennemi : les squelettes (la nuit qui dévore)  | voleur d'étoiles              |
  | Sauriens   | deux : colons humains + nains                         | dieu-volcan                   |
  | Pirates    | multiples : sauriens, squelettes, fées, démons        | Léviathan                     |
  | Dragons    | deux : chasseurs humains + orcs                       | roi-chasseur humain           |
- Éviter les « paires miroir » : si A affronte surtout B dans sa campagne, B n'affronte pas surtout A dans la sienne.
- Pirates — Le Trésor du Léviathan : contre d'autres factions (sauriens gardiens des îles, flotte maudite
  squelette, dragons…), jamais entre pirates.
- Fées — La Nuit sans étoiles ; Dragons — Le Dernier Œuf (chasseurs humains / nains / orcs).

- **Toutes les campagnes doivent être différentes** : histoire, ton, adversaires, règles spéciales, déroulé
  (ne pas recopier le gabarit de la campagne Humains en changeant juste les noms).
- Ce sont des **campagnes en plus dans l'écran Campagne**, au même rang que les deux existantes — pas un mode à part.

## Contraintes du projet (à respecter)
- Tout texte visible via `L('fr','en')` (jeu bilingue), noms de cartes EN dans names-en.ts.
- Aucun texte ne dépasse de son cadre (`fit()`), UI avec les assets du jeu (`button()`, `panel()`, `modal()`).
- Illustrations d'histoire : style des anciennes planches histoire (cartoon détaillé, sombre, violet/ambre),
  planche 3×3 générée par Codex puis découpée (`node slice-art.mjs`).
- Nouvelle carte : suivre NOUVELLE-FACTION.md pour ce qui concerne les cartes (art, nom EN, rareté, EXCLUSIVE).
- **Images : varier les postures** (consigne 2026-12-06) : chaque case d'une planche a sa propre pose, action, expression
  et son cadrage (plan large, de dos, accroupi, en mouvement, calme, rusé, triste…) ; pas le même buste qui crie partout.
- **Boss final de chaque campagne : DIFFICILE à battre** (consigne 2026-12-06) — au moins comme le boss de la campagne 1
  (Cœur 15, +1 Lueur max), avec un deck de boss DÉDIÉ et optimisé (pas le deck d'un héros ordinaire), vérifié au simulateur :
  le boss doit gagner nettement contre un deck moyen de la faction du joueur, sans être impossible.


## Mesures des boss des histoires de faction

Simulations avec `lookaheadAgent` (IA du jeu), 600 parties par boss, un nouveau `randomDeck` de la faction du joueur par partie, héros de campagne de cette faction répartis également, premier joueur alterné. Les taux indiquent les victoires du boss ; les parties sans vainqueur ne sont pas comptées comme victoires. Construction et mesures : `src/story-boss-build.ts` ; pour Tharok, `src/nains-boss-build.ts` et `src/nains-boss-sim.ts`. Les decks de campagne optimisés peuvent donner des résultats différents.

| Boss | Faction adverse | Cœur | Lueur max supplémentaire | Victoires |
|---|---|---:|---:|---:|
| Varn | Humains | 18 | +2 | 77,0 % (600 parties) |
| Solmar | Orcs | 15 | +1 | 75,2 % (600 parties) |
| Malrec | Squelettes | 15 | +1 | 72,2 % (600 parties) |
| Zyrathiel | Elfes | 18 | +1 | 74,8 % (600 parties) |
| Tharok | Nains | 18 | +1 | 77,2 % (600 parties) |
