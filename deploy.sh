#!/usr/bin/env bash
# Met le jeu en ligne sur alwaysdata (https://crepuscule.alwaysdata.net, compte « crepuscule ») : construit dist/ puis envoie dist/ et server/ dans ~/crepuscule/ (les comptes,
# dans ~/crepuscule/data/, ne sont jamais touchés). Clé SSH : ~/.ssh/crepuscule_deploy (autorisée une fois avec ssh-copy-id).
# Usage (depuis jeu-cartes/) : ./deploy.sh   (lance d'abord npm test : rien n'est envoyé si un contrôle échoue)
set -euo pipefail
HOST="${DEPLOY_HOST:-crepuscule@ssh-crepuscule.alwaysdata.net}"
KEY="$HOME/.ssh/crepuscule_deploy"
# rien ne part si un contrôle échoue (types, tests du serveur) ; DEPLOY_SANS_TESTS=1 pour passer outre en urgence
if [ "${DEPLOY_SANS_TESTS:-}" != "1" ]; then npm test; fi
node build-web.mjs
ssh -i "$KEY" -o StrictHostKeyChecking=accept-new "$HOST" 'mkdir -p ~/crepuscule/data'
# outils locaux (avis-sons.html) : jamais en ligne, et retirés du serveur s'ils y étaient
rsync -az --delete --exclude 'dist/avis-sons.html' --delete-excluded -e "ssh -i $KEY" dist server src package.json "$HOST:~/crepuscule/"
echo "Envoyé. Redémarre le site depuis l'admin alwaysdata si le serveur a changé."
