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
| `services/` | une classe par sujet : `AuthService` (connexion, récupération), `AccountService` (e-mail, mot de passe, question secrète), `SaveService`, `GameEventService` (événements déclarés par le jeu), `RankingService` (trophées, classement), `StatsService` (bilans tirés du journal), `ProfileService`, `FriendService`, `RoomService` (parties en ligne), `AdminService`, `AnalyticsService` (graphiques de l'admin : activité, équilibrage, économie), `CardService` (cartes modifiées depuis l'admin) ; `presence.mjs` (présence et invitations en mémoire), `mailer.mjs` ; `index.mjs` les assemble |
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
   `repositories/index.mjs` (`UserRepo`, `RoomRepo`, `EventRepo`, `SaveHistoryRepo`, `FlagRepo`, `CardRepo`).
2. L'ajouter dans `createRepos()`.
3. Lancer avec `STORE=sql`.

Toutes les méthodes des repositories renvoient des promesses et les services les attendent : rien d'autre ne
change. Seule contrainte, à garder absolument : **un seul objet par compte et par salon**. `UserRepo.get()` et
`RoomRepo.get()` renvoient le même objet à toutes les requêtes tant qu'il sert ; c'est ce qui empêche deux
requêtes simultanées sur le même compte de s'écraser (et les attentes longues des deux joueurs partagent le
salon). Avec une base : garder ce cache mémoire, ou poser de vrais verrous / transactions.

## Accès au disque

Tout est asynchrone (`node:fs/promises`) : le serveur répond aux autres joueurs pendant qu'un fichier est lu ou
écrit. Les écritures d'un même fichier passent l'une après l'autre, chacune atomique (fichier temporaire puis
renommage). Les comptes restent en mémoire 30 minutes après leur dernier usage. Si un autre programme modifie
un compte pendant que le serveur tourne (`role.mjs`), la date du fichier change et le serveur recopie le
nouveau contenu dans son objet en mémoire.

## Ce que le serveur arbitre (le jeu ne fait que demander)

- **Économie** : gemmes, cartes possédées, packs en attente et cadeau du jour vivent dans la collection de la
  sauvegarde, mais seul le serveur les modifie (`domain/wallet.mjs`, `keepServerWallet` remplace ces champs à
  chaque sauvegarde envoyée). Achats, reventes et récompenses passent par `services/economy-service.mjs`.
- **Parties contre l'ordinateur** : des salons comme les autres (`room.bot`). Le jeu envoie ses coups ; le serveur
  crée la partie (`src/game/bot-game.ts`, même code qu'hors ligne), fait jouer l'ordinateur et paie la victoire.
  L'ordinateur réfléchit dans quelques fils de calcul partagés par toutes les parties (`services/bot-brain.mjs`,
  `workers/bot-worker.mjs`, réglage `BOT_THREADS`, 2 par défaut ; ≈ 1,5 s de calcul par partie).
- **Armée** : au lancement d'une partie, le deck doit être fait de cartes possédées et le héros débloqué
  (`domain/room.mjs`, `armyProblem`) ; les héros de boss ne sont pas jouables.
- **Quêtes** : à la fin de chaque partie arbitrée, le serveur la rejoue (`src/game/game-tally.ts`) et fait avancer
  le carnet de quêtes du joueur (`src/game/quest-book.ts`, rangé avec le porte-monnaie). Une quête ne se paie que
  si elle est finie dans ce carnet. Le jour est celui du joueur (en-tête `X-Tz`, `domain/timezone.mjs`).
- **Profil public** : héros battus, défis, histoires et titre sont lus dans les récompenses notées par le serveur
  (`user.claims`) ; les compteurs des hauts faits dans `user.stats` (`domain/player-stats.mjs`, repris une fois de
  la sauvegarde puis tenus par le serveur).
- **Cartes cachées** : chaque joueur reçoit une vue de la partie sans la main ni la pioche adverses, ni l'ordre de sa
  propre pioche (`src/hidden.ts`, `redactFor`). Chaque coup enregistré note ce qu'il dévoile à chacun (la carte
  jouée par l'adversaire, les cartes piochées) ; le jeu les pose avant de rejouer le coup, puis se recale sur la vue.
- **Salons** : une partie finie est effacée 10 min après ; un ménage horaire efface aussi les salons abandonnés
  depuis 2 jours (`RoomService.sweepRooms`).

Règle : un calcul utile aux deux côtés (règles d'ouverture, récompenses, quêtes, compteurs) est écrit une seule
fois dans `src/` en fonction pure, et importé par le jeu comme par le serveur.

## Vérifier qu'on n'a rien cassé

`npm test` lance tout : vérification des types (`tsc`), puis les tests du serveur. `./deploy.sh` le lance avant
d'envoyer et s'arrête au premier échec.

- `server/test/legal-moves.mjs` : aucun vrai coup refusé, les coups tricheurs refusés.
- `server/test/api-smoke.mjs` lance le serveur sur un dossier vide, joue chaque route (comptes, sauvegarde,
  économie, amis, partie en ligne, admin) et compare chaque réponse à `server/test/api-smoke.snap.json`
  (`--update` pour réécrire l'instantané après un changement voulu).
- `server/test/concurrency.mjs` envoie des requêtes simultanées sur un même compte et vérifie qu'aucune ne se perd.
- `server/test/bot-game.mjs` : partie entière contre la vraie IA, quêtes comptées par le serveur, récompenses
  payées une seule fois, armées et adversaires verrouillés refusés.

Mise en forme : `npm run format` (Prettier, 4 espaces, 120 colonnes).

## Points faibles connus (non corrigés, à traiter à part)

- **La sauvegarde est un sac de clés du localStorage** (textes JSON) : illisible pour une base de données. À
  remplacer par un vrai modèle (collection, decks, progression) avant de brancher une base.
- **`users.list()` relit tous les comptes** (classement toutes les 30 s, admin, premiers index) et les bilans
  relisent tout le journal : à remplacer par des requêtes indexées avec une base.

## Cartes modifiées depuis l'admin

- Les changements (nom, peuple, valeurs, effets, texte, métadonnées) vivent dans `DATA_DIR/cards/overrides.json`,
  les illustrations envoyées dans `DATA_DIR/cards/art/` (servies sous `/art/custom/`).
- `src/cards/overrides.ts` vérifie et applique ces changements par-dessus les cartes du code ; le serveur les
  applique au démarrage, les fils de l'ordinateur les reçoivent avec leur coup, le jeu les charge par `GET api/cards`.
- Remettre une carte à son origine = enregistrer un changement vide : rien n'est jamais écrit dans `src/`.
- Chaque retouche porte une version « x.y » : x = version du code de la carte (`src/cards/versions.ts`), y = retouches
  sur cette version. Une retouche faite sur un x plus ancien que le code est « dépassée » : ses champs de règles sont
  ignorés (le code gagne), son nom, son illustration et ses réglages d'affichage restent. Les retouches d'avant le
  versioning sont tamponnées x.1 au démarrage du serveur (rien n'est perdu).
