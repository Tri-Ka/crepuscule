# Héros cachés

- Les héros cachés sont déclarés séparément des adversaires des campagnes existantes. Leur déblocage dépend du dernier chapitre gagné de l'histoire de leur faction, dans `crepuscule.histoires`.
- Varn repenti, distinct du général Varn adverse, utilise Ombre disciplinée : pour 3 Lueurs, −1 ATQ à une créature ennemie et une pioche, une fois par tour. Son cadre est humain ; les textures propres se replient sur Varn puis Brandon si elles manquent. Les portraits Varn sont absents actuellement.
- Le choix affiche une silhouette et les conditions de déblocage ; la victoire finale annonce le nouveau héros. La sélection sauvegardée est vérifiée à la reprise.
- Les listes de campagnes et d'administration conservent leurs trois adversaires fixes ; les profils et historiques utilisent le registre commun. Le choix de l'adversaire solo inclut les héros cachés débloqués.
- Serveur examiné en lecture : `checkDeck` valide l'identifiant et la faction par `HERO_BY_ID` importé de `src/heroes.ts` ; il accepte donc le nouvel identifiant quand ce code partagé est installé, sans contrôler le déblocage côté serveur. Aucun fichier serveur modifié.
- Vérifications : `node build-web.mjs` et `npm run check` réussis ; contrôle ciblé du verrouillage, du dernier chapitre et des listes réussi. Pas de validation visuelle interactive.
