// Mise en place d'une partie contre l'ordinateur, commune au jeu et au serveur.
//
// Sur un compte en ligne, c'est le SERVEUR qui crée la partie (et fait jouer l'ordinateur) : le jeu ne fait qu'envoyer
// ses coups. Hors ligne (artifact, fichier local), le jeu la crée lui-même avec la même fonction.
//
// Ce qui est décidé ici : l'adversaire (héros de campagne, chapitre d'histoire, défi, héros choisi ou tiré au sort),
// son deck, qui commence, les bonus de l'adversaire (Cœur, Lueur max), et sa main de départ.

import { CONFIG } from '../config.ts';
import { autoMulligan, newGame, type Rng } from '../engine.ts';
import { randomDeck } from '../sim.ts';
import { HERO_BY_ID, HEROES_OF } from '../heroes.ts';
import { FACTION_IDS } from '../factions.ts';
import { CHALLENGE_BY_ID } from '../challenges.ts';
import type { Faction, GameState } from '../types.ts';
import { foeDeck, foeOf, stepDeck } from './campaign.ts';
import { setupOf } from './challenges.ts';
import { storyChapter } from './faction-stories.ts';

/** Ce que le joueur demande en lançant la partie. */
export interface BotStart {
    /** Campagne : héros à affronter, ou chapitre d'histoire de faction. */
    campaign?: string;
    /** Défi (src/challenges.ts). */
    challenge?: string;
    /** Partie libre : héros adverse choisi (sinon tiré au sort). */
    opp?: string;
}

/** Partie prête à jouer (mains de départ tirées, celle de l'ordinateur déjà choisie). */
export interface BotGame {
    g: GameState;
    /** Place du joueur (0 : il commence). */
    me: 0 | 1;
    oppFaction: Faction;
    /** Deck et héros joués par le joueur (ceux du défi s'il en impose). */
    deck: string[];
    hero: string;
}

/**
 * Le joueur doit-il jouer un deck imposé ? (défi : deck et héros fixés des deux côtés)
 *
 * @returns Le deck et le héros imposés, ou null.
 */
export function imposedDeck(start: BotStart): { cards: string[]; hero: string } | null {
    const challenge = start.challenge ? CHALLENGE_BY_ID[start.challenge] : null;
    const setup = challenge ? setupOf(challenge.id) : null;

    return setup ? { cards: setup.cards, hero: setup.hero } : null;
}

/**
 * Crée la partie. L'ordre des tirages (`rng`) est fixe : la même graine donne la même partie.
 *
 * @param start  Mode de jeu demandé.
 * @param deck   Deck du joueur (ignoré si le défi en impose un).
 * @param hero   Héros du joueur (idem).
 * @param rng    Hasard de la partie.
 */
export function createBotGame(start: BotStart, deck: string[], hero: string, rng: Rng): BotGame {
    const story = storyChapter(start.campaign);
    const foe = start.campaign && !story ? foeOf(start.campaign) : null;
    const challenge = start.challenge ? CHALLENGE_BY_ID[start.challenge] : null;
    const setup = challenge ? setupOf(challenge.id) : null;

    const myDeck = setup ? setup.cards : deck;
    const myHero = setup ? setup.hero : hero;

    // adversaire : chapitre d'histoire, défi, héros de campagne, héros choisi, ou faction tirée au sort (miroir possible)
    const chosen = story
        ? story.foe
        : challenge
          ? challenge.foe
          : foe
            ? foe.hero
            : start.opp && HERO_BY_ID[start.opp]
              ? start.opp
              : '';
    const oppFaction = chosen ? HERO_BY_ID[chosen].faction : FACTION_IDS[Math.floor(rng() * FACTION_IDS.length)];

    const fixedDeck = story
        ? story.deck?.length
            ? story.deck
            : foeDeck(story.foe, story.heart !== undefined)
        : challenge
          ? foeDeck(challenge.foe)
          : foe
            ? stepDeck(foe)
            : [];
    const oppDeck = fixedDeck.length === CONFIG.DECK_SIZE ? fixedDeck : randomDeck(oppFaction, rng).cards;

    const me: 0 | 1 = rng() < 0.5 ? 0 : 1;
    const oppHeroes = HEROES_OF(oppFaction);
    const oppHero = chosen || oppHeroes[Math.floor(rng() * oppHeroes.length)].id;

    const g = newGame(
        me === 0 ? myDeck : oppDeck,
        me === 0 ? oppDeck : myDeck,
        rng,
        me === 0 ? [myHero, oppHero] : [oppHero, myHero],
    );

    // bonus de l'adversaire : Cœur plus solide, Lueur maximum en plus
    const opp = g.players[1 - me];
    const bonus = story
        ? { heart: story.heart, mana: story.mana }
        : setup
          ? { heart: setup.heart, mana: setup.mana }
          : foe
            ? { heart: foe.chapter.heart, mana: foe.chapter.mana }
            : null;
    if (bonus?.heart) {
        opp.heart = opp.maxHeart = bonus.heart;
    }
    if (bonus?.mana) {
        opp.manaCap = CONFIG.MAX_MANA + bonus.mana;
    }

    // malus ou bonus du joueur pour cette étape
    const step = story ?? foe?.chapter;
    const mine = g.players[me];
    if (step?.playerHeart) {
        mine.heart = mine.maxHeart = step.playerHeart;
    }
    if (step?.playerMana) {
        mine.manaCap = CONFIG.MAX_MANA + step.playerMana;
    }

    autoMulligan(g, (1 - me) as 0 | 1, rng);

    return { g, me, oppFaction, deck: myDeck, hero: myHero };
}
