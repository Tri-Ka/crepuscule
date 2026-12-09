#!/usr/bin/env bash
# Met le jeu en ligne sur alwaysdata (https://crepuscule.alwaysdata.net, compte « crepuscule ») : construit dist/ puis envoie dist/ et server/ dans ~/crepuscule/ (les comptes,
# dans ~/crepuscule/data/, ne sont jamais touchés). Clé SSH : ~/.ssh/crepuscule_deploy (autorisée une fois avec ssh-copy-id).
# Usage (depuis jeu-cartes/) : ./deploy.sh   (vérifie les types avant d'envoyer) ; ./deploy.sh --tests pour lancer aussi tous les tests
set -euo pipefail
HOST="${DEPLOY_HOST:-crepuscule@ssh-crepuscule.alwaysdata.net}"
KEY="$HOME/.ssh/crepuscule_deploy"
# rien ne part si les types sont faux (moins d'une seconde) ; ./deploy.sh --tests lance aussi tous les tests (≈ 1 min 30)
if [ "${1:-}" = "--tests" ]; then npm test; else npx tsc --noEmit -p .; fi
node build-web.mjs
ssh -i "$KEY" -o StrictHostKeyChecking=accept-new "$HOST" 'mkdir -p ~/crepuscule/data'
# outils locaux (avis-sons.html) : jamais en ligne, et retirés du serveur s'ils y étaient
rsync -az --delete --exclude 'dist/avis-sons.html' --exclude 'dist/essais-sons' --delete-excluded -e "ssh -i $KEY" dist server src package.json "$HOST:~/crepuscule/"
echo "Envoyé. Redémarre le site depuis l'admin alwaysdata si le serveur a changé."
