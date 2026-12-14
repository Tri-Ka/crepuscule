// Lancement d'une partie avec le deck actif, sans repasser par le choix du peuple, du héros et du deck
// (façon Clash Royale : le deck de combat est toujours prêt, on n'a plus qu'à jouer).
// Le deck actif se change depuis l'accueil (médaillon du deck) ou la Collection.
import type * as Phaser from 'phaser';
import { HERO_BY_ID } from '../heroes.ts';
import { foeOf } from './campaign.ts';
import { sendDuel } from './friends.ts';
import { openFriends } from './friends-win.ts';
import { openPlayMenu } from './online.ts';
import { chooseOpponent } from './opponent.ts';
import { loadActive, state } from './state.ts';

/** Données passées à la scène de partie. */
type PlayData = { code?: string; opp?: string; campaign?: string };

/** Passe à la partie en fondu. */
function startPlay(scene: Phaser.Scene, data: PlayData) {
    scene.cameras.main.fadeOut(220, 5, 6, 10);
    scene.time.delayedCall(230, () => scene.scene.start('play', data));
}

/**
 * Lance la partie avec le deck et le héros déjà chargés dans `state`, selon le mode en cours :
 * duel entre amis, combat de campagne, partie en ligne ou solo contre l'ordinateur.
 *
 * @param scene    scène d'où l'on part
 * @param onError  message à afficher si le duel entre amis n'a pas pu partir
 */
export async function launch(scene: Phaser.Scene, onError: (msg: string) => void = () => undefined) {
    // duel entre amis : le défi (ou l'acceptation) part avec ce deck et ce héros
    if (state.duel) {
        const err = await sendDuel(state.deck, state.hero);
        if (err) onError(err);
        return;
    }
    // campagne : le héros adverse est déjà choisi
    const foe = state.mode === 'campagne' && state.campaign ? (foeOf(state.campaign)?.hero ?? state.campaign) : '';
    if (foe && HERO_BY_ID[foe]) {
        startPlay(scene, { campaign: HERO_BY_ID[foe].id });
        return;
    }
    if (state.mode === 'multi') {
        openPlayMenu(
            state.deck,
            state.hero,
            null,
            (code) => startPlay(scene, { code }),
            () => openFriends(scene),
        );
        return;
    }
    // solo : adversaire choisi ou au hasard
    chooseOpponent(scene, (h) => startPlay(scene, h ? { opp: h } : {}));
}

/** Ouvre l'éditeur du deck actif : ← y ramène à « Mes decks ». */
export function openActiveDeck(scene: Phaser.Scene) {
    loadActive();
    state.browse = true;
    state.storyReturn = null;
    state.deckBack = 'decks';
    state.editorAction = 'play';
    scene.scene.start('deck');
}

/**
 * Joue tout de suite avec le deck actif. S'il n'est pas jouable (incomplet, cartes perdues…), on ouvre son éditeur :
 * le bouton « Jouer » de l'éditeur reprendra le même mode.
 */
export function playActive(scene: Phaser.Scene, onError?: (msg: string) => void) {
    if (!loadActive()) {
        state.browse = true;
        state.storyReturn = null;
        state.deckBack = 'decks';
        state.editorAction = 'play';
        scene.scene.start('deck');
        return;
    }
    void launch(scene, onError);
}
