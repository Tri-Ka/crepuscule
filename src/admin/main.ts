// Espace admin (dist/admin.html) : page à part, réservée aux comptes de rôle « admin ».
// Utilise la session du jeu (même jeton dans le localStorage) et les routes /api/admin/* du serveur.
//
// Organisation :
//   core/   outils communs (API, DOM et fenêtres, mise en page, tableaux, graphiques, cartes modifiées)
//   views/  une page par rubrique de la barre latérale
// Adresses (après #) : '' tableau de bord, equilibrage, economie, joueurs, joueur/<pseudo>, cartes, carte/<id>,
// campagne, histoires, defis, journal.

import { ALL_CARDS } from '../cards/index.ts';
import { ApiError, currentPseudo } from './core/api.ts';
import { loadLabels, loadOverrides } from './core/card-data.ts';
import { esc, view } from './core/dom.ts';
import { mountShell } from './core/layout.ts';
import { autosizeTextareas } from './core/autosize.ts';
import { balance } from './views/balance.ts';
import { heroEditor, heroes } from './views/heroes.ts';
import { factionEditor, factions } from './views/factions.ts';
import { cardEditor } from './views/card-editor.ts';
import { cards } from './views/cards.ts';
import { campaign, stories } from './views/content.ts';
import { challengeEditor, challenges } from './views/challenges.ts';
import { dashboard } from './views/dashboard.ts';
import { economy } from './views/economy.ts';
import { journal } from './views/journal.ts';
import { visuals } from './views/visuals.ts';
import { texts } from './views/texts.ts';
import { campaignEditor, campaignList } from './views/campaign-editor.ts';
import { player } from './views/player.ts';
import { players } from './views/players.ts';

/** Pages simples : adresse → fonction d'affichage. */
const PAGES: Record<string, () => Promise<void>> = {
    '': dashboard,
    equilibrage: balance,
    economie: economy,
    joueurs: players,
    cartes: cards,
    heros: heroes,
    peuples: factions,
    campagne: campaign,
    histoires: stories,
    defis: challenges,
    visuels: visuals,
    textes: texts,
    editeur: campaignList,
    journal,
};

/** Pages avec un paramètre : préfixe → fonction d'affichage. */
const DETAIL_PAGES: Record<string, (param: string) => Promise<void>> = {
    'joueur/': player,
    'carte/': cardEditor,
    'heros/': heroEditor,
    'peuple/': factionEditor,
    'edition/': campaignEditor,
    'defi/': challengeEditor,
};

/** Numéro de l'affichage en cours (un affichage plus ancien qui finit après ne remplace rien). */
let navigation = 0;

/** Affiche la page de l'adresse courante. */
async function route(): Promise<void> {
    const hash = decodeURIComponent(location.hash.slice(1));
    const mine = ++navigation;
    const prefix = Object.keys(DETAIL_PAGES).find((p) => hash.startsWith(p));

    view().classList.add('charge');

    try {
        if (prefix) {
            await DETAIL_PAGES[prefix](hash.slice(prefix.length));
        } else {
            await (PAGES[hash] ?? dashboard)();
        }
    } catch (error) {
        if (mine === navigation) {
            showError(error as ApiError);
        }
    } finally {
        view().classList.remove('charge');
    }

    window.scrollTo(0, 0);
}

/** Erreur d'affichage : refus d'accès (pas connecté, pas admin) ou message dans la page. */
function showError(error: ApiError): void {
    if (error.status === 401 || error.status === 403) {
        document.body.innerHTML = `<div class="refus">
            <h1>Espace admin</h1>
            <p>${error.status === 401 ? 'Connecte-toi d’abord dans le jeu avec un compte admin.' : 'Ce compte n’est pas admin.'}</p>
            <a class="btn primaire" href="./">Aller au jeu</a>
        </div>`;
        return;
    }

    view().innerHTML = `<p class="alerte">${esc(error.message)}</p>`;
}

/** Démarrage : coquille, cartes modifiées, première page. */
async function start(): Promise<void> {
    mountShell(await currentPseudo());
    autosizeTextareas();

    try {
        await Promise.all([loadOverrides(), loadLabels()]);
    } catch (error) {
        showError(error as ApiError);
        return;
    }

    window.addEventListener('hashchange', () => void route());
    await route();
}

void start();
