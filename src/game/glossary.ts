// Lexique : tous les termes du jeu, toujours accessibles par le bouton « ? » des en-têtes.
// Fenêtre du jeu (modal() de ui.ts) qui défile, avec un champ de recherche.

import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { FONT_BODY, LAND, modal, type ModalWin, text, textField, topScene, W } from './ui.ts';
import { CONFIG } from '../config.ts';
import { BOT_WIN_GEMS, PACK_PRICE, REFUND, WIN_GEMS } from './collection.ts';

interface Term {
    name: string;
    icon?: string;
    text: string;
}
const C = CONFIG;

const SECTIONS: [string, Term[]][] = [
    [
        L('Ressources', 'Resources'),
        [
            {
                name: L('Lueur', 'Glimmer'),
                icon: 'i_lueur',
                text: L(
                    `Ce qui paie les cartes et le pouvoir du héros. 1 au premier tour, +1 par tour, jusqu'à ${C.MAX_MANA}. Elle se recharge à chaque tour.`,
                    `What pays for your cards and your hero power. 1 on the first turn, +1 per turn, up to ${C.MAX_MANA}. It refills every turn.`,
                ),
            },
            {
                name: L('Cœur', 'Heart'),
                icon: 'i_coeur',
                text: L(
                    `Les points de vie de ton héros : ${C.HEART}. Chaque coup qui l'atteint retire 1 PV, quelle que soit la force de l'attaque. À 0, la partie est perdue.`,
                    `Your hero's hit points: ${C.HEART}. Every blow that reaches it takes 1 HP, however strong the attack. At 0, you lose the game.`,
                ),
            },
            {
                name: L('Pioche et usure', 'Deck and fatigue'),
                icon: 'dos_carte',
                text: L(
                    `Tu pioches une carte au début de chaque tour. Quand ta pioche est vide, tu perds ${C.FATIGUE} PV de Cœur par tour à la place.`,
                    `You draw a card at the start of each turn. When your deck is empty, you lose ${C.FATIGUE} Heart HP per turn instead.`,
                ),
            },
            {
                name: L('Piocher (ravitaillement)', 'Draw (supply)'),
                icon: 'dos_carte',
                text: L(
                    'Toucher ta pioche pendant ton tour permet de piocher une carte de plus, contre de la Lueur, autant de fois que tu peux payer.',
                    'Tap your deck during your turn to draw one more card for some Glimmer, as many times as you can pay.',
                ),
            },
        ],
    ],
    [
        L('Plateau', 'Board'),
        [
            {
                name: L('1re ligne', 'Front row'),
                icon: 'emplacement',
                text: L(
                    `La ligne de devant (${C.ROW_SIZE} emplacements). Tant qu'elle tient, les attaques au corps à corps ne peuvent viser qu'elle.`,
                    `The row up front (${C.ROW_SIZE} slots). As long as it holds, melee attacks can only target it.`,
                ),
            },
            {
                name: L('2e ligne', 'Back row'),
                icon: 'emplacement',
                text: L(
                    'La ligne de derrière. Une créature y est protégée seulement si une créature se tient devant elle, dans la même colonne ; sinon elle est à découvert et attaquable au corps à corps.',
                    'The row behind. A creature there is protected only if a creature stands in front of it, in the same column; otherwise it is exposed and can be attacked in melee.',
                ),
            },
            {
                name: L('À découvert', 'Exposed'),
                text: L(
                    'Une créature de 2e ligne sans personne devant elle dans sa colonne : elle peut être attaquée au corps à corps comme la 1re ligne.',
                    'A back-row creature with nobody in front of it in its column: it can be attacked in melee just like the front row.',
                ),
            },
            {
                name: L('Brèche', 'Breach'),
                icon: 'i_danger',
                text: L(
                    'Une colonne vide sur les deux lignes. Dès qu’il y en a une, n’importe quelle créature adverse peut frapper ton Cœur. Le panneau danger sur l’avatar du héros le signale.',
                    'A column empty in both rows. As soon as there is one, any enemy creature can hit your Heart. The danger sign on your hero’s portrait warns you.',
                ),
            },
            {
                name: L('Piège', 'Trap'),
                icon: 'i_danger',
                text: L(
                    'Marque posée par l’adversaire sur un de tes emplacements vides (cadre rouge). La prochaine créature que tu y poses, invoques ou déplaces en subit l’effet (dégâts, malus, poison, sommeil), puis le piège disparaît. Touche l’emplacement pour savoir ce qui l’attend.',
                    'A mark your opponent places on one of your empty slots (red frame). The next creature you play, summon or move there suffers its effect (damage, malus, poison, sleep), then the trap disappears. Tap the slot to see what awaits.',
                ),
            },
            {
                name: L('Bénédiction', 'Blessing'),
                icon: 'emplacement',
                text: L(
                    'Marque posée sur un de tes propres emplacements vides (cadre doré). La prochaine créature qui y arrive reçoit le bonus (ATQ, PV, Armure, Raid), puis la bénédiction disparaît. Un emplacement ne porte qu’une marque : une nouvelle remplace l’ancienne.',
                    'A mark placed on one of your own empty slots (golden frame). The next creature that arrives there gets the bonus (ATK, HP, Armor, Charge), then the blessing disappears. A slot holds only one mark: a new one replaces the old.',
                ),
            },
            {
                name: L('Gardes', 'Guards'),
                icon: 'i_rempart',
                text: L(
                    `Chaque joueur commence avec ${C.ROW_SIZE} Gardes 1/1 en 1re ligne. Ils n'attaquent pas au tout premier tour.`,
                    `Each player starts with ${C.ROW_SIZE} 1/1 Guards in the front row. They don't attack on the very first turn.`,
                ),
            },
            {
                name: L('Voisin', 'Neighbor'),
                text: L(
                    'Les créatures juste à gauche et à droite, dans la même ligne. Certains effets les renforcent.',
                    'The creatures right to the left and right, in the same row. Some effects boost them.',
                ),
            },
            {
                name: L('Déplacer', 'Move'),
                text: L(
                    'Pendant ton tour, une créature peut changer d’emplacement s’il est libre ; cela remplace son attaque du tour (y compris pour une créature avec Raid qu’on vient de poser).',
                    'During your turn, a creature can move to a free slot; this replaces its attack for the turn (even for a freshly played creature with Charge).',
                ),
            },
            {
                name: L('Rappeler', 'Recall'),
                text: L(
                    `Remettre une de tes créatures dans ta main, pour ${C.RECALL_COST} Lueur.`,
                    `Return one of your creatures to your hand, for ${C.RECALL_COST} Glimmer.`,
                ),
            },
            {
                name: L('Pousser', 'Push'),
                text: L(
                    'Poser une carte sur un emplacement occupé décale la créature qui s’y trouve, s’il reste de la place.',
                    'Playing a card on an occupied slot shifts the creature already there, if there is room.',
                ),
            },
        ],
    ],
    [
        L('Combat', 'Combat'),
        [
            {
                name: L('ATQ', 'ATK'),
                icon: 'badge_atq',
                text: L(
                    'Les dégâts qu’inflige une créature quand elle attaque (badge en bas à gauche de la carte).',
                    'The damage a creature deals when it attacks (badge at the bottom left of the card).',
                ),
            },
            {
                name: L('PV', 'HP'),
                icon: 'badge_pv',
                text: L(
                    'Les points de vie d’une créature (cœur rouge en bas à droite). À 0, elle meurt.',
                    'A creature’s hit points (red heart at the bottom right). At 0, it dies.',
                ),
            },
            {
                name: L('Corps à corps', 'Melee'),
                icon: 'i_melee',
                text: L(
                    'Badge orange aux épées. Vise la 1re ligne adverse et les créatures de 2e ligne à découvert ; depuis la 2e ligne, n’attaque que si l’emplacement devant elle est libre. Subit la riposte.',
                    'Orange badge with swords. Targets the enemy front row and exposed back-row creatures; from the back row, it only attacks if the slot in front of it is free. Takes retaliation.',
                ),
            },
            {
                name: L('Tir (à distance)', 'Ranged'),
                icon: 'i_tir',
                text: L(
                    'Badge bleu à l’arc : archers, mages, chamans, druides, démonistes, artilleurs… Attaque depuis n’importe quelle ligne, vise n’importe quelle créature et ne subit jamais de riposte.',
                    'Blue badge with a bow: archers, mages, shamans, druids, warlocks, gunners… Attacks from either row, targets any creature and never takes retaliation.',
                ),
            },
            {
                name: L('Riposte', 'Retaliation'),
                text: L(
                    'Au corps à corps, la créature attaquée rend ses dégâts à l’attaquant.',
                    'In melee, the attacked creature deals its damage back to the attacker.',
                ),
            },
            {
                name: L('Sommeil', 'Asleep'),
                icon: 'i_sommeil',
                text: L(
                    'Une créature endormie (zzz) ne peut pas attaquer. Une créature posée ce tour-ci dort, sauf si elle a Raid. Certains effets endorment une créature ennemie jusqu’à la fin de son prochain tour.',
                    'An asleep creature (zzz) can’t attack. A creature played this turn is asleep, unless it has Charge. Some effects put an enemy creature to sleep until the end of its next turn.',
                ),
            },
            {
                name: L('Épuisée', 'Worn out'),
                icon: 'i_sommeil',
                text: L(
                    'Le passage du Jour à la Nuit (ou l’inverse) ne tue jamais : une créature qu’il ferait tomber à 0 PV reste à 1 PV et dort pendant la manche. Le PV gardé est repris au changement suivant.',
                    'Switching between Day and Night never kills: a creature it would drop to 0 HP stays at 1 HP and sleeps for the round. The HP it kept is taken back at the next switch.',
                ),
            },
            {
                name: L('Défausse', 'Discard pile'),
                text: L(
                    'Les créatures mortes et les sorts joués. Touche la défausse pendant la partie pour revoir ces cartes. Certains effets reprennent ou ramènent en jeu tes dernières créatures mortes.',
                    'Dead creatures and played spells. Tap the discard pile during a game to look at them again. Some effects take back or revive your last dead creatures.',
                ),
            },
        ],
    ],
    [
        L('Mots-clés', 'Keywords'),
        [
            {
                name: L('Raid', 'Charge'),
                icon: 'i_raid',
                text: L('Peut attaquer dès le tour où elle est posée.', 'Can attack on the turn it is played.'),
            },
            {
                name: L('Rempart', 'Bulwark'),
                icon: 'i_rempart',
                text: L(
                    'Doit être abattu avant les autres créatures, au corps à corps comme au tir : en 1re ligne, avant toutes les autres (2e ligne comprise) ; en 2e ligne, avant les autres de la 2e ligne. Sur n’importe quelle ligne, il protège le Cœur : tant qu’il est en jeu, personne ne peut viser le Cœur.',
                    'Must be taken down before other creatures, by melee and ranged attacks alike: in the front row, before all others (back row included); in the back row, before the other back-row ones. In either row, it guards the Heart: while it is in play, nobody can target the Heart.',
                ),
            },
            {
                name: L('Armure', 'Armor'),
                icon: 'i_armure',
                text: L(
                    'Absorbe entièrement le prochain dégât reçu, puis disparaît.',
                    'Fully absorbs the next damage taken, then disappears.',
                ),
            },
            {
                name: L('Venin / poison', 'Venom / poison'),
                icon: 'badge_poison',
                text: L(
                    `Empoisonne : −1 PV par tour pendant ${C.POISON_TURNS} tours. Sans effet sur une créature en Armure.`,
                    `Poisons: −1 HP per turn for ${C.POISON_TURNS} turns. No effect on a creature with Armor.`,
                ),
            },
            {
                name: L('Perforant', 'Piercing'),
                icon: 'i_perforant',
                text: L(
                    'Si l’attaque dépasse les PV de la cible, le surplus traverse : il frappe la créature de 2e ligne juste derrière, puis, s’il en reste, le Cœur adverse (1 PV). Une Armure arrête le coup.',
                    'If the attack exceeds the target’s HP, the excess goes through: it hits the back-row creature right behind, then, if any is left, the enemy Heart (1 HP). Armor stops it.',
                ),
            },
            {
                name: L('À l’entrée', 'On play'),
                text: L('Effet déclenché quand la carte est posée.', 'Effect triggered when the card is played.'),
            },
            {
                name: L('À la mort', 'On death'),
                icon: 'i_mort',
                text: L(
                    'Effet déclenché quand la créature meurt. Sur la carte : petit crâne en haut à gauche de l’icône de l’effet.',
                    'Effect triggered when the creature dies. On the card: a small skull at the top left of the effect icon.',
                ),
            },
            {
                name: L('Invoquer', 'Summon'),
                icon: 'i_amis',
                text: L(
                    'Faire apparaître une créature qui n’est pas dans le deck (recrue, diablotin, loup…), à côté de celle qui l’invoque.',
                    'Bring in a creature that isn’t in the deck (recruit, imp, wolf…), next to the one summoning it.',
                ),
            },
            {
                name: L('Renvoi en main', 'Return to hand'),
                icon: 'i_renvoi',
                text: L(
                    'Une créature ennemie retourne dans la main de son propriétaire : elle quitte le plateau et perd ses bonus et ses blessures. Une créature invoquée (hors deck) disparaît.',
                    'An enemy creature goes back to its owner’s hand: it leaves the board and loses its buffs and wounds. A summoned creature (not from a deck) just vanishes.',
                ),
            },
            {
                name: L('Défausse forcée', 'Forced discard'),
                icon: 'i_defausse',
                text: L(
                    'Au début de son prochain tour, l’adversaire choisit une carte de sa main et la jette dans sa défausse.',
                    'At the start of their next turn, your opponent picks a card from their hand and throws it into their discard pile.',
                ),
            },
            {
                name: L('Malédiction (−ATQ)', 'Curse (−ATK)'),
                text: L('Retire de l’attaque à une créature ennemie.', 'Lowers an enemy creature’s attack.'),
            },
            {
                name: L('Sort', 'Spell'),
                icon: 'badge_sort',
                text: L(
                    'Carte à effet immédiat, qui ne reste pas sur le plateau. Certains se jouent sur une cible.',
                    'A card with an instant effect that doesn’t stay on the board. Some are played on a target.',
                ),
            },
        ],
    ],
    [
        L('Tours et héros', 'Turns and heroes'),
        [
            {
                name: L('Pouvoir du héros', 'Hero power'),
                text: L(
                    'Chaque héros a un pouvoir, utilisable une fois par tour contre de la Lueur, en touchant son portrait.',
                    'Each hero has a power, usable once per turn for some Glimmer, by tapping their portrait.',
                ),
            },
            {
                name: L('Jour et nuit', 'Day and night'),
                icon: 'i_jour',
                text: L(
                    'Ils alternent à chaque tour complet. Certaines cartes sont plus fortes le jour, d’autres la nuit.',
                    'They alternate every full turn. Some cards are stronger by day, others by night.',
                ),
            },
            {
                name: L('Dort le Jour / la Nuit', 'Sleeps by Day / at Night'),
                icon: 'i_sommeil',
                text: L(
                    'Créature nocturne (ou diurne) : elle n’attaque pas pendant le Jour (ou la Nuit), mais elle est bien plus forte que les autres. Sur la carte : pastille soleil (ou lune) avec « zzz ».',
                    'Nocturnal (or diurnal) creature: it can’t attack during the Day (or Night), but it’s much stronger than the others. On the card: a sun (or moon) badge with “zzz”.',
                ),
            },
            {
                name: L('Grandit', 'Grows'),
                icon: 'i_jour',
                text: L(
                    'À chaque Jour (ou Nuit) passé sur le plateau, la créature gagne sa stat pour de bon : plus elle survit, plus elle est forte.',
                    'Every Day (or Night) spent on the board, the creature gains the stat for good: the longer it survives, the stronger it gets.',
                ),
            },
            {
                name: L('Icônes d’effet', 'Effect icons'),
                text: L(
                    'Sur la carte, chaque effet a sa ligne, précédée de son icône ; sur le plateau, les mêmes icônes en pastilles le long du bord gauche. Soleil ou lune + zzz : dort le Jour / la Nuit. Soleil ou lune + flèche verte : grandit. Épée « + » : renforce, flèche rouge : affaiblit. Épée : dégâts. Goutte de poison : empoisonne. Zzz : endort. Carte « +1 » : pioche. Silhouettes « + » : invoque. Cœur ou goutte « + » : soigne. Tombe + flèche : ramène des morts. Petit crâne (pastille violette) : l’effet se déclenche à la mort. Dans le texte, épée « +1 » = +1 ATQ, cœur « +1 » = +1 PV (en vert un bonus, en rouge un malus : « −1 »).',
                    'On the card, each effect has its own line, led by its icon; on the board, the same icons appear as badges along the left edge. Sun or moon + zzz: sleeps by Day / at Night. Sun or moon + green arrow: grows. Sword “+”: boosts, red arrow: weakens. Sword: damage. Poison drop: poisons. Zzz: puts to sleep. Card “+1”: draws. Figures “+”: summons. Heart or drop “+”: heals. Grave + arrow: brings back the dead. Small skull (purple badge): the effect triggers on death. In the text, sword “+1” = +1 ATK, heart “+1” = +1 HP (green for a bonus, red for a malus: “−1”).',
                ),
            },
            {
                name: L('Événement', 'Event'),
                text: L(
                    'Une manche sur trois, un événement de bataille change une règle pour un tour.',
                    'Every third round, a battle event changes a rule for one turn.',
                ),
            },
            {
                name: L('2e joueur', 'Second player'),
                text: L(
                    C.SECOND_TURNS === 1
                        ? `Le joueur qui commence en second reçoit +${C.SECOND_FIRST_TURN} Lueur à son premier tour.`
                        : `Le joueur qui commence en second reçoit +${C.SECOND_FIRST_TURN} Lueur à ses ${C.SECOND_TURNS} premiers tours.`,
                    C.SECOND_TURNS === 1
                        ? `The player who goes second gets +${C.SECOND_FIRST_TURN} Glimmer on their first turn.`
                        : `The player who goes second gets +${C.SECOND_FIRST_TURN} Glimmer on their first ${C.SECOND_TURNS} turns.`,
                ),
            },
            {
                name: L('Main de départ', 'Starting hand'),
                text: L(
                    'Avant le premier tour, tu peux remplacer les cartes que tu ne veux pas, une seule fois.',
                    'Before the first turn, you can swap out the cards you don’t want, just once.',
                ),
            },
            {
                name: L('Capituler', 'Surrender'),
                icon: 'i_mort',
                text: L(
                    'Le drapeau en haut abandonne la partie : elle compte comme une défaite.',
                    'The flag at the top concedes the game: it counts as a defeat.',
                ),
            },
        ],
    ],
    [
        L('Collection', 'Collection'),
        [
            {
                name: L('Raretés', 'Rarities'),
                icon: 'gemme_legendaire',
                text: L(
                    'Classique (gris), rare (bleu, liseré bleu), légendaire (or, liseré doré). Dans un pack : 70 % classique, 27 % rare, 3 % légendaire ; la 5e carte est au moins rare. Parmi les légendaires, la légende illustrée est plus rare, la légende d’or plus rare encore.',
                    'Classic (gray), rare (blue, blue trim), legendary (gold, golden trim). In a pack: 70% classic, 27% rare, 3% legendary; the 5th card is at least rare. Among legendaries, the full-art legend is rarer, and the golden legend rarer still.',
                ),
            },
            {
                name: L('Deck', 'Deck'),
                text: L(
                    `${C.DECK_SIZE} cartes d'une seule faction, autant d'exemplaires d'une carte classique que tu en possèdes, 2 au plus pour une rare, 1 pour une légendaire.`,
                    `${C.DECK_SIZE} cards from a single faction: as many copies of a classic card as you own, 2 at most for a rare, 1 for a legendary.`,
                ),
            },
            {
                name: L('Gemmes', 'Gems'),
                icon: 'gemme_verte',
                text: L(
                    `La monnaie : +${BOT_WIN_GEMS} par victoire contre l’ordinateur, +${WIN_GEMS} en ligne, rien en cas de défaite. Un pack coûte ${PACK_PRICE}.`,
                    `The currency: +${BOT_WIN_GEMS} per victory against the computer, +${WIN_GEMS} online, nothing for a defeat. A pack costs ${PACK_PRICE}.`,
                ),
            },
            {
                name: L('Pack mystère', 'Mystery pack'),
                icon: 'pack_mystere',
                text: L(
                    '5 cartes tirées dans toutes les factions mélangées.',
                    '5 cards drawn from all factions mixed together.',
                ),
            },
            {
                name: L('Revente', 'Selling'),
                text: L(
                    `Les exemplaires en trop se revendent depuis la fiche de la carte (${REFUND.commune} pour une classique, ${REFUND.rare} une rare, ${REFUND.legendaire} une légendaire, 150 une légende illustrée, 400 une légende d’or) ; on garde toujours le dernier exemplaire.`,
                    `Extra copies can be sold from the card’s detail view (${REFUND.commune} for a classic, ${REFUND.rare} for a rare, ${REFUND.legendaire} for a legendary, 150 for a full-art legend, 400 for a golden legend); you always keep the last copy.`,
                ),
            },
            {
                name: L('Légende pleine illustration', 'Full-art legend'),
                text: L(
                    'Deux légendaires par faction au design spécial : l’illustration couvre toute la carte. Plus rare qu’une légendaire standard.',
                    'Two legendaries per faction with a special design: the art covers the whole card. Rarer than a standard legendary.',
                ),
            },
            {
                name: L('Légende d’or', 'Golden legend'),
                text: L(
                    'Une carte par faction, entièrement gravée dans l’or : la plus rare du jeu.',
                    'One card per faction, engraved entirely in gold: the rarest in the game.',
                ),
            },
            {
                name: L('Carte de base', 'Starter card'),
                text: L(
                    'Les 20 cartes de chaque faction offertes au départ, en 2 exemplaires.',
                    'The 20 cards of each faction you get for free at the start, 2 copies each.',
                ),
            },
        ],
    ],
];

