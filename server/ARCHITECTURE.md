# Architecture du serveur

```text
HTTP (routeur → contrôleurs) → services → repositories → stockage
                                 ↘ domain (règles et constantes communes)
```

`server/index.mjs` assemble les dépôts, les services et le routeur. Les contrôleurs
lisent la requête, choisissent les messages FR/EN et les codes HTTP ; les services
portent la logique et renvoient des résultats ou des codes d'erreur. Un service ne
reçoit ni requête ni réponse HTTP et n'accède pas directement au système de fichiers.
Les appels aux dépôts sont attendus avec `await`.

Pour ajouter une route, déclarer sa méthode, son chemin, son accès et sa limite dans
`http/router.mjs`, puis ajouter le gestionnaire dans le contrôleur concerné. Placer
la logique dans un service créé par `services/index.mjs`, et traduire son résultat
en réponse HTTP dans le contrôleur.

Les routes de salon, d'administration, d'authentification et d'amis sont
associées explicitement à leurs gestionnaires. Les réponses des services de ces
contrôleurs sont traduites par `http/respond.mjs`, qui centralise aussi le choix
de la langue et l'adresse publique utilisée dans les courriels.

Pour ajouter un stockage SQL, créer les implémentations dans `repositories/sql/` en
respectant le contrat en tête de `repositories/index.mjs`, y compris les résultats,
l'ordre des écritures et du journal. Adapter ensuite `createRepos` pour sélectionner
ces implémentations avec `STORE=sql`, configurer la connexion et vérifier les mêmes
parcours que pour JSON. Aujourd'hui seul `STORE=json` est disponible.

Points faibles connus, non corrigés : la sauvegarde envoyée par le client est crue ;
les lectures disque sont synchrones ; `users.list()` relit tous les comptes ; les
lectures et agrégations du journal peuvent le relire en entier.
