# Serveur — architecture

Node 22.18+ sans dépendance npm. Le serveur lit directement le moteur TypeScript du jeu (`src/engine.ts`) pour
arbitrer les parties en ligne. Point d'entrée : `node server/index.mjs` (réglages dans `config.mjs`).

## Les couches

```
requête HTTP
   │
   ▼
http/router.mjs        préfixe d'URL, choix de la route, session, limite d'essais, erreurs
http/routes.mjs        LA TABLE DE TOUTES LES ROUTES (méthode, chemin, accès, contrôleur)
   │
   ▼
controllers/           lisent la requête, appellent UN service, traduisent le résultat (FR/EN) en réponse HTTP
   │
   ▼
services/              règles du jeu et des comptes ; ne connaissent ni HTTP ni le disque
   │            │
   │            ▼
   │         domain/   règles pures (mots de passe, codes, trophées, amis, salons…) : aucun accès extérieur
   ▼
repositories/          SEULE couche qui sait où vivent les données (aujourd'hui : fichiers JSON)
```

**Règle de dépendance** : chaque couche n'appelle que celle du dessous. Un contrôleur ne touche jamais un
repository ; un service ne voit jamais `req`/`res` ; seul `repositories/` importe `node:fs` pour les données
(`http/static.mjs` lit `dist/`, ce sont les fichiers du jeu, pas des données).

| Dossier | Contenu |
| --- | --- |
| `domain/` | `types.mjs` (forme de User, Room, Session, ServiceResult), `password`, `email` (codes à 6 chiffres), `session` (jetons), `friends`, `trophies` (barème), `room` (deck valide, vue d'un salon), `save` (clés de la sauvegarde du jeu), `text` (nettoyage des entrées), `result` (`ok()` / `fail()`) |
| `services/` | une classe par sujet : `AuthService` (connexion, récupération), `AccountService` (e-mail, mot de passe, question secrète), `SaveService`, `GameEventService` (événements déclarés par le jeu), `RankingService` (trophées, classement), `StatsService` (bilans tirés du journal), `ProfileService`, `FriendService`, `RoomService` (parties en ligne), `AdminService` ; `presence.mjs` (présence et invitations en mémoire), `mailer.mjs` ; `index.mjs` les assemble |
| `controllers/` | une classe par espace : `AuthController`, `AccountController`, `FriendsController`, `RoomsController`, `AdminController` ; chacun a sa table de messages d'erreur |
| `repositories/` | `index.mjs` (contrats et choix du stockage), `json/` (implémentation fichiers) |

## Comment les erreurs remontent

Un service renvoie `ok(données)` ou `fail('code_erreur')`. Le contrôleur passe ce résultat à `sendResult()`
(`http/respond.mjs`) avec sa table `{ code_erreur: { status, fr, en, field? } }`. Les textes affichés aux joueurs
ne vivent donc que dans les contrôleurs, les règles ne vivent que dans les services et `domain/`.

## Ajouter une route

1. La logique dans le service concerné (ou un nouveau service ajouté dans `services/index.mjs`).
2. Une méthode dans le contrôleur : lire le corps, appeler le service, `sendResult()`.
3. Les messages d'erreur dans la table du contrôleur.
4. Une ligne dans `http/routes.mjs`.
5. Un cas dans `server/test/api-smoke.mjs`, puis `node server/test/api-smoke.mjs --update` après avoir vérifié la sortie.

## Brancher une base de données

1. Écrire `repositories/sql/` avec les mêmes méthodes que les contrats documentés en tête de
   `repositories/index.mjs` (`UserRepo`, `RoomRepo`, `EventRepo`, `SaveHistoryRepo`, `FlagRepo`).
2. L'ajouter dans `createRepos()`.
3. Lancer avec `STORE=sql`.

Les services appellent déjà tous les repositories avec `await` : des méthodes qui renvoient des promesses
fonctionnent sans rien changer ailleurs. Seule contrainte : `RoomRepo.get()` doit renvoyer le même objet pour un
même salon tant qu'il est en cours (les attentes longues des deux joueurs le partagent) — garder un cache mémoire.

## Vérifier qu'on n'a rien cassé

`node server/test/api-smoke.mjs` lance le serveur sur un dossier vide, joue 109 étapes (comptes, sauvegarde,
amis, partie en ligne, admin) et compare chaque réponse à `server/test/api-smoke.snap.json`.
Mise en forme : `npm run format:server` (Prettier, 4 espaces, 120 colonnes).

## Points faibles connus (non corrigés, à traiter à part)

- **Le serveur fait confiance au navigateur pour l'économie** : gemmes, cartes et packs sont calculés dans le jeu
  puis envoyés tels quels dans la sauvegarde (`PUT /api/save`). N'importe qui peut se donner des gemmes. Il faudra
  déplacer l'achat de packs, les récompenses et les reventes dans des services serveur.
- **La sauvegarde est un sac de clés du localStorage** (textes JSON) : illisible pour une base de données. À
  remplacer par un vrai modèle (collection, decks, progression) avant de brancher une base.
- **Lectures disque synchrones** dans les repositories JSON : elles bloquent le serveur pendant la lecture.
- **`users.list()` relit tous les comptes** (classement toutes les 30 s, admin, premiers index) et les bilans
  relisent tout le journal : à remplacer par des requêtes indexées avec une base.
- **Pas de verrou** : deux requêtes qui modifient le même compte en même temps peuvent s'écraser (amis, trophées).
  La sauvegarde du jeu, elle, est protégée par sa version.
- Les salons terminés restent en mémoire jusqu'au redémarrage.