/** Taille du nom et du texte d'un terme. */
const NAME = LAND ? 32 : 42,
    BODY = LAND ? 24 : 32;

/** Côté des icônes des termes. */
const ICON = LAND ? 56 : 72;

/** Ouvre le lexique (fenêtre du jeu, une seule à la fois) : champ de recherche en tête, termes par section dessous. */
let open: ModalWin | null = null;
export function openGlossary() {
    if (open && !open.closed) return;
    const s = topScene();
    const headH = LAND ? 110 : 150;
    const m = modal(s, {
        w: LAND ? 1100 : W,
        h: LAND ? 960 : 1700,
        title: L('Lexique', 'Glossary'),
        headerH: headH,
        scroll: true,
        depth: 140, // au-dessus des autres fenêtres (le « ? » est partout)
    });
    open = m;
    const field = textField(
        s,
        m.cx,
        m.headY + headH / 2 - 10,
        Math.min(760, m.body.w),
        LAND ? 76 : 100,
        { placeholder: L('Chercher un terme…', 'Search for a term…'), size: LAND ? 30 : 40, depth: m.depth + 4 },
        () => m.closed,
    );
    m.track(field.bg);
    const draw = () => {
        m.content.removeAll(true);
        m.setScroll(drawTerms(s, m, field.el.value));
    };
    field.el.addEventListener('input', draw);
    field.el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') m.close();
    });
    draw();
}

