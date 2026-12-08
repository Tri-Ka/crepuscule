# Propositions : refonte des Dragons, nouveau style des Pirates

Rien n'est codé pour ces deux peuples. Ce document attend ton accord.

**Contrainte commune (données des joueurs).** Les cartes « supprimées » sont dans des collections et des decks
enregistrés. Je propose de ne supprimer aucun identifiant. Une carte retirée devient non collectible
(`collectible: false`, elle sort des packs et de l'éditeur de deck). Une migration serveur, testée sur une copie, la
remplace dans les decks et la rembourse en gemmes au prix d'une carte de sa rareté. Les cartes « réécrites » gardent
leur identifiant et leur illustration quand l'image colle encore au nouvel effet.

---

## 1. Dragons : « peu de créatures, mais énormes »

### Constat
227 cartes. 38 cartes invoquent quelque chose (œufs, dragonnets, kobolds, wyverneaux, coffres), ce qui donne un peuple
de nuée. 22 bonus « si seul », souvent sur des créatures à 1-2 Lueur qui ne restent jamais seules. Stats moyennes de
2,9 ATQ / 3,85 PV, et un dragon à 6 Lueur (Dragon ancien 6/8) à peine plus gros qu'un humain du même coût.

### Identité proposée
- **Peu de corps, beaucoup de masse.** Les dragons à 5-6 Lueur passent de 6/7 à 8/9 environ. Il y a moins de créatures
  à 1-2 Lueur, et celles qui restent sont des **kobolds serviteurs** dont le rôle est de *préparer la place du maître*.
- **L'antre.** Les bénédictions d'emplacement sont le cœur du peuple : on bénit un emplacement (+stats, Armure,
  Raid), puis le gros dragon s'y pose. Les kobolds bénissent leur emplacement en mourant (`markOwnSlot`), les œufs
  aussi : un œuf ne fait plus éclore de dragonnet, il laisse un nid chaud pour le prochain dragon.
- **« Seul » réservé aux grands.** Le bonus « si seul » ne reste que sur les dragons à 4 Lueur et plus. Un dragon seul
  sur un emplacement béni est le plan de jeu.
- **Défense par le souffle.** On garde les sorts de souffle (dégâts de zone) et l'Armure, qui couvrent le manque de
  corps.

### Supprimées (rendues non collectibles, migration)
Nuée de kobolds et invocations en chaîne, sans illustration qu'on puisse réutiliser :

| Carte | Raison |
|---|---|
| `dr_couvee_kobolds` (Couvée de kobolds) | invoque 2 kobolds |
| `dr_kobold_roi_mine` (Roi de la mine) | invoque 2 kobolds |
| `dr_seigneur_kobold` (Seigneur kobold, légendaire) | invoque 4 kobolds |
| `dr_s_ruee_grotte` (Ruée de la grotte) | invoque 3 kobolds |
| `dr_s_couvaison` (Couvaison) | invoque 2 œufs |
| `dr_s_couvee_royale` (Couvée royale) | invoque 3 dragonnets |
| `dr_s_envol_wyverneaux` (Envol de wyverneaux) | invoque 2 wyverneaux |
| `dr_s_appel_nid` (Appel du nid) | invoque œuf + kobold |
| `dr_oeuf_gigogne` (Œuf gigogne) | œuf qui fait un œuf |
| `dr_kobold_solitaire` (Kobold solitaire) | « seul » sur un 1-Lueur |
| `dr_kobold_chef` / `dr_chef_meute` | synergie « par kobold allié » : nuée |
| `dr_kobold_tambour`, `dr_kobold_mineur`, `dr_kobold_cuisinier` | petits buffs de voisins, nuée |

14 cartes.

### Réécrites (même identifiant, même illustration)
| Carte | Avant | Après |
|---|---|---|
| `dr_oeuf_dragon` | 2 · 0/3, mort : invoque Dragonnet | 2 · 0/4, **mort : bénit son emplacement (+2/+2)** |
| `dr_oeuf_geant` | 3 · 0/5, mort : Dragonnet | 3 · 0/6, **mort : bénit son emplacement (+3/+3)** |
| `dr_oeuf_dore` | 2 · 0/2, mort : Dragonnet + pioche | 2 · 0/3, **mort : bénit son emplacement (+1/+1, Armure), pioche 1** |
| `dr_oeuf_fele` | 1 · 0/1, mort : Kobold | 1 · 0/2, **mort : bénit son emplacement (+1/+1)** |
| `dr_oeuf_dore_geant` | 4 · 0/7, mort : 2 Dragonnets | 4 · 0/8, Rempart, **mort : bénit son emplacement (+3/+3, Armure)** |
| `dr_oeuf_ancestral` (lég.) | 3 · 0/7, mort : 2 Wyverneaux | 3 · 0/8, **mort : bénit son emplacement (+4/+4, Raid)** |
| `dr_couveuse` | 2 · 1/1, entrée : Œuf | 2 · 1/2, **entrée : bénit les emplacements vides voisins (+1/+1)** |
| `dr_couveuse_royale` | 3 · 2/4, entrée : Œuf | 3 · 2/4, **entrée : bénit les voisins (+1/+2)** |
| `dr_gardien_couvee` | 4 · 3/5, entrée : Œuf | 4 · 3/6, **entrée : bénit les voisins (Armure)** |
| `dr_kobold_nounou` | 2 · 1/2, entrée : Œuf | 2 · 1/2, **mort : bénit son emplacement (+2/+1)** |
| `dr_kobold_notaire` | 4 · 2/3, entrée : Coffre vivant | 3 · 2/3, **entrée : bénit tous tes emplacements vides (+1 PV)** |
| `dr_dragonnier_eleveur` | 5 · 3/5, entrée : 2 Œufs | 4 · 3/5, **entrée : bénit les voisins (+2/+2)** |
| `dr_mere_des_dragons` (lég.) | 5 · 4/7, entrée : 2 Dragonnets | 6 · 6/8, **entrée : bénit tous tes emplacements vides (+2/+2)** |
| `dr_reine_dragons` (lég.) | 6 · 5/7, 2 Dragonnets, +1/+1 alliés | 6 · 8/8, **entrée : +1/+1 aux autres alliés** (plus d'invocation) |
| `dr_dragonne_mere` (lég.) | 4 · 3/6, grandit, entrée : Œuf | 5 · 5/7, grandit (+1 ATQ le Jour), **entrée : bénit les voisins (+1/+1)** |
| `dr_grand_mere_coquille` (lég.) | 6 · 4/6, 2 Œufs + Dragonnet | 6 · 6/8, **entrée : bénit tous tes emplacements vides (+1/+1, Armure)** |
| `dr_roi_kobolds` (lég.) | 5 · 4/6, 3 Kobolds | 5 · 4/6, **entrée : bénit tous tes emplacements vides (Raid)** |
| `dr_s_eclosion_precoce` | 2 · Dragonnet + pioche | 1 · **bénit un de tes emplacements vides (+1/+2), pioche 1** |
| `dr_s_oeuf_surprise` | 2 · Œuf + pioche | 2 · **bénit un emplacement (+2/+2)** |
| `dr_s_eveil_couvee` | 4 · 2 Dragonnets, soin 2 | 3 · **bénit tous tes emplacements vides (+1/+1), soigne 2 PV au Cœur** |
| `dr_s_eveil_wyrm` (rare) | 6 · 2 Dragonnets, +2/+2 alliés | 5 · **+2/+2 aux autres alliés** |
| `dr_apprenti_dragonnier` | 3 · 2/2, pioche + Kobold | 3 · 2/3, pioche 1 |
| `dr_s_magot_cache` | 3 · pioche 2 + Kobold | 3 · pioche 2 |
| `dr_pactole` (lég.) | 6 · 5/7, pioche + Coffre | 6 · 7/8, pioche 1 |
| `dr_s_inventaire`, `dr_s_eboulement_magot` | invoquent des Coffres | plus de Coffre : pioche 2 / 2 dégâts à chaque ennemi |
| `dr_drakeau_solitaire`, `dr_jeune_drake`, `dr_wyverne_sauvage`, `dr_dragon_ermite`, `dr_dragonne_farouche` | « si seul » à 2-3 Lueur | bonus « seul » retiré, +1 PV de base |

**Gros dragons, stats revues à la hausse** (sans changer leur effet) :
- `dr_dragon_ancien` 6/8 → 8/9
- `dr_grand_drake` 5/7 → 6/8
- `dr_dragon_rubis` 5/5 (4 Lueur) → 5/6
- `dr_drake_pourpre` 4/6 → 5/6
- `dr_vieux_dragon` (lég.) 6/7 → 7/8
- `dr_dragon_aureole` (lég.) 7/8 → 8/9
- `dr_dragon_primordial` (lég.) 7/8 → 8/9
- `dr_vermifax` (lég.) 7/8 → 8/9

Je règlerai le détail au simulateur (cible : 47-53 %).

### Nouvelles cartes (10)
| Id | Nom FR / EN | Coût | Type | Effet | Rareté |
|---|---|---|---|---|---|
| `dr_s_antre` | Antre / Lair | 2 | sort, emplacement allié | bénit (+3/+3) | commune |
| `dr_s_nid_braises` | Nid de braises / Ember Nest | 2 | sort, emplacement allié | bénit (+2 ATQ, Raid) | commune |
| `dr_s_tas_or` | Lit de pièces d'or / Bed of Gold | 3 | sort | bénit tous tes emplacements vides (+1 PV, Armure) | rare |
| `dr_s_fumees_antre` | Fumées de l'antre / Lair Fumes | 2 | sort, emplacement ennemi | piège (2 dégâts, endormie) | commune |
| `dr_kobold_balayeur` | Kobold balayeur / Sweeper Kobold | 1 | 1/2 | mort : bénit son emplacement (+2/+1) | commune |
| `dr_kobold_porte_torche` | Kobold porte-flambeau / Torchbearer Kobold | 2 | 2/2 | entrée : bénit les voisins (+1 ATQ) | commune |
| `dr_dragon_montagne` | Dragon des cimes / Peak Dragon | 6 | 8/10 | +2 ATQ si seul | rare |
| `dr_wyrm_antre` | Wyrm de l'antre / Lair Wyrm | 5 | 7/7 | Rempart | rare |
| `dr_gardienne_nid` | Gardienne du nid / Nest Warden | 4 | 4/6 | entrée : bénit tous tes emplacements vides (+1/+1) | rare |
| `dr_ignaroth` | Ignaroth, Dévoreur de montagnes / Ignaroth, Mountain-Eater | 6 | 9/9 | Raid, +2/+2 si seul | légendaire |

### Illustrations des nouvelles cartes
- **dr_s_antre** — Antre : grotte de montagne vue de l'entrée, un tas d'or brille au fond, un kobold minuscule balaie le seuil en levant les yeux vers une immense ombre de dragon qui approche, air respectueux.
- **dr_s_nid_braises** — Nid de braises : nid de pierres noires plein de braises rougeoyantes, des étincelles montent en spirale, un dragonnet roux s'y étire en baillant, yeux mi-clos.
- **dr_s_tas_or** — Lit de pièces d'or : énorme tas de pièces et de coupes dorées vu en contre-plongée, un kobold à plat ventre au sommet l'égalise avec une pelle, l'air très fier.
- **dr_s_fumees_antre** — Fumées de l'antre : fumée violette épaisse qui sort d'une crevasse, un aventurier humain en armure recule en toussant, les yeux qui pleurent, devant l'entrée d'une grotte.
- **dr_kobold_balayeur** — Kobold balayeur : kobold au casque trop grand qui balaie une dalle de pierre avec un balai plus grand que lui, de dos, regard inquiet par-dessus l'épaule.
- **dr_kobold_porte_torche** — Kobold porte-flambeau : kobold qui brandit deux torches à bout de bras dans un couloir sombre, éclairé par en dessous, sourire nerveux.
- **dr_dragon_montagne** — Dragon des cimes : dragon rubis colossal enroulé autour d'un pic enneigé, ailes repliées, il regarde le spectateur de haut d'un œil mi-clos, nuages à ses pieds.
- **dr_wyrm_antre** — Wyrm de l'antre : wyrm bronze énorme couché devant l'entrée d'une grotte, menton posé sur ses pattes croisées, regard sévère, fumée lente aux naseaux.
- **dr_gardienne_nid** — Gardienne du nid : dragonne émeraude trapue debout sur ses pattes arrière, ailes déployées en bouclier au-dessus de trois œufs, grognement protecteur.
- **dr_ignaroth** — Ignaroth, Dévoreur de montagnes : dragon noir et or gigantesque qui croque le sommet d'une montagne comme un biscuit, des éclats de roche volent, regard affamé et furieux, vu en contre-plongée.

Bilan : 14 cartes retirées, environ 30 réécrites, 10 nouvelles. Il faut donc 10 illustrations : une planche 3×3 et
une case seule, ou une planche 3×4 si on y ajoute deux cartes de pirates.

---

## 2. Pirates : « pièges et abordage » (proposition seule, à valider avant de coder)

### Constat
226 cartes, presque aucun mot-clé hors Raid. 14 créatures dorment le Jour sans raison de thème (contrebandiers,
canonnières, passeurs de rhum…). Taux de victoire : 47,8 %. Le jeu actuel ressemble à celui des Humains (buffs
de voisins, pioche).

### Identité proposée
- **Le pont piégé.** Les pirates préparent le terrain adverse avec des **pièges d'emplacement** : barils de poudre
  (dégâts), filets (sommeil), planches savonnées (−ATQ). Les pièges se cumulent : un baril sur un filet, c'est la
  combinaison maison. Contrairement aux Orcs (gros dégâts) et aux Elfes (sommeil), les Pirates **mélangent**.
- **Abordage** (nouveau mot-clé, à coder) : au corps à corps, la créature peut viser une créature de **2e ligne**
  adverse même si la 1re ligne tient (elle saute par-dessus au grappin), mais jamais le Cœur à travers la 1re ligne.
  Elle reste exposée à la riposte. Ça casse les lignes arrière (tireurs, mages) sans tuer le jeu de placement.
- **Les fantômes seuls dorment le Jour.** On garde le sommeil diurne pour 6 créatures vraiment spectrales. Les 8
  autres reçoivent Abordage ou un piège, avec des stats ramenées à la normale.

### Cartes à changer
**Gardent « Dort le Jour »** (fantômes) : `pi_galion_fantome`, `pi_equipage_fantome`, `pi_canonnier_fantome`,
`pi_galion_maudit`, `pi_spectre_hollandais`, `pi_matelot_spectral` (lui dort la Nuit : il devient diurne, comme un
spectre du midi ? à trancher).

**Perdent le sommeil diurne** :
| Carte | Avant | Après |
|---|---|---|
| `pi_pirate_nuit` | 1 · 3/2, dort le Jour | 1 · 2/1, **Abordage** |
| `pi_pirate_noctambule` | 2 · 4/4, dort le Jour | 2 · 2/3, **Abordage** |
| `pi_passeur_rhum` | 1 · 3/3, dort le Jour | 1 · 1/2, **mort : piège tous les emplacements ennemis vides (−1 ATQ)** |
| `pi_contrebandiere_minuit` | 2 · 3/3, dort le Jour, défausse | 2 · 2/2, entrée : l'adversaire défausse 1 |
| `pi_ecumeur_noir` | 3 · 5/4, dort le Jour | 3 · 3/3, **Abordage**, Raid |
| `pi_canonniere_minuit` | 3 · 5/4, dort le Jour, 2 dégâts | 3 · 2/3, entrée : **piège tous les emplacements ennemis vides (1 dégât)** |
| `pi_ecumeur_brumes` | 4 · 7/7, Raid, dort le Jour | 4 · 4/4, Raid, **Abordage** |
| `pi_contrebandier_chef` | 5 · 7/7, dort le Jour, défausse 2 | 5 · 5/5, entrée : défausse 1, **piège tous les emplacements ennemis vides (endormie)** |
| `pi_galion_contrebande` | 6 · 10/9, dort le Jour, 2 Moussaillons | 6 · 6/7, entrée : **piège tous les emplacements ennemis vides (2 dégâts)** |

**Reçoivent Abordage** (le grappin ou le saut est déjà dans le thème ou l'illustration) : `pi_abordeur`,
`pi_abordeur_chef`, `pi_forban_masque`, `pi_maitre_abordage`, `pi_abordage_final`, `pi_singe_acrobate`,
`pi_flibustier_double_sabre`, `pi_s_grappin_rouille` (sort : devient « donne Abordage et +2 ATQ à un allié »).

**Sorts réécrits en pièges** : `pi_s_fumee_poudre` (−2 ATQ ciblé → piège −2 ATQ, endormie, 1 Lueur),
`pi_coffre_piege` (créature 3 · 2/4 : mort → piège tous les emplacements ennemis vides, 1 dégât).

### Nouvelles cartes (9)
| Id | Nom FR / EN | Coût | Type | Effet | Rareté |
|---|---|---|---|---|---|
| `pi_s_baril_poudre` | Baril de poudre / Powder Keg | 1 | sort, emplacement ennemi | piège (2 dégâts) | commune |
| `pi_s_filet_leste` | Filet lesté / Weighted Net | 2 | sort, emplacement ennemi | piège (endormie, −1 ATQ) | commune |
| `pi_s_planches_savonnees` | Planches savonnées / Soaped Planks | 1 | sort, emplacement ennemi | piège (−2 ATQ) | commune |
| `pi_s_pont_mine` | Pont miné / Mined Deck | 4 | sort | piège tous les emplacements ennemis vides (2 dégâts) | rare |
| `pi_artificiere_cales` | Artificière des cales / Hold Demolitionist | 3 | 2/3 | entrée : piège tous les emplacements ennemis vides (1 dégât) | commune |
| `pi_mousse_tonnelet` | Mousse au tonnelet / Keg-Toting Deckhand | 1 | 1/1 | mort : piège tous les emplacements ennemis vides (1 dégât) | commune |
| `pi_lanceur_grappin` | Lanceur de grappin / Grapnel Thrower | 2 | 2/2 | Abordage | commune |
| `pi_sauteur_vergue` | Sauteur de vergue / Yardarm Leaper | 4 | 4/4 | Abordage, Raid | rare |
| `pi_capitaine_poudre_noire` | Capitaine Poudre-Noire / Captain Blackpowder | 6 | 6/6 | Abordage ; entrée : piège tous les emplacements ennemis vides (2 dégâts, endormie) | légendaire |

### Illustrations des nouvelles cartes
- **pi_s_baril_poudre** — Baril de poudre : baril cerclé de fer posé sur le pont, une mèche qui grésille, un pirate qui s'éloigne sur la pointe des pieds en se bouchant les oreilles, vu de dos.
- **pi_s_filet_leste** — Filet lesté : grand filet de corde aux poids de plomb qui tombe d'une vergue, vu d'en dessous, un matelot ennemi lève la tête bouche bée.
- **pi_s_planches_savonnees** — Planches savonnées : pirate rondouillard qui frotte le pont avec un gros savon et une brosse, des bulles partout, sourire sournois, langue entre les dents.
- **pi_s_pont_mine** — Pont miné : coupe du pont d'un navire, sous les planches une rangée de barils de poudre reliés par une mèche, un rat inquiet assis sur l'un d'eux.
- **pi_artificiere_cales** — Artificière des cales : pirate aux lunettes de soudeur et foulard rouge qui transporte trois barils empilés dans ses bras, de profil, regard concentré, mèches dépassant de ses poches.
- **pi_mousse_tonnelet** — Mousse au tonnelet : tout jeune mousse qui roule un tonnelet plus gros que lui sur le pont, joues gonflées d'effort, chapeau qui glisse.
- **pi_lanceur_grappin** — Lanceur de grappin : pirate trapu qui fait tournoyer un grappin au-dessus de sa tête, plan à hauteur de taille, regard fixé au loin, dents serrées.
- **pi_sauteur_vergue** — Sauteur de vergue : pirate en plein saut, suspendu à une corde depuis une vergue, sabre entre les dents, vu en contre-plongée sur fond de voile.
- **pi_capitaine_poudre_noire** — Capitaine Poudre-Noire : capitaine pirate à la barbe noire tressée de mèches allumées qui fument, tricorne roussi, deux pistolets croisés sur la poitrine, regard féroce vers le spectateur, fumée autour de lui.

### Équilibrage visé
Les pirates sont à 47,8 %. Les pièges ajoutent de la valeur sans corps sur le plateau, et l'abordage menace les
tireurs. Je retirerai des stats aux anciens dormeurs pour viser 50 % au simulateur.

---

## À trancher
1. **Dragons** : d'accord pour les 14 retraits (non collectibles, migration, remboursement), les réécritures et les 10 nouvelles cartes ?
2. **Pirates** : d'accord pour le mot-clé Abordage (2e ligne visable, Cœur non) et la liste de changements ?
3. Le Matelot spectral (qui dort la Nuit) : on le garde tel quel ?
