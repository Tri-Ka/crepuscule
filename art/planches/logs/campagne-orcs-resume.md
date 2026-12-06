# Campagne orque : Les Cendres de la steppe

Cinq chapitres bilingues, dialogues, scènes, intro et épilogue ; progression et récompenses via le système des histoires de factions. Adversaires humains et elfes ; seul le Haut-Paladin Solmar possède un Cœur renforcé. La Chamane des cendres devient jouable après la victoire finale. Récompenses : gemmes, deux packs orcs, la Gardienne des braises (rare), l’Étendard des cendres (légendaire), cinq trophées et le titre Voix de la steppe. Les deux cartes sont exclusives.

Les illustrations manquantes utilisent des replis. Les trophées utilisent le trophée générique ; les portraits utilisent Aube et Zog. Aucun fichier dans server/ n’a été modifié, aucune image n’a été générée et aucun déploiement n’a été effectué.

Prompts à lancer :
- `art/prompts/histoire-orcs.txt`
- `art/prompts/histoire-orcs-2.txt`
- `art/prompts/fullart-histoire-orcs.txt`
- `art/prompts/heros-paladin.txt`
- `art/prompts/heros-chamane-cendres.txt`

Les manifestes correspondants se trouvent dans `art/planches/`. Découper les planches après génération avec le processus habituel du projet.

Vérifications : `source ~/.nvm/nvm.sh; node build-web.mjs` terminé avec succès ; `npm run check` terminé avec succès (le contrôle signale aussi des écarts de barème existants). Aucun test visuel interactif effectué.

FINI-ORCS