/** Mot sans accents ni majuscules (recherche). */
const norm = (str: string) =>
    str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/**
 * Dessine les termes qui correspondent à la recherche, section par section.
 *
 * @param q  texte cherché (vide : tout)
 * @returns  le bas du contenu (pour le défilement)
 */
function drawTerms(s: Phaser.Scene, m: ModalWin, q: string): number {
    const want = norm(q.trim());
    const x0 = m.body.x + 10,
        w = m.body.w - 20;
    let y = m.body.y + m.pad;
    for (const [title, terms] of SECTIONS) {
        const shown = terms.filter((t) => !want || norm(`${t.name} ${t.text}`).includes(want));
        if (!shown.length) continue;
        const h = text(s, x0, y, title, LAND ? 34 : 44, '#d8b0ff').setOrigin(0, 0);
        m.add(h);
        y += h.height + 14;
        for (const t of shown) y = termRow(s, m, t, x0, w, y);
        y += 16;
    }
    if (y === m.body.y + m.pad) {
        m.add(text(s, m.cx, y + 50, L('Aucun terme trouvé.', 'No term found.'), BODY, '#8a8270'));
        y += 110;
    }
    return y;
}

/**
 * Un terme : icône à gauche, nom en or et explication dessous.
 *
 * @returns  le haut du terme suivant
 */
function termRow(s: Phaser.Scene, m: ModalWin, t: Term, x0: number, w: number, y: number): number {
    const tx = x0 + ICON + 22;
    if (t.icon && s.textures.exists(t.icon))
        m.add(s.add.image(x0 + ICON / 2, y + ICON / 2, t.icon).setDisplaySize(ICON, ICON));
    const name = text(s, tx, y, t.name, NAME, '#f0c24b').setOrigin(0, 0);
    const body = text(s, tx, y + name.height + 4, t.text, BODY, '#e6dccb', {
        fontFamily: FONT_BODY,
        fontStyle: '700',
        wordWrap: { width: x0 + w - tx - 10 },
    })
        .setOrigin(0, 0)
        .setStroke('#000', 0);
    m.add(name, body);
    return y + Math.max(ICON, name.height + 4 + body.height) + 22;
}
