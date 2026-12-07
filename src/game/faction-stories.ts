// Histoires de faction, indépendantes de la campagne. Un peuple peut en avoir plusieurs : chacune a son identifiant
// (la première porte le nom du peuple, les suivantes un autre, ex. « humains_2 »), qui préfixe ses chapitres et ses
// illustrations (hist_humains_2_1, couv_hist_humains_2…). Pour en ajouter une : un fichier story-<nom>.ts écrit avec
// story({ id: 'humains_2', faction: 'humains', … }), puis STORIES.humains_2 = … plus bas. Elle apparaît d'elle-même
// dans Campagne → Campagnes de faction → son peuple.
import type { Hero } from '../heroes.ts';
import { L } from '../i18n.ts';
import type { Faction } from '../types.ts';
import { NARRATOR, type Line } from './campaign.ts';
import { scheduleSync } from './account.ts';
import { EMPTY_THRONE } from './story-empty-throne.ts';
import { QUEEN_BENEATH } from './story-fees.ts';
import { WAKING_VOLCANO } from './story-sauriens.ts';
import { LAST_EGG } from './story-dragons.ts';
import { LEVIATHAN_TREASURE } from './story-leviathan.ts';

export interface StoryChapter {
    id: string;
    title: string;
    pitch: string;
    tale: string;
    foe: string;
    heart?: number;
    mana?: number;
    before: Line[];
    win: Line;
    lose: Line;
    scene?: Line;
    reward: { gems?: number; pack?: boolean; card?: string; title?: boolean };
    trophy: string;
}
export interface FactionStory {
    /**
     * Identifiant de l'histoire : préfixe de ses chapitres et de ses illustrations (hist_<id>_ch1, couv_hist_<id>…).
     * La première histoire d'un peuple porte le nom du peuple (« humains ») ; les suivantes un autre (« humains_2 »).
     */
    id: string;
    faction: Faction;
    /**
     * Héros cachés débloqués en finissant cette histoire. Sans liste, la première histoire d'un peuple débloque les
     * héros cachés de ce peuple qu'aucune autre histoire ne réclame.
     */
    unlocks?: string[];
    title: string;
    pitch: string;
    intro: Line[];
    chapters: StoryChapter[];
    epilogue: Line[];
    card: string;
    titleReward: string;
}
const narration = (img: string, text: string): Line => ({ who: NARRATOR, img, text });
const line = (who: string, text: string): Line => ({ who, text });
const H = 'h_brandon';
const chapters: StoryChapter[] = [
    {
        id: 'hist_humains_1',
        tale: L(
            'À minuit, la porte nord s’entrouvre juste assez pour laisser passer un cheval. Varn a juré qu’elle était la moins gardée. Pourtant, de l’autre côté du fossé, des dizaines de torches s’allument d’un coup : Grok et ses meilleurs guerriers attendaient là, comme s’ils savaient.',
            'At midnight, the north gate opens just wide enough for a horse. Varn swore it was the least guarded. Yet beyond the moat, dozens of torches flare up at once: Grok and his best warriors were waiting there, as if they knew.',
        ),
        pitch: L(
            'Sortez de Hautemure par la porte nord et percez les lignes orques.',
            'Leave Hautemure by the north gate and break through the orc lines.',
        ),
        reward: { gems: 100 },
        trophy: 'tr_hist_humains_1',
        title: L('La sortie de nuit', 'The Night Sortie'),
        foe: 'o_grok',
        before: [
            line(
                'o_grok',
                L(
                    'Un cavalier, seul, par la porte nord. Exactement comme on me l’avait dit.',
                    'A lone rider, by the north gate. Exactly as I was told.',
                ),
            ),
            line(H, L('Qui t’a dit ça ?', 'Who told you that?')),
            line(
                'o_grok',
                L(
                    'Les morts parlent beaucoup. Et pas seulement entre eux.',
                    'The dead talk a lot. And not only to each other.',
                ),
            ),
            line(
                H,
                L(
                    'Alors je passerai en force. Que tes guerriers se préparent.',
                    'Then I will force my way through. Let your warriors prepare.',
                ),
            ),
            line('o_grok', L('Essaie, humain. Ma hache t’attend.', 'Try it, human. My axe awaits you.')),
        ],
        win: line(
            'o_grok',
            L(
                'Passe, alors. Tu reviendras trouver une ville vide.',
                'Go on, then. You will come back to an empty city.',
            ),
        ),
        lose: line(
            'o_grok',
            L('Personne ne sort de Hautemure. Personne n’y entre.', 'Nobody leaves Hautemure. Nobody gets in.'),
        ),
        scene: narration(
            'hist_humains_scene1',
            L(
                'Les orcs se ruent vers la porte restée entrouverte. Les volontaires la referment à bras-le-corps et la calent avec des poutres. Tous ne rentrent pas. Le héros, lui, est dehors, et une question ne le quitte plus : qui a prévenu Grok ?',
                'The orcs rush at the half-open gate. The volunteers shove it closed by hand and wedge it with beams. Not all of them make it back inside. The hero is outside, and one question will not leave him: who warned Grok?',
            ),
        ),
    },
    {
        id: 'hist_humains_2',
        tale: L(
            'Au lever du jour, le héros traverse les champs où l’on s’est battu pendant quarante jours. Les morts s’y relèvent un à un, tirés de la boue par une magie violette. Sur la seule route qui mène à la forêt, Mortifer, le lieutenant de la liche, l’attend tranquillement.',
            'At daybreak, the hero rides across the fields where the armies fought for forty days. The dead rise there one by one, pulled from the mud by violet magic. On the only road to the forest, Mortifer, the lich’s lieutenant, is calmly waiting for him.',
        ),
        pitch: L(
            'Traversez les champs où la liche relève les morts du siège.',
            'Cross the fields where the lich raises the dead of the siege.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_humains_2',
        title: L('Les terres mortes', 'The Dead Lands'),
        foe: 'sq_mortifer',
        before: [
            line(
                'sq_mortifer',
                L(
                    'Le maître m’a dit de t’attendre ici. Il connaît ta route mieux que toi.',
                    'The master told me to wait for you here. He knows your road better than you do.',
                ),
            ),
            line(H, L('Personne ne la connaissait. Personne, à part…', 'Nobody knew it. Nobody except…')),
            line(
                'sq_mortifer',
                L('À part qui ? Tu apprendras son nom bien assez tôt.', 'Except whom? You will soon learn their name.'),
            ),
            line(
                H,
                L(
                    'Ces morts étaient des soldats et des paysans. Laisse-les reposer.',
                    'These dead were soldiers and farmers. Let them rest.',
                ),
            ),
            line(
                'sq_mortifer',
                L(
                    'Ils se reposeront quand Hautemure sera à nous. Bientôt.',
                    'They will rest when Hautemure is ours. Soon.',
                ),
            ),
        ],
        win: line(
            'sq_mortifer',
            L(
                'Cours chez les elfes. Quand tu reviendras, la porte sera déjà ouverte. De l’intérieur.',
                'Run to the elves. When you come back, the gate will already be open. From the inside.',
            ),
        ),
        lose: line(
            'sq_mortifer',
            L(
                'Un soldat de plus pour le siège. Tu serviras mon maître.',
                'One more soldier for the siege. You will serve my master.',
            ),
        ),
        scene: narration(
            'hist_humains_scene2',
            L(
                'Les morts retombent dans la boue derrière lui. Le héros galope vers la forêt sans se retourner. Quelqu’un, à Hautemure, parle à la liche. Et cette personne savait par quelle porte il sortirait.',
                'The dead fall back into the mud behind him. The hero gallops toward the forest without looking back. Someone in Hautemure is talking to the lich. And that someone knew which gate he would take.',
            ),
        ),
    },
    {
        id: 'hist_humains_3',
        tale: L(
            'À l’orée de la forêt, cent arcs se tendent vers le héros. Il y a vingt ans, des soldats de Hautemure ont brûlé cette lisière sur ordre du roi. Celui qui les commandait s’appelait Varn. Le héros pose son arme à terre et demande à parler à quelqu’un qui voudra bien l’écouter.',
            'At the forest’s edge, a hundred bows are drawn on the hero. Twenty years ago, soldiers from Hautemure burned this treeline on the king’s orders. The man who led them was named Varn. The hero lays down his weapon and asks to speak with someone who will hear him out.',
        ),
        pitch: L(
            'Convainquez les elfes de secourir une ville qu’ils ont toutes les raisons de haïr.',
            'Convince the elves to rescue a city they have every reason to hate.',
        ),
        reward: { gems: 100, card: 'h_passeuse_nuit' },
        trophy: 'tr_hist_humains_3',
        title: L('La forêt fermée', 'The Closed Forest'),
        foe: 'el_sylwen',
        before: [
            line(
                'el_sylwen',
                L(
                    'Hautemure ? Le général qui a brûlé nos arbres s’appelle Varn. Qu’il brûle à son tour.',
                    'Hautemure? The general who burned our trees is named Varn. Let him burn in turn.',
                ),
            ),
            line(
                H,
                L(
                    'Dix mille réfugiés vivent derrière ses murs. Eux n’ont rien brûlé.',
                    'Ten thousand refugees live behind his walls. They burned nothing.',
                ),
            ),
            line('el_sylwen', L('Nos arbres non plus n’avaient rien fait.', 'Neither had our trees.')),
            line(
                H,
                L(
                    'Alors fais-le payer à moi. Un duel. Si je gagne, vous venez.',
                    'Then make me pay for it. A duel. If I win, you come.',
                ),
            ),
            line(
                'el_sylwen',
                L(
                    'Et si tu perds, tu rentres seul leur annoncer la nouvelle.',
                    'And if you lose, you go back alone to tell them.',
                ),
            ),
        ],
        win: line(
            'el_sylwen',
            L(
                'Tu te bats comme quelqu’un qui n’a plus rien à perdre. Nous viendrons. Pas pour Varn : pour les autres.',
                'You fight like someone with nothing left to lose. We will come. Not for Varn: for the others.',
            ),
        ),
        lose: line(
            'el_sylwen',
            L(
                'Rentre chez toi, humain. La forêt a assez donné à Hautemure.',
                'Go home, human. The forest has given Hautemure enough.',
            ),
        ),
        scene: narration(
            'hist_humains_scene3',
            L(
                'Le Seigneur des cimes rassemble ses archers. L’armée elfe partira dans deux jours ; il lui faut ce temps pour traverser les marais. Le héros repart devant pour annoncer aux défenseurs que le secours arrive.',
                'The Lord of the Treetops gathers his archers. The elven army will leave in two days; it needs that long to cross the marshes. The hero rides ahead to tell the defenders that help is on its way.',
            ),
        ),
    },
    {
        id: 'hist_humains_4',
        tale: L(
            'À une heure de Hautemure, un carreau d’arbalète se plante dans le chemin, juste devant le cheval. Maître Flèche, le plus vieil arbalétrier de la garde, sort des fourrés avec une patrouille. Il sert Varn depuis trente ans, et il a reçu un ordre.',
            'An hour from Hautemure, a crossbow bolt thuds into the road just ahead of the horse. Master Arrow, the oldest crossbowman of the guard, steps out of the bushes with a patrol. He has served Varn for thirty years, and he has been given an order.',
        ),
        pitch: L(
            'Rentrez à Hautemure avant qu’elle tombe. Quelqu’un ne veut pas que vous arriviez.',
            'Get back to Hautemure before it falls. Someone does not want you to arrive.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_humains_4',
        title: L('Le chemin du retour', 'The Road Back'),
        foe: 'h_fleche',
        before: [
            line(
                'h_fleche',
                L(
                    'Halte. Ordre du général : tu es arrêté. Tu as ouvert la porte nord aux orcs.',
                    'Halt. General’s orders: you are under arrest. You opened the north gate to the orcs.',
                ),
            ),
            line(
                H,
                L(
                    'J’ai failli mourir devant cette porte ! Qui a pu prévenir Grok, à ton avis ?',
                    'I nearly died at that gate! Who do you think warned Grok?',
                ),
            ),
            line(
                'h_fleche',
                L(
                    'Le général dit que c’est toi. Et le général ne m’a jamais menti.',
                    'The general says it was you. And the general has never lied to me.',
                ),
            ),
            line(
                H,
                L(
                    'Alors demande-toi pourquoi il a tant besoin que je ne rentre pas.',
                    'Then ask yourself why he needs so badly for me not to come back.',
                ),
            ),
            line(
                'h_fleche',
                L(
                    'Pose ton arme, petit. Ne me force pas à te tuer ici.',
                    'Put down your weapon, lad. Do not force me to kill you here.',
                ),
            ),
        ],
        win: line(
            'h_fleche',
            L(
                'Assez. Tu ne te bats pas comme un traître… Viens. J’ai quelque chose à te montrer.',
                'Enough. You do not fight like a traitor… Come. I have something to show you.',
            ),
        ),
        lose: line('h_fleche', L('Désolé, petit. Le général jugera.', 'Sorry, lad. The general will judge you.')),
        scene: narration(
            'hist_humains_scene4',
            L(
                'Flèche sort de sa cape une cloche d’or trouvée dans la tente de Varn : un cadeau de la liche. Quand Varn la sonnerait, les morts sauraient que la grande porte était ouverte. Flèche l’a fêlée d’un coup de botte. Trop tard : derrière eux, Hautemure brûle déjà. Varn n’a pas attendu le signal.',
                'Arrow draws from his cloak a golden bell he found in Varn’s tent: a gift from the lich. When Varn rang it, the dead would know the great gate stood open. Arrow cracked it with his boot. Too late: behind them, Hautemure is already burning. Varn did not wait for the signal.',
            ),
        ),
    },
    {
        id: 'hist_humains_5',
        tale: L(
            'Flèche connaît un escalier de service qui monte derrière la grande porte. La fumée descend entre les marches et leur pique les yeux. Ils débouchent sur le chemin de ronde au moment où Varn ordonne de lever la herse. En bas, les morts attendent en silence.',
            'Arrow knows a service stairway that climbs behind the great gate. Smoke drifts down the steps and stings their eyes. They come out on the wall walk just as Varn orders the portcullis raised. Below, the dead wait in silence.',
        ),
        pitch: L(
            'Arrêtez Varn sur les remparts avant que la grande porte s’ouvre.',
            'Stop Varn on the ramparts before the great gate opens.',
        ),
        reward: { gems: 100, card: 'h_defenseur_hautemure', title: true },
        trophy: 'tr_hist_humains_5',
        title: L('Les remparts en feu', 'The Burning Ramparts'),
        foe: 'h_varn',
        heart: 17,
        mana: 1,
        before: [
            line('h_varn', L('Tu es revenu. Tu as toujours été têtu.', 'You came back. You were always stubborn.')),
            line(H, L('Tu ouvres la porte aux morts. Pourquoi ?', 'You are opening the gate to the dead. Why?')),
            line(
                'h_varn',
                L(
                    'Parce que la ville est perdue depuis des semaines. La liche épargnera mes soldats. Je sauve ceux que je peux.',
                    'Because the city has been lost for weeks. The lich will spare my soldiers. I am saving the ones I can.',
                ),
            ),
            line(
                H,
                L(
                    'En livrant dix mille réfugiés ? Écoute plutôt : les cors elfes. Ils arrivent.',
                    'By handing over ten thousand refugees? Listen instead: elven horns. They are coming.',
                ),
            ),
            line(
                'h_varn',
                L(
                    'Ils ne viendront jamais pour moi. Et maintenant, il est trop tard pour reculer.',
                    'They will never come for me. And now it is too late to turn back.',
                ),
            ),
        ],
        win: line(
            'h_varn',
            L(
                'Les elfes… ils sont vraiment venus. Alors je me suis trompé sur tout.',
                'The elves… they really came. Then I was wrong about everything.',
            ),
        ),
        lose: line(
            'h_varn',
            L(
                'Tu vois ? Personne ne vient jamais. Levez la herse.',
                'You see? Nobody ever comes. Raise the portcullis.',
            ),
        ),
    },
];
/** Toutes les histoires, par identifiant (un peuple peut en avoir plusieurs). */
export const STORIES: Record<string, FactionStory> = {
    humains: {
        id: 'humains',
        faction: 'humains',
        title: L('Le Siège de Hautemure', 'The Siege of Hautemure'),
        pitch: L(
            'Brisez le siège et ralliez les elfes avant la chute de la dernière forteresse.',
            'Break the siege and rally the elves before the last fortress falls.',
        ),
        card: 'h_defenseur_hautemure',
        titleReward: L('Sauveur de Hautemure', 'Savior of Hautemure'),
        intro: [
            narration(
                'hist_humains_intro1',
                L(
                    'Hautemure, dernière forteresse du royaume, est assiégée depuis quarante jours : au nord par la horde orque de Grok, au sud par les morts d’une liche. Dix mille réfugiés s’entassent derrière ses murs.',
                    'Hautemure, the kingdom’s last fortress, has been under siege for forty days: from the north by Grok’s orc horde, from the south by a lich’s dead. Ten thousand refugees are crammed behind its walls.',
                ),
            ),
            narration(
                'hist_humains_intro2',
                L(
                    'Orcs et morts se sont entendus : aux uns le pillage, aux autres les corps. Le général Varn tient les remparts depuis le premier jour. Mais les vivres s’épuisent et les murs cèdent. Le seul secours possible : les elfes de la forêt voisine, qui n’ont aucune raison d’aimer Hautemure.',
                    'Orcs and dead have struck a deal: plunder for one, bodies for the other. General Varn has held the walls since the first day. But food is running out and the walls are crumbling. The only possible help: the elves of the nearby forest, who have no reason to love Hautemure.',
                ),
            ),
            narration(
                'hist_humains_intro3',
                L(
                    'Varn choisit lui-même le messager : le héros, un jeune capitaine de la garde. Il lui indique la porte nord, la moins surveillée selon lui. À minuit, des volontaires entrouvrent les battants, et le héros s’élance dans la nuit.',
                    'Varn picks the messenger himself: the hero, a young captain of the guard. He points him to the north gate, the least watched by his account. At midnight, volunteers ease the doors open, and the hero rides out into the night.',
                ),
            ),
        ],
        chapters,
        epilogue: [
            narration(
                'hist_humains_epilogue',
                L(
                    'À l’aube, les cors elfes sonnent. Archers et défenseurs repoussent ensemble orcs et morts. La liche se retire dans la brume, et Grok rappelle sa horde.',
                    'At dawn, the elven horns sound. Archers and defenders drive back orcs and dead together. The lich withdraws into the mist, and Grok calls back his horde.',
                ),
            ),
            narration(
                'hist_humains_epilogue',
                L(
                    'Varn n’a pas fui. Il est descendu se battre à la herse, aux côtés de ceux qu’il avait voulu livrer. Le conseil l’a condamné à l’exil plutôt qu’à la mort ; on dit qu’il cherche encore comment réparer ce qu’il a fait.',
                    'Varn did not flee. He went down to fight at the portcullis, beside the people he had meant to hand over. The council sentenced him to exile rather than death; they say he is still looking for a way to make amends.',
                ),
            ),
            narration(
                'hist_humains_epilogue',
                L(
                    'Les elfes repartent dès le siège levé, sans un mot pour Varn. La dette de la lisière brûlée n’est pas effacée, seulement suspendue. La cloche fêlée de la liche pend au-dessus de la porte nord, en mémoire des morts.',
                    'The elves leave as soon as the siege is lifted, without a word to Varn. The debt for the burned forest edge is not erased, only deferred. The lich’s cracked bell hangs above the north gate, in memory of the dead.',
                ),
            ),
        ],
    },
};

const O = 'o_grok';
const orcChapters: StoryChapter[] = [
    {
        id: 'hist_orcs_1',
        tale: L(
            'La horde descend de la steppe et entre dans les terres de l’Alliance. La première cité sur sa route est riche, bien nourrie et mal défendue : son baron compte depuis toujours sur l’anneau qu’il porte au doigt. Grok, lui, ne compte que sur ses haches.',
            'The horde comes down from the steppe into the lands of the Alliance. The first city on its path is rich, well fed and poorly defended: its baron has always relied on the ring he wears. Grok relies only on his axes.',
        ),
        pitch: L(
            'Marchez sur la première cité de l’Alliance et arrachez son anneau au baron.',
            'March on the first city of the Alliance and tear the ring from its baron.',
        ),
        reward: { gems: 100 },
        trophy: 'tr_hist_orcs_1',
        title: L('La cité du baron', 'The Baron’s City'),
        foe: 'h_brandon',
        before: [
            line(
                'h_brandon',
                L(
                    'Je suis le baron de cette cité. Tes pillards ne passeront pas.',
                    'I am the baron of this city. Your raiders will not pass.',
                ),
            ),
            line(
                O,
                L(
                    'Tu portes notre héritage au doigt. Viens me le rendre.',
                    'You wear our inheritance on your finger. Come and give it back.',
                ),
            ),
            line(
                'h_brandon',
                L(
                    'Cet anneau protège nos récoltes depuis des siècles.',
                    'This ring has protected our harvests for centuries.',
                ),
            ),
            line(
                O,
                L(
                    'Avec la force volée à nos esprits. Je prends l’anneau, et tes greniers avec.',
                    'With strength stolen from our spirits. I am taking the ring, and your granaries with it.',
                ),
            ),
            line(
                'h_brandon',
                L('Il faudra d’abord passer sur mes soldats !', 'You will have to get through my soldiers first!'),
            ),
        ],
        win: line(
            'h_brandon',
            L('Je suis vaincu… Épargne au moins ceux qui fuient.', 'I am beaten… At least spare those who flee.'),
        ),
        lose: line(
            'h_brandon',
            L('Rentre dans ta steppe. Cet anneau reste ici.', 'Go back to your steppe. This ring stays here.'),
        ),
        scene: narration(
            'hist_orcs_scene1',
            L(
                'La cité est pillée et le baron, dépouillé de son anneau. Dès que Grok le passe à son doigt, l’un des esprits enchaînés brise sa chaîne et rentre en hurlant vers la steppe. Un anneau sur sept. La horde acclame son Khan.',
                'The city is plundered and the baron stripped of his ring. As soon as Grok slips it on, one of the chained spirits breaks free and flies home to the steppe with a howl. One ring out of seven. The horde cheers its Khan.',
            ),
        ),
    },
    {
        id: 'hist_orcs_2',
        tale: L(
            'Le deuxième anneau dort au fond de la Forêt d’argent, dans un sanctuaire que les elfes protègent depuis mille ans. Ses arbres pâles poussent grâce à lui. Les archers elfes guettent la horde depuis les branches, et leur gardienne Sylwen l’attend sur le sentier.',
            'The second ring lies deep in the Silver Forest, in a sanctuary the elves have guarded for a thousand years. Its pale trees grow thanks to it. Elven archers watch the horde from the branches, and their guardian Sylwen waits for it on the trail.',
        ),
        pitch: L(
            'Prenez le deuxième anneau, gardé au cœur d’une forêt sacrée des elfes.',
            'Take the second ring, kept at the heart of a sacred elven forest.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_orcs_2',
        title: L('La Forêt d’argent', 'The Silver Forest'),
        foe: 'el_sylwen',
        before: [
            line(
                'el_sylwen',
                L('Je garde cette forêt. Vous n’irez pas plus loin.', 'I guard this forest. You will go no farther.'),
            ),
            line(
                O,
                L(
                    'Cet anneau est à mon peuple. Écarte tes archers.',
                    'That ring belongs to my people. Withdraw your archers.',
                ),
            ),
            line(
                'el_sylwen',
                L(
                    'Il garde nos racines en vie. Sans lui, la forêt mourra.',
                    'It keeps our roots alive. Without it, the forest will die.',
                ),
            ),
            line(
                O,
                L(
                    'Notre steppe meurt depuis mille ans pendant que votre forêt pousse sur ce que vous nous avez volé.',
                    'Our steppe has been dying for a thousand years while your forest grows on what you stole from us.',
                ),
            ),
            line(
                'el_sylwen',
                L('Alors la forêt entière se battra contre vous !', 'Then the whole forest will fight you!'),
            ),
        ],
        win: line(
            'el_sylwen',
            L(
                'Prends l’anneau… mais tes flammes brûlent aussi des innocents.',
                'Take the ring… but your flames burn innocents too.',
            ),
        ),
        lose: line(
            'el_sylwen',
            L('Les racines tiendront contre vos haches.', 'The roots will hold against your axes.'),
        ),
        scene: narration(
            'hist_orcs_scene2',
            L(
                'La Forêt d’argent brûle et son sanctuaire s’écroule. Des familles elfes périssent avec leurs défenseurs. Grok ramasse le deuxième anneau dans les cendres ; la chamane voit une autre chaîne céder, et remarque que le Khan ne regarde plus les morts.',
                'The Silver Forest burns and its sanctuary collapses. Elven families die alongside their defenders. Grok picks the second ring out of the ashes; the shaman sees another chain give way, and notices the Khan no longer looks at the dead.',
            ),
        ),
    },
    {
        id: 'hist_orcs_3',
        tale: L(
            'Une forteresse humaine ferme le col qui mène au cœur de l’Alliance. Son seigneur porte le troisième anneau, et sa magie rend les murs presque indestructibles. La horde taille un bélier dans les troncs de la forêt brûlée. Sur le rempart, Maître Flèche et ses arbalétriers attendent.',
            'A human fortress closes the pass into the heart of the Alliance. Its lord wears the third ring, and its magic makes the walls nearly unbreakable. The horde carves a ram from the trunks of the burned forest. On the rampart, Master Arrow and his crossbowmen are waiting.',
        ),
        pitch: L(
            'Enfoncez la forteresse qui barre la route de la horde.',
            'Break the fortress that blocks the horde’s path.',
        ),
        reward: { gems: 100, card: 'o_gardienne_braises' },
        trophy: 'tr_hist_orcs_3',
        title: L('Les portes de pierre', 'The Stone Gates'),
        foe: 'h_fleche',
        before: [
            line(
                'h_fleche',
                L(
                    'Vos incendies ont tué des familles. Cette porte tiendra.',
                    'Your fires killed families. This gate will hold.',
                ),
            ),
            line(
                O,
                L(
                    'Alors mes guerriers l’abattront. Ton seigneur porte un anneau qui m’appartient.',
                    'Then my warriors will bring it down. Your lord wears a ring that belongs to me.',
                ),
            ),
            line(
                'h_fleche',
                L(
                    'Cet anneau tient nos murs debout. Nous savons ce qu’il a coûté.',
                    'That ring keeps our walls standing. We know what it cost.',
                ),
            ),
            line(
                O,
                L(
                    'Non. C’est nous qui avons payé. Je prendrai ses murs, et son anneau.',
                    'No. We are the ones who paid. I will take his walls, and his ring.',
                ),
            ),
            line('h_fleche', L('Mes arbalètes défendront chaque pierre !', 'My crossbows will defend every stone!')),
        ],
        win: line(
            'h_fleche',
            L(
                'La porte cède… Le seigneur vous attend dans la cour.',
                'The gate is giving way… The lord is waiting for you in the courtyard.',
            ),
        ),
        lose: line(
            'h_fleche',
            L(
                'La forteresse tient encore. Vos morts joncheront le col.',
                'The fortress still stands. Your dead will litter the pass.',
            ),
        ),
        scene: narration(
            'hist_orcs_scene3',
            L(
                'Au troisième coup de bélier, la porte vole en éclats. La horde s’engouffre dans la cour en hurlant et balaie les arbalétriers. Grok abat le seigneur d’un coup de hache et lui arrache le troisième anneau. Les orcs pillent la forteresse jusqu’à la dernière pierre.',
                'On the third blow of the ram, the gate bursts apart. The horde pours into the courtyard, howling, and sweeps the crossbowmen aside. Grok cuts down the lord with one blow of his axe and tears the third ring from him. The orcs loot the fortress down to the last stone.',
            ),
        ),
    },
    {
        id: 'hist_orcs_4',
        tale: L(
            'Pour atteindre la capitale de l’Alliance, la horde doit traverser un vallon si boisé qu’il y fait nuit en plein jour. C’est là que la reine elfe Ilyra a tendu son embuscade. Elle porte le quatrième anneau, et elle sait mieux que personne ce qu’il fait à ceux qui le portent.',
            'To reach the Alliance’s capital, the horde must cross a valley so thickly wooded that it is dark at midday. That is where the elven queen Ilyra has laid her ambush. She wears the fourth ring, and she knows better than anyone what it does to those who wear it.',
        ),
        pitch: L(
            'Traversez les terres elfes et prenez l’anneau de leur reine.',
            'Cross the elven lands and take their queen’s ring.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_orcs_4',
        title: L('Le sentier des ombres', 'The Shadow Trail'),
        foe: 'el_ilyra',
        before: [
            line(
                'el_ilyra',
                L(
                    'Mes archers vous encerclent. Ta conquête s’arrête ici.',
                    'My archers surround you. Your conquest ends here.',
                ),
            ),
            line(
                O,
                L(
                    'Une reine de plus, un anneau de plus. Je les reprendrai tous.',
                    'Another queen, another ring. I reclaim them all.',
                ),
            ),
            line(
                'el_ilyra',
                L(
                    'Ces anneaux ont rendu fous tous ceux qui les ont portés. Renonce !',
                    'These rings have driven mad everyone who wore them. Give them up!',
                ),
            ),
            line(
                O,
                L(
                    'Tu dis ça pour garder le tien. Je prendrai ton anneau et ton trône.',
                    'You say that to keep yours. I will take your ring and your throne.',
                ),
            ),
            line(
                'el_ilyra',
                L('Alors mes flèches t’arrêteront avant eux.', 'Then my arrows will stop you before they do.'),
            ),
        ],
        win: line(
            'el_ilyra',
            L(
                'Regarde tes mains, Khan. Tu commences déjà à leur ressembler.',
                'Look at your hands, Khan. You are already starting to look like them.',
            ),
        ),
        lose: line('el_ilyra', L('Tes anneaux ne te sauveront pas.', 'Your rings will not save you.')),
        scene: narration(
            'hist_orcs_scene4',
            L(
                'Ilyra est vaincue et le quatrième anneau change de main. Dans les archives de la reine, la chamane lit l’histoire de rois rendus fous par ces bijoux. Deux souverains terrifiés livrent leurs anneaux sans combattre : six chaînes sur sept sont brisées. Grok refuse de les retirer, même pour dormir.',
                'Ilyra is defeated and the fourth ring changes hands. In the queen’s archives, the shaman reads of kings driven mad by these jewels. Two terrified rulers hand over their rings without a fight: six chains out of seven are broken. Grok refuses to take them off, even to sleep.',
            ),
        ),
    },
    {
        id: 'hist_orcs_5',
        tale: L(
            'Le dernier anneau est au doigt du Haut-Paladin Solmar, champion de l’Alliance, qui défend la capitale avec ce qui reste des armées humaines. Les tambours de la horde résonnent d’une colline à l’autre. Grok s’avance seul jusqu’au pied des murailles. Ses six anneaux sont glacés.',
            'The last ring is on the finger of High Paladin Solmar, champion of the Alliance, who defends the capital with what remains of the human armies. The horde’s drums echo from hill to hill. Grok walks alone to the foot of the walls. His six rings are ice cold.',
        ),
        pitch: L(
            'Affrontez le champion de l’Alliance sous les murs de sa capitale.',
            'Face the Alliance’s champion beneath the walls of its capital.',
        ),
        reward: { gems: 100, card: 'o_etendard_cendres', title: true },
        trophy: 'tr_hist_orcs_5',
        title: L('Le dernier rempart', 'The Last Rampart'),
        foe: 'h_paladin',
        heart: 20,
        mana: 2,
        before: [
            line(
                'h_paladin',
                L(
                    'Je porte le dernier anneau au nom de toute l’Alliance. Tu ne prendras pas cette ville.',
                    'I bear the last ring in the name of the whole Alliance. You will not take this city.',
                ),
            ),
            line(
                O,
                L(
                    'Vos rois ont volé la Couronne d’Ourzak. Je reprends chaque morceau, puis vos royaumes.',
                    'Your kings stole Ourzak’s Crown. I am taking back every piece, then your kingdoms.',
                ),
            ),
            line(
                'h_paladin',
                L(
                    'Notre richesse a coûté cher à ton peuple, je le sais. Mais tes armées massacrent le mien.',
                    'Our wealth cost your people dearly, I know. But your armies are slaughtering mine.',
                ),
            ),
            line(
                O,
                L(
                    'Qu’ils se mettent à genoux et ils vivront. Tout ce qui brille sera à moi.',
                    'Let them kneel and they will live. Everything that shines will be mine.',
                ),
            ),
            line('h_paladin', L('Je tiendrai jusqu’à mon dernier souffle !', 'I will hold until my last breath!')),
        ],
        win: line(
            'h_paladin',
            L('L’anneau est à toi… Puisses-tu résister à sa faim.', 'The ring is yours… May you resist its hunger.'),
        ),
        lose: line('h_paladin', L('L’Alliance ne pliera pas devant toi.', 'The Alliance will not bow to you.')),
    },
];
STORIES.orcs = {
    id: 'orcs',
    faction: 'orcs',
    title: L('La Couronne brisée', 'The Broken Crown'),
    pitch: L(
        'Menez la horde contre l’Alliance pour reprendre les Anneaux du Serment et reconquérir l’héritage d’Ourzak.',
        'Lead the horde against the Alliance to reclaim the Oath Rings and Ourzak’s inheritance.',
    ),
    card: 'o_etendard_cendres',
    titleReward: L('Porteur de la Couronne', 'Crown Bearer'),
    chapters: orcChapters,
    intro: [
        narration(
            'hist_orcs_intro1',
            L(
                'Il y a mille ans, les rois humains et elfes ont volé la Couronne d’Ourzak, le dieu des orcs. Ils l’ont fondue en sept Anneaux du Serment, un pour chaque souverain de leur Alliance.',
                'A thousand years ago, the human and elven kings stole the Crown of Ourzak, god of the orcs. They melted it down into seven Oath Rings, one for each ruler of their Alliance.',
            ),
        ),
        narration(
            'hist_orcs_intro2',
            L(
                'Depuis, les anneaux rendent l’Alliance riche et prospère. Mais ils tiennent enchaînés les esprits des orcs. Sans eux, les chamanes n’ont plus de magie, et la steppe se meurt un peu plus chaque année.',
                'Since then, the rings have made the Alliance rich and prosperous. But they keep the orc spirits in chains. Without the spirits, the shamans have no magic, and the steppe dies a little more each year.',
            ),
        ),
        narration(
            'hist_orcs_intro3',
            L(
                'La Chamane des cendres révèle aux clans la vérité sur ce vol. Le Khan Grok jure de reprendre les sept anneaux et de reforger la Couronne. Pour cela, la horde devra conquérir l’Alliance tout entière.',
                'The Ash Shaman reveals the truth about the theft to the clans. Khan Grok swears to take back all seven rings and reforge the Crown. To do it, the horde will have to conquer the entire Alliance.',
            ),
        ),
    ],
    epilogue: [
        narration(
            'hist_orcs_epilogue',
            L(
                'Solmar tombe et le septième anneau rejoint les six autres. Dans la capitale en flammes, les forgerons de la horde les fondent ensemble : la Couronne d’Ourzak renaît, et les dernières chaînes des esprits se brisent.',
                'Solmar falls and the seventh ring joins the other six. In the burning capital, the horde’s smiths melt them down together: the Crown of Ourzak is reborn, and the spirits’ last chains shatter.',
            ),
        ),
        narration(
            'hist_orcs_epilogue',
            L(
                'La magie revient aux chamanes et la steppe reverdit. La horde règne désormais sur les royaumes conquis, mais les morts des deux camps jonchent sa route. La Chamane des cendres met Grok en garde : cette couronne a déjà rendu des rois fous.',
                'Magic returns to the shamans and the steppe turns green again. The horde now rules the conquered kingdoms, but the dead of both sides litter its path. The Ash Shaman warns Grok: this crown has driven kings mad before.',
            ),
        ),
        narration(
            'hist_orcs_epilogue',
            L(
                'Grok promet de l’écouter. Mais sur son trône, il serre la Couronne et contemple les royaumes qu’il a dévastés.',
                'Grok promises to listen. But on his throne, he grips the Crown and surveys the kingdoms he has laid waste.',
            ),
        ),
    ],
};
const S = 'sq_general';
const skeletonChapters: StoryChapter[] = [
    {
        id: 'hist_squelettes_1',
        tale: L(
            'La légion descend l’ancienne route de la guerre, envahie d’herbes. Au bord du chemin, le général reconnaît une borne qu’il a lui-même fait planter : elle marquait l’entrée du grand cimetière des héros. Aujourd’hui, une cité humaine s’étend dessus, et ses caves descendent jusqu’aux tombes.',
            'The legion marches down the old war road, overgrown with grass. By the roadside, the general recognizes a marker he had planted himself: it marked the entrance to the great cemetery of heroes. Today a human city sprawls over it, and its cellars reach down into the graves.',
        ),
        pitch: L(
            'Marchez sur la cité humaine bâtie sur vos tombes.',
            'March on the human city built over your graves.',
        ),
        reward: { gems: 100 },
        trophy: 'tr_hist_squelettes_1',
        title: L('La cité sous la pierre', 'The City Under the Stone'),
        foe: 'h_aube',
        before: [
            line(
                'h_aube',
                L(
                    'Vos légions encerclent notre cité. Des familles vivent ici !',
                    'Your legions surround our city. Families live here!',
                ),
            ),
            line(
                S,
                L(
                    'Sous leurs maisons dorment ceux qui ont sauvé vos ancêtres.',
                    'Under their houses sleep the ones who saved your ancestors.',
                ),
            ),
            line(
                'h_aube',
                L(
                    'Personne ne nous l’a jamais dit. Laissez-nous le temps de comprendre.',
                    'Nobody ever told us. Give us time to understand.',
                ),
            ),
            line(
                S,
                L(
                    'Vous avez eu mille ans. Partez, ou rejoignez nos rangs.',
                    'You have had a thousand years. Leave, or join our ranks.',
                ),
            ),
            line(
                'h_aube',
                L(
                    'Je défendrai les vivants, même contre ceux qui les ont sauvés !',
                    'I will defend the living, even against those who saved them!',
                ),
            ),
        ],
        win: line(
            'h_aube',
            L(
                'Les portes tombent… Laissez au moins fuir les familles.',
                'The gates are falling… At least let the families flee.',
            ),
        ),
        lose: line('h_aube', L('La cité tient encore. Retournez dormir.', 'The city still stands. Go back to sleep.')),
        scene: narration(
            'hist_squelettes_scene1',
            L(
                'La légion chasse les habitants et abat leurs maisons pour dégager les tombes. Dans les fondations, le général trouve un sceau magique gravé sur chaque cercueil. Les morts n’ont pas seulement été oubliés : quelqu’un les a enfermés.',
                'The legion drives out the inhabitants and tears down their houses to clear the graves. In the foundations, the general finds a magic seal carved on every coffin. The dead were not just forgotten: someone locked them in.',
            ),
        ),
    },
    {
        id: 'hist_squelettes_2',
        tale: L(
            'Le même sceau mène la légion jusqu’à une montagne naine. Dans les galeries, les mineurs creusent un filon blanc qui n’est pas de la pierre : ce sont des ossements. Les forgerons les broient pour graver leurs runes. Au fond, le maître de forge Brunnar fait barrer le passage.',
            'The same seal leads the legion to a dwarven mountain. In the tunnels, miners dig a white vein that is not stone: it is bone. The smiths grind it up to carve their runes. Deep inside, the forge master Brunnar has the passage barred.',
        ),
        pitch: L(
            'Descendez dans les mines naines où l’on broie les os de vos soldats.',
            'Go down into the dwarven mines where your soldiers’ bones are ground up.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_squelettes_2',
        title: L('Les profondeurs de la forge', 'The Depths of the Forge'),
        foe: 'na_brunhilde',
        before: [
            line(
                'na_brunhilde',
                L(
                    'Mes forges arment tout un royaume. Vous ne les éteindrez pas !',
                    'My forges arm a whole kingdom. You will not put them out!',
                ),
            ),
            line(
                S,
                L('Tes runes sont faites avec les os de mes soldats.', 'Your runes are made from my soldiers’ bones.'),
            ),
            line(
                'na_brunhilde',
                L(
                    'Nos rois le savaient peut-être. Mes mineurs, eux, n’en savaient rien.',
                    'Our kings may have known. My miners knew nothing.',
                ),
            ),
            line(
                S,
                L(
                    'Qu’ils sortent de la mine. Vos rois paieront pour eux.',
                    'Let them leave the mine. Your kings will pay for them.',
                ),
            ),
            line('na_brunhilde', L('Je ne vous laisserai pas les poursuivre !', 'I will not let you hunt them down!')),
        ],
        win: line(
            'na_brunhilde',
            L(
                'Prenez vos morts… Les miens fuient par les galeries.',
                'Take your dead… Mine are fleeing through the tunnels.',
            ),
        ),
        lose: line('na_brunhilde', L('La montagne ne cède pas aux morts.', 'The mountain does not yield to the dead.')),
        scene: narration(
            'hist_squelettes_scene2',
            L(
                'Les forges s’effondrent et les royaumes nains perdent leurs armes. La légion relève les os de ses camarades, un à un. Sur chaque rune brisée, le général retrouve le même sceau, signé d’une main humaine.',
                'The forges collapse and the dwarven kingdoms lose their weapons. The legion raises its comrades’ bones, one by one. On every broken rune, the general finds the same seal, signed by a human hand.',
            ),
        ),
    },
    {
        id: 'hist_squelettes_3',
        tale: L(
            'Plus loin, les elfes ont planté des vergers sacrés sur un autre champ de tombes. La Veilleuse des tombes, gardienne des morts, s’agenouille devant une stèle presque mangée par les racines. Les elfes ont gardé les archives de ces lieux : elles disent qui a posé le sceau. Le druide Faelar refuse de les livrer.',
            'Farther on, the elves planted sacred orchards over another field of graves. The Grave Warden, keeper of the dead, kneels before a headstone almost swallowed by roots. The elves kept the archives of this place: they say who laid the seal. The druid Faelar refuses to hand them over.',
        ),
        pitch: L(
            'Traversez les jardins elfes qui ont poussé sur vos tombes.',
            'Cross the elven gardens that grew over your graves.',
        ),
        reward: { gems: 100, card: 'sq_gardienne_tombes' },
        trophy: 'tr_hist_squelettes_3',
        title: L('Les jardins silencieux', 'The Silent Gardens'),
        foe: 'el_faelar',
        before: [
            line(
                'el_faelar',
                L(
                    'Ces jardins nourrissent nos enfants. Pourquoi les détruire ?',
                    'These gardens feed our children. Why destroy them?',
                ),
            ),
            line(
                S,
                L(
                    'Vos racines étouffent les tombes de mes compagnons.',
                    'Your roots are choking my companions’ graves.',
                ),
            ),
            line(
                'el_faelar',
                L(
                    'Nous pensions protéger ces pierres, pas les profaner.',
                    'We thought we were protecting these stones, not defiling them.',
                ),
            ),
            line(
                S,
                L(
                    'Alors donne-moi vos archives. Je veux le nom de celui qui nous a enfermés.',
                    'Then give me your archives. I want the name of whoever locked us in.',
                ),
            ),
            line(
                'el_faelar',
                L(
                    'Ces écrits sont sacrés. La forêt se dressera contre vous !',
                    'These writings are sacred. The forest will rise against you!',
                ),
            ),
        ],
        win: line(
            'el_faelar',
            L('Prenez les archives… et laissez partir les enfants.', 'Take the archives… and let the children go.'),
        ),
        lose: line('el_faelar', L('Les racines défendront les vivants.', 'The roots will defend the living.')),
        scene: narration(
            'hist_squelettes_scene3',
            L(
                'La Veilleuse arrache les racines pendant que la légion brûle les vergers. Des familles elfes fuient. Dans les archives, un nom revient sur chaque page : Malrec, archimage humain, Maître des sceaux. Et une adresse : le palais des fées.',
                'The Warden tears out the roots while the legion burns the orchards. Elven families flee. In the archives, one name appears on every page: Malrec, human archmage, Master of Seals. And a place: the fairy palace.',
            ),
        ),
    },
    {
        id: 'hist_squelettes_4',
        tale: L(
            'Le palais des fées se dresse sur un lac noyé de brume. Les archives disent qu’il a été bâti sur le dernier tombeau, celui des chefs de l’armée. Sur l’autre rive, les lanternes s’éteignent une à une à l’approche des morts. La reine Titania attend sur la chaussée.',
            'The fairy palace stands on a lake drowned in mist. The archives say it was built on the last tomb, the tomb of the army’s leaders. On the far shore, the lanterns go out one by one as the dead approach. Queen Titania waits on the causeway.',
        ),
        pitch: L('Franchissez les brumes et prenez le palais des fées.', 'Cross the mists and take the fairy palace.'),
        reward: { pack: true },
        trophy: 'tr_hist_squelettes_4',
        title: L('Le palais des brumes', 'The Palace of Mists'),
        foe: 'fe_titania',
        before: [
            line(
                'fe_titania',
                L(
                    'Mon palais abrite des réfugiés. Vous ne toucherez pas à ses portes.',
                    'My palace shelters refugees. You will not touch its gates.',
                ),
            ),
            line(
                S,
                L('Il a été bâti sur notre dernier tombeau. Rends-le.', 'It was built on our last tomb. Give it back.'),
            ),
            line(
                'fe_titania',
                L(
                    'L’archimage Malrec nous a juré que ces pierres étaient vides.',
                    'The archmage Malrec swore to us that these stones were empty.',
                ),
            ),
            line(
                S,
                L(
                    'Il a menti à tout le monde. Tes tours tomberont avec son mensonge.',
                    'He lied to everyone. Your towers will fall with his lie.',
                ),
            ),
            line(
                'fe_titania',
                L(
                    'Alors je gagnerai le temps qu’il faut pour sauver les miens !',
                    'Then I will buy the time I need to save my people!',
                ),
            ),
        ],
        win: line('fe_titania', L('Le passage est ouvert… Fuyez, tous !', 'The way is open… Everyone, flee!')),
        lose: line('fe_titania', L('Les brumes cachent encore mon peuple.', 'The mists still hide my people.')),
        scene: narration(
            'hist_squelettes_scene4',
            L(
                'Le palais s’écroule. Dans la crypte, le général lit la vérité : après la victoire, Malrec a scellé l’armée des héros pour qu’aucun d’eux ne lui dispute le pouvoir. Et son sort final est prêt : asservir tous les morts du monde.',
                'The palace collapses. In the crypt, the general reads the truth: after the victory, Malrec sealed away the army of heroes so none of them could challenge his power. And his final spell is ready: to enslave every dead soul in the world.',
            ),
        ),
    },
    {
        id: 'hist_squelettes_5',
        tale: L(
            'La légion gravit la route en lacets qui mène à la tour de Malrec. Des éclairs silencieux traversent les fenêtres et une poussière bleue se dépose sur les armures : le sort a déjà commencé. Le général sent ses propres os lui désobéir. Il fait l’appel ; chaque soldat répond d’un coup sur son bouclier.',
            'The legion climbs the winding road to Malrec’s tower. Silent lightning flashes behind the windows and blue dust settles on the armor: the spell has already begun. The general feels his own bones disobeying him. He calls the roll; each soldier answers with a blow on his shield.',
        ),
        pitch: L(
            'Montez jusqu’à la tour de l’archimage et brisez son sceau.',
            'Climb to the archmage’s tower and break his seal.',
        ),
        reward: { gems: 100, card: 'sq_serment_general', title: true },
        trophy: 'tr_hist_squelettes_5',
        title: L('La tour au crépuscule', 'The Tower at Dusk'),
        foe: 'h_archimage',
        heart: 14,
        mana: 1,
        before: [
            line(
                'h_archimage',
                L(
                    'J’ai scellé vos tombes après votre victoire. Aujourd’hui, vous serez mon armée éternelle.',
                    'I sealed your graves after your victory. Today you will become my eternal army.',
                ),
            ),
            line(
                S,
                L(
                    'Tu as laissé les royaumes piétiner nos tombes pendant que tu préparais ton sort.',
                    'You let the kingdoms trample our graves while you prepared your spell.',
                ),
            ),
            line(
                'h_archimage',
                L(
                    'Et vous les avez affaiblis pour moi. Merci de vos services.',
                    'And you weakened them for me. Thank you for your service.',
                ),
            ),
            line(
                S,
                L(
                    'Nous avons brisé leurs royaumes. Nous briserons aussi tes chaînes.',
                    'We broke their kingdoms. We will break your chains too.',
                ),
            ),
            line(
                'h_archimage',
                L(
                    'Vos os m’appartiendront jusqu’à la fin des âges !',
                    'Your bones will be mine until the end of time!',
                ),
            ),
        ],
        win: line(
            'h_archimage',
            L(
                'Le sceau se brise… Vous ne savez pas ce qu’il va vous coûter !',
                'The seal is breaking… You have no idea what it will cost you!',
            ),
        ),
        lose: line('h_archimage', L('À genoux, mes soldats éternels.', 'Kneel, my eternal soldiers.')),
    },
];
STORIES.squelettes = {
    id: 'squelettes',
    faction: 'squelettes',
    title: L('Le Serment des tombes', 'The Oath of Graves'),
    pitch: L(
        'Menez les morts contre les royaumes vivants et réclamez une dette oubliée.',
        'Lead the dead against the living kingdoms and claim a forgotten debt.',
    ),
    card: 'sq_serment_general',
    titleReward: L('Gardien du Serment', 'Keeper of the Oath'),
    chapters: skeletonChapters,
    intro: [
        narration(
            'hist_squelettes_intro1',
            L(
                'Il y a mille ans, le ciel s’est déchiré et une tempête de feu s’est abattue sur le monde. Une armée de héros a donné sa vie pour refermer la Déchirure et sauver tous les peuples vivants.',
                'A thousand years ago, the sky tore open and a firestorm fell upon the world. An army of heroes gave their lives to close the Rift and save every living people.',
            ),
        ),
        narration(
            'hist_squelettes_intro2',
            L(
                'Humains, nains, elfes et fées ont juré d’honorer leurs tombes pour toujours. Puis les siècles ont passé. Des cités, des mines, des jardins et des palais ont recouvert les sépultures, et plus personne ne se souvient de rien.',
                'Humans, dwarves, elves and fairies swore to honor their graves forever. Then the centuries passed. Cities, mines, gardens and palaces covered the burial grounds, and nobody remembers anything anymore.',
            ),
        ),
        narration(
            'hist_squelettes_intro3',
            L(
                'Quand un chantier éventre sa tombe, le général des héros se relève. Il appelle ses soldats, et des milliers de morts répondent. Ensemble, ils marchent sur les royaumes pour reprendre leurs tombes. Les vivants apprendront à craindre ceux qui les ont sauvés.',
                'When a building site breaks open his grave, the general of the heroes rises. He calls his soldiers, and thousands of dead answer. Together they march on the kingdoms to take back their graves. The living will learn to fear those who saved them.',
            ),
        ),
    ],
    epilogue: [
        narration(
            'hist_squelettes_epilogue',
            L(
                'Malrec tombe. Pour briser son sceau, il faut un prix : le général offre sa propre mémoire. Il ne reconnaîtra plus les compagnons qu’il a menés au combat, mais la légion est libre.',
                'Malrec falls. Breaking his seal has a price: the general offers up his own memory. He will no longer recognize the companions he led into battle, but the legion is free.',
            ),
        ),
        narration(
            'hist_squelettes_epilogue',
            L(
                'Les royaumes sont ravagés. Les survivants jurent de rendre les tombes aux morts et gravent un nouveau serment dans la pierre, sous la garde de la légion. Il a coûté des vies innombrables.',
                'The kingdoms lie in ruins. The survivors swear to give the graves back to the dead and carve a new oath in stone, under the legion’s guard. It cost countless lives.',
            ),
        ),
        narration(
            'hist_squelettes_epilogue',
            L(
                'Le général demande son nom à la Veilleuse. Elle le lui répète, sachant qu’il faudra bientôt le lui redire.',
                'The general asks the Warden for his name. She tells him again, knowing she will soon have to repeat it.',
            ),
        ),
    ],
};

const E = 'el_aelune';
const elfChapters: StoryChapter[] = [
    {
        id: 'hist_elfes_1',
        tale: L(
            'Aélune guide les archers par un sentier de ronces jusqu’aux anciennes ruines elfes. Les dragons s’y sont installés depuis longtemps, et les kobolds qui les servent ont entassé leur trésor sous les arches. Gruk, leur roi, compte ses pièces assis sur un rocher. Les Arcs de lune sont quelque part sous son or.',
            'Aélune leads the archers along a bramble path to the old elven ruins. Dragons settled there long ago, and the kobolds who serve them have piled up their treasure beneath the arches. Gruk, their king, sits on a rock counting his coins. The Moon Bows are somewhere under his gold.',
        ),
        pitch: L(
            'Retrouvez les Arcs de lune dans les ruines occupées par les dragons.',
            'Find the Moon Bows in the ruins the dragons have taken over.',
        ),
        reward: { gems: 100 },
        trophy: 'tr_hist_elfes_1',
        title: L('Les ruines sous les ailes', 'The Ruins Beneath the Wings'),
        foe: 'dr_gruk',
        before: [
            line(
                'dr_gruk',
                L(
                    'Ces ruines sont à moi. Je défendrai tout ce qu’elles abritent !',
                    'These ruins are mine. I will defend all they shelter!',
                ),
            ),
            line(
                E,
                L(
                    'Les Arcs de lune y sont cachés. Sans eux, notre forêt brûlera.',
                    'The Moon Bows are hidden here. Without them, our forest will burn.',
                ),
            ),
            line(
                'dr_gruk',
                L(
                    'Ces arcs sont aux dragons. Je les garde pour eux.',
                    'Those bows are the dragons’. I guard them for them.',
                ),
            ),
            line(
                E,
                L(
                    'Nous prendrons les arcs. Ton trésor, tu peux le garder.',
                    'We will take the bows. You can keep your treasure.',
                ),
            ),
            line(
                'dr_gruk',
                L(
                    'Tes promesses ne sauveront pas les miens des dragons !',
                    'Your promises will not save my people from the dragons!',
                ),
            ),
        ],
        win: line(
            'dr_gruk',
            L(
                'Prenez vos arcs ! Les dragons me demanderont des comptes.',
                'Take your bows! The dragons will hold me to account for this.',
            ),
        ),
        lose: line(
            'dr_gruk',
            L(
                'Les dragons garderont leur trésor. Vos morts en paieront le prix.',
                'The dragons keep their treasure. Your dead pay the price.',
            ),
        ),
        scene: narration(
            'hist_elfes_scene1',
            L(
                'Sous les arches, les elfes retrouvent les Arcs de lune, intacts. Aélune, qui a grandi parmi les dragons avant de revenir chez les elfes, reconnaît des nids abandonnés. Elle interdit de les brûler : les dragons ne sont pas partis sans raison.',
                'Beneath the arches, the elves find the Moon Bows, intact. Aélune, who grew up among dragons before returning to the elves, recognizes abandoned nests. She forbids anyone to burn them: the dragons did not leave without a reason.',
            ),
        ),
    },
    {
        id: 'hist_elfes_2',
        tale: L(
            'Pour atteindre le sanctuaire lunaire, il faut passer par un défilé de cendres, au pied du volcan. Les elfes y montent les arcs enveloppés de toile sur le dos. Au sommet, Vorlag Cœur-de-braise garde le passage pour protéger les familles dragonnes réfugiées derrière lui.',
            'To reach the moon sanctuary, they must go through an ash-choked pass at the foot of the volcano. The elves climb it with the bows wrapped in cloth on their backs. At the top, Vorlag Emberheart guards the pass to protect the dragon families sheltering behind him.',
        ),
        pitch: L(
            'Franchissez le défilé gardé par le grand dragon Vorlag.',
            'Cross the pass guarded by the great dragon Vorlag.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_elfes_2',
        title: L('Le passage des cendres', 'The Ash Pass'),
        foe: 'dr_vorlag',
        before: [
            line(
                'dr_vorlag',
                L(
                    'Je suis Vorlag Cœur-de-braise. Aucun elfe ne franchira mon sommet.',
                    'I am Vorlag Emberheart. No elf will cross my summit.',
                ),
            ),
            line(
                E,
                L(
                    'La lune se fissure. Si elle tombe, ton sommet brûlera avec notre forêt.',
                    'The moon is cracking. If it falls, your summit will burn along with our forest.',
                ),
            ),
            line(
                'dr_vorlag',
                L(
                    'Les miens se cachent derrière moi. Je ne les abandonnerai pas.',
                    'My people are hiding behind me. I will not abandon them.',
                ),
            ),
            line(E, L('Nous ne leur voulons aucun mal. Laisse-nous passer.', 'We mean them no harm. Let us through.')),
            line(
                'dr_vorlag',
                L(
                    'Les elfes disaient déjà ça il y a mille ans. Prouve-le contre mes flammes !',
                    'Elves said that a thousand years ago too. Prove it against my flames!',
                ),
            ),
        ],
        win: line(
            'dr_vorlag',
            L('Passe. Mais si tu mens, je te retrouverai.', 'Go. But if you are lying, I will find you.'),
        ),
        lose: line('dr_vorlag', L('Ma montagne tient encore.', 'My mountain still stands.')),
        scene: narration(
            'hist_elfes_scene2',
            L(
                'Le passage est ouvert, mais pendant le combat, des braises ont atteint la forêt. Une partie des archers reste en arrière pour protéger les familles elfes. Aélune emmène les autres vers le sanctuaire.',
                'The pass is open, but during the fight, embers reached the forest. Some of the archers stay behind to protect the elven families. Aélune takes the rest toward the sanctuary.',
            ),
        ),
    },
    {
        id: 'hist_elfes_3',
        tale: L(
            'Le sanctuaire lunaire est en ruines. Sur la mosaïque du sol, une griffe a lacéré le grand croissant de lune. Aélune y retrouve Cendrine, une amie d’enfance. Elle s’est installée là pour couver un œuf qui refuse d’éclore. Les anciens écrits du conseil elfe sont cachés derrière son nid.',
            'The moon sanctuary lies in ruins. On the mosaic floor, a claw has slashed through the great crescent moon. Here Aélune finds Cendrine, a childhood friend. She has settled here to brood an egg that refuses to hatch. The elven council’s old writings are hidden behind her nest.',
        ),
        pitch: L(
            'Traversez le sanctuaire où Cendrine, une amie d’enfance, veille sur son œuf de dragon.',
            'Cross the sanctuary where Cendrine, a childhood friend, guards her dragon egg.',
        ),
        reward: { gems: 100, card: 'el_arc_aurore' },
        trophy: 'tr_hist_elfes_3',
        title: L('Le nid dans la pierre', 'The Nest in the Stone'),
        foe: 'dr_cendrine',
        before: [
            line(
                'dr_cendrine',
                L(
                    'Reculez. Mon œuf n’éclot pas, et je ne le laisserai pas seul.',
                    'Stay back. My egg will not hatch, and I will not leave it alone.',
                ),
            ),
            line(
                E,
                L(
                    'Cendrine, c’est moi. J’ai besoin des écrits qui sont derrière toi.',
                    'Cendrine, it is me. I need the writings behind you.',
                ),
            ),
            line(
                'dr_cendrine',
                L(
                    'Partout, les petits dragons meurent avant de naître. Quelque chose leur vole leur souffle.',
                    'Everywhere, baby dragons are dying before they are born. Something is stealing their breath.',
                ),
            ),
            line(
                E,
                L(
                    'Alors laisse-moi lire. La réponse est peut-être dans ces écrits.',
                    'Then let me read. The answer may be in those writings.',
                ),
            ),
            line(
                'dr_cendrine',
                L(
                    'Je ne risquerai pas sa vie sur une promesse d’elfe !',
                    'I will not risk its life on an elf’s promise!',
                ),
            ),
        ],
        win: line(
            'dr_cendrine',
            L(
                'Les écrits sont derrière le nid. Ne touche pas à mon petit.',
                'The writings are behind the nest. Do not touch my little one.',
            ),
        ),
        lose: line('dr_cendrine', L('Personne n’approchera de mon œuf.', 'No one will come near my egg.')),
        scene: narration(
            'hist_elfes_scene3',
            L(
                'Derrière le nid, Aélune trouve les registres scellés de l’ancien conseil. Une page a été arrachée, celle qui explique comment la prison fonctionne. Cendrine décide de suivre les elfes, son œuf serré contre elle.',
                'Behind the nest, Aélune finds the old council’s sealed records. A page has been torn out: the one that explains how the prison works. Cendrine decides to follow the elves, her egg held tight against her.',
            ),
        ),
    },
    {
        id: 'hist_elfes_4',
        tale: L(
            'La route argentée monte vers la prison, sous une lune devenue rouge. À chaque secousse, des pierres tombent du ciel. Au milieu de la route, Gruk attend avec sa bande de kobolds. Il agite une vieille feuille de parchemin : la page arrachée. Les dragons l’ont payé pour la garder.',
            'The silver road climbs toward the prison, beneath a moon turned red. With every tremor, stones fall from the sky. In the middle of the road, Gruk waits with his band of kobolds. He waves an old sheet of parchment: the torn-out page. The dragons paid him to keep it.',
        ),
        pitch: L(
            'Reprenez la page manquante avant que la lune ne se brise.',
            'Get back the missing page before the moon breaks.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_elfes_4',
        title: L('La route argentée', 'The Silver Road'),
        foe: 'dr_gruk',
        before: [
            line(
                'dr_gruk',
                L('Vous cherchez ça ? Ça vaut sûrement une fortune.', 'Looking for this? It must be worth a fortune.'),
            ),
            line(
                E,
                L(
                    'Cette page explique ce qui arrive aux œufs. Donne-la-nous.',
                    'That page explains what is happening to the eggs. Give it to us.',
                ),
            ),
            line(
                'dr_gruk',
                L(
                    'Les dragons m’ont payé pour la garder. Je prends mes contrats au sérieux.',
                    'The dragons paid me to keep it. I take my contracts seriously.',
                ),
            ),
            line(
                'dr_cendrine',
                L(
                    'Gruk, mon petit est en train de mourir. Nous devons savoir.',
                    'Gruk, my little one is dying. We have to know.',
                ),
            ),
            line(
                'dr_gruk',
                L(
                    'Alors venez la prendre. Je mourrai avant de la céder !',
                    'Then come and take it. I will die before yielding it!',
                ),
            ),
        ],
        win: line(
            'dr_gruk',
            L(
                'Tenez. Si les dragons me retrouvent, je paierai cet échec.',
                'Here. If the dragons find me, I will pay for this failure.',
            ),
        ),
        lose: line('dr_gruk', L('Un contrat est un contrat !', 'A contract is a contract!')),
        scene: narration(
            'hist_elfes_scene4',
            L(
                'La page révèle le crime du conseil elfe : depuis mille ans, la prison se nourrit de la vie des dragons à naître. Les Arcs de lune peuvent couper ce lien, mais quelqu’un devra retenir Zyrathiel avec son propre cœur pendant ce temps. Aélune décide que ce sera elle.',
                'The page reveals the elven council’s crime: for a thousand years, the prison has fed on the life of unborn dragons. The Moon Bows can cut that link, but someone will have to hold Zyrathiel back with their own heart while it is done. Aélune decides it will be her.',
            ),
        ),
    },
    {
        id: 'hist_elfes_5',
        tale: L(
            'Au pied de la prison, la poussière de lune tourbillonne autour des archers. Aélune leur montre où se placer, chacun avec son arc. Puis la pierre éclate : Zyrathiel passe la tête par la fissure, plus grand qu’une montagne. Cendrine reste près d’Aélune, sans un mot.',
            'At the foot of the prison, moon dust swirls around the archers. Aélune shows them where to stand, each with a bow. Then the stone bursts: Zyrathiel thrusts his head through the crack, bigger than a mountain. Cendrine stays close to Aélune, without a word.',
        ),
        pitch: L(
            'Affrontez le dragon ancestral au pied de la prison qui se brise.',
            'Face the ancestral dragon at the foot of the breaking prison.',
        ),
        reward: { gems: 100, card: 'el_trait_astre', title: true },
        trophy: 'tr_hist_elfes_5',
        title: L('Au bord de la lune', 'At the Edge of the Moon'),
        foe: 'dr_zyrathiel',
        heart: 17,
        mana: 1,
        before: [
            line(
                'dr_zyrathiel',
                L(
                    'Mille ans dans la pierre ! Je réduirai votre monde en cendres.',
                    'A thousand years in stone! I will turn your world to ash.',
                ),
            ),
            line(
                E,
                L(
                    'Notre conseil a volé la vie des tiens. Nous allons rompre ce lien.',
                    'Our council stole your people’s lives. We are going to break that link.',
                ),
            ),
            line(
                'dr_zyrathiel',
                L(
                    'Vos regrets ne rendront pas les morts. Je prendrai votre forêt.',
                    'Your regrets will not bring back the dead. I will take your forest.',
                ),
            ),
            line(
                E,
                L(
                    'Je retiendrai ton feu. Les arcs sauveront les deux peuples.',
                    'I will hold back your fire. The bows will save both peoples.',
                ),
            ),
            line('dr_zyrathiel', L('Alors brûle avec ton serment !', 'Then burn with your oath!')),
        ],
        win: line(
            'dr_zyrathiel',
            L('Cette lumière… elle ne vient plus des miens…', 'This light… it no longer comes from my kin…'),
        ),
        lose: line('dr_zyrathiel', L('Le monde brûlera sous ma lune.', 'The world will burn beneath my moon.')),
    },
];
STORIES.elfes = {
    id: 'elfes',
    faction: 'elfes',
    title: L('La Prison de lune', 'The Moon Prison'),
    pitch: L(
        'Reprenez les arcs anciens pour sauver la forêt sous une lune qui se fissure.',
        'Reclaim the ancient bows to save the forest beneath a cracking moon.',
    ),
    card: 'el_trait_astre',
    titleReward: L('Archer de la lune', 'Moon Archer'),
    chapters: elfChapters,
    intro: [
        narration(
            'hist_elfes_intro1',
            L(
                'Il y a mille ans, le dragon ancestral Zyrathiel a voulu brûler le monde. Les elfes l’ont enfermé dans la lune, au prix d’une guerre terrible.',
                'A thousand years ago, the ancestral dragon Zyrathiel tried to burn the world. The elves locked him inside the moon, at the cost of a terrible war.',
            ),
        ),
        narration(
            'hist_elfes_intro2',
            L(
                'Aujourd’hui, des fissures lumineuses courent sur la lune et les nuits deviennent rouges. Les dragons se rassemblent, et la forêt elfe tremble.',
                'Today, glowing cracks are spreading across the moon and the nights are turning red. The dragons are gathering, and the elven forest trembles.',
            ),
        ),
        narration(
            'hist_elfes_intro3',
            L(
                'Pour réparer la prison, il faut les Arcs de lune, cachés dans d’anciennes ruines elfes que les dragons occupent aujourd’hui. Aélune, une elfe qui a grandi parmi les dragons, connaît le chemin.',
                'To repair the prison, the elves need the Moon Bows, hidden in old elven ruins that the dragons now occupy. Aélune, an elf who grew up among dragons, knows the way.',
            ),
        ),
    ],
    epilogue: [
        narration(
            'hist_elfes_epilogue',
            L(
                'Aélune offre son cœur à la prison et retient Zyrathiel. Les archers tirent : le lien qui volait la vie des dragons à naître est coupé. Désormais, c’est le feu de Zyrathiel lui-même qui nourrit ses chaînes.',
                'Aélune offers her heart to the prison and holds Zyrathiel back. The archers loose their arrows: the link that stole the life of unborn dragons is cut. From now on, Zyrathiel’s own fire feeds his chains.',
            ),
        ),
        narration(
            'hist_elfes_epilogue',
            L(
                'Cendrine partage le souffle de son œuf avec Aélune et la ramène à la vie. Mais l’elfe ne verra plus jamais la lune : ses yeux ont servi de passage. La forêt et les dragons sont sauvés, et les elfes révèlent à tous le crime de leur conseil.',
                'Cendrine shares her egg’s breath with Aélune and brings her back to life. But the elf will never see the moon again: her eyes served as the passage. The forest and the dragons are saved, and the elves reveal their council’s crime to everyone.',
            ),
        ),
        narration(
            'hist_elfes_epilogue',
            L(
                'L’œuf ne s’est pas ouvert, mais il est chaud de nouveau : il respire. Gruk réclame sa pièce pour avoir gardé la page ; personne ne lui répond. Dans les nids, Cendrine compte les coquilles froides de ceux qui ne naîtront jamais.',
                'The egg has not opened, but it is warm again: it breathes. Gruk demands his coin for guarding the page; no one answers. Among the nests, Cendrine counts the cold shells of those who will never be born.',
            ),
        ),
    ],
};

const D = 'na_runa';
const dwarfChapters: StoryChapter[] = [
    {
        id: 'hist_nains_1',
        tale: L(
            'Runar et Bardin descendent les marches taillées par les dernières équipes de mineurs. Les lampes abandonnées fument encore et une odeur de soufre a remplacé celle du métal. Les mineurs sont coincés au fond de la galerie. Entre eux et les secours, la démoniste Malva et ses diablotins.',
            'Runar and Bardin go down the steps cut by the last mining crews. Abandoned lamps are still smoking, and a smell of sulfur has replaced the smell of metal. The miners are trapped at the bottom of the tunnel. Between them and their rescuers stand the warlock Malva and her imps.',
        ),
        pitch: L(
            'Repoussez les premiers démons et sauvez les mineurs pris au piège.',
            'Drive back the first demons and save the trapped miners.',
        ),
        reward: { gems: 100 },
        trophy: 'tr_hist_nains_1',
        title: L('Les galeries nouvelles', 'The New Tunnels'),
        foe: 'de_malva',
        before: [
            line(
                'de_malva',
                L(
                    'Vos mineurs ont ouvert une porte. Mes diablotins vont s’y engouffrer.',
                    'Your miners opened a door. My imps will pour through it.',
                ),
            ),
            line(
                D,
                L(
                    'Ils sont coincés derrière toi. Laisse-nous les sortir de là.',
                    'They are trapped behind you. Let us get them out.',
                ),
            ),
            line(
                'de_malva',
                L(
                    'Et renoncer à cette galerie ? Elle mène tout droit à vos greniers.',
                    'And give up this tunnel? It leads straight to your granaries.',
                ),
            ),
            line(
                D,
                L(
                    'Nos greniers sont vides. Notre peuple meurt déjà de faim.',
                    'Our granaries are empty. Our people are already starving.',
                ),
            ),
            line(
                'de_malva',
                L('Alors mes diablotins dévoreront les vôtres !', 'Then my imps will devour your people!'),
            ),
        ],
        win: line(
            'de_malva',
            L(
                'Prenez vos mineurs. Il y a bien d’autres passages.',
                'Take your miners. There are plenty of other ways in.',
            ),
        ),
        lose: line('de_malva', L('Une galerie de plus pour mes démons !', 'One more tunnel for my demons!')),
        scene: narration(
            'hist_nains_scene1',
            L(
                'Runar et Bardin ramènent les mineurs à la surface. Sous les décombres, Runar, graveur de runes, remarque une pierre ancienne couverte de signes. Quelqu’un les a effacés à coups de marteau.',
                'Runar and Bardin bring the miners back up. Under the rubble, Runar, a rune carver, notices an ancient stone covered in signs. Someone has hammered them away.',
            ),
        ),
    },
    {
        id: 'hist_nains_2',
        tale: L(
            'Les démons montent dans la cité et les familles naines doivent fuir. La seule route passe par les grottes chaudes des Sauriens, qui ont eux aussi été chassés de chez eux par les flammes. Dans la vapeur, Sssak, chasseur de venin, barre le passage.',
            'The demons are climbing into the city and the dwarven families must flee. The only road runs through the warm caves of the Saurians, who were also driven from their homes by the flames. In the steam, Sssak, the venom hunter, blocks the way.',
        ),
        pitch: L(
            'Ouvrez une route aux familles naines à travers les grottes des Sauriens.',
            'Open a road for the dwarven families through the Saurian caves.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_nains_2',
        title: L('Les grottes chaudes', 'The Warm Caves'),
        foe: 'sa_sssak',
        before: [
            line(
                'sa_sssak',
                L(
                    'Vos pioches ont réveillé ce feu et chassé les miens de leurs grottes. Vous ne passerez pas.',
                    'Your picks woke this fire and drove my people from their caves. You will not pass.',
                ),
            ),
            line(
                D,
                L(
                    'Nos familles fuient les mêmes flammes que les vôtres. Laisse-les traverser.',
                    'Our families are fleeing the same flames as yours. Let them through.',
                ),
            ),
            line(
                'sa_sssak',
                L(
                    'Les miennes ont perdu leurs nids. Qui leur ouvrira un chemin, à elles ?',
                    'Mine have lost their nests. Who will open a road for them?',
                ),
            ),
            line(
                D,
                L(
                    'Nous partagerons la route. Mais nous ne pouvons pas rester ici.',
                    'We will share the road. But we cannot stay here.',
                ),
            ),
            line(
                'sa_sssak',
                L(
                    'Alors avance, et voyons si ton marteau résiste au venin.',
                    'Then come forward, and let us see if your hammer can stand the venom.',
                ),
            ),
        ],
        win: line(
            'sa_sssak',
            L(
                'Je laisse passer vos petits. Les miens viennent avec eux.',
                'I will let your little ones through. Mine are coming with them.',
            ),
        ),
        lose: line(
            'sa_sssak',
            L('Les miens trouveront un refuge avant les vôtres.', 'My people will find shelter before yours.'),
        ),
        scene: narration(
            'hist_nains_scene2',
            L(
                'Nains et Sauriens s’enfuient ensemble par un étroit passage. Hrolf, le guerrier, couvre leur retraite. Derrière eux, la chaleur fend la roche et toute la cité tremble.',
                'Dwarves and Saurians escape together through a narrow passage. Hrolf, the warrior, covers their retreat. Behind them, the heat splits the rock and the whole city shakes.',
            ),
        ),
    },
    {
        id: 'hist_nains_3',
        tale: L(
            'Les forges du clan sont reliées au reste de la cité par un seul pont de pierre. Si les démons le prennent, la cité sera coupée en deux. Sur le pont, les forgerons empilent des lingots pour se faire un rempart. En face, le seigneur démon Azrak s’avance.',
            'The clan’s forges are linked to the rest of the city by a single stone bridge. If the demons take it, the city will be cut in two. On the bridge, the smiths stack ingots to make a wall. Across from them, the demon lord Azrak steps forward.',
        ),
        pitch: L(
            'Défendez le pont des forges avant que la cité soit coupée en deux.',
            'Defend the forge bridge before the city is cut in two.',
        ),
        reward: { gems: 100, card: 'na_marteau_braise' },
        trophy: 'tr_hist_nains_3',
        title: L('Le pont des forges', 'The Forge Bridge'),
        foe: 'de_azrak',
        before: [
            line(
                'de_azrak',
                L(
                    'Vos forges sont belles. Je vais les prendre pour les miens.',
                    'Your forges are beautiful. I am taking them for my people.',
                ),
            ),
            line(
                'na_durgan',
                L(
                    'Elles nourrissent le clan depuis des siècles. Tu n’en auras pas une enclume.',
                    'They have fed the clan for centuries. You will not get a single anvil.',
                ),
            ),
            line(
                'de_azrak',
                L(
                    'La chose qui dort en bas s’éveille. Même mes flammes la craignent.',
                    'The thing sleeping below is waking up. Even my flames fear it.',
                ),
            ),
            line(D, L('Alors aide-nous à refermer le passage.', 'Then help us close the passage.')),
            line(
                'de_azrak',
                L('Je préfère régner sur ce qui restera de vous.', 'I would rather rule over whatever is left of you.'),
            ),
        ],
        win: line(
            'de_azrak',
            L(
                'Gardez vos forges. Les profondeurs vous les reprendront bientôt.',
                'Keep your forges. The depths will take them back soon enough.',
            ),
        ),
        lose: line('de_azrak', L('Ces enclumes sont à moi, maintenant.', 'These anvils are mine now.')),
        scene: narration(
            'hist_nains_scene3',
            L(
                'Le pont tient, mais des forgerons restent en arrière pour ralentir les démons. Runar assemble les morceaux de la pierre effacée : c’était un sceau, posé par les ancêtres pour garder quelque chose enfermé. Pour comprendre, il lui faut le registre des premières mines.',
                'The bridge holds, but some smiths stay behind to slow the demons. Runar fits the pieces of the scratched-out stone together: it was a seal, laid by the ancestors to keep something locked away. To understand it, he needs the register of the first mines.',
            ),
        ),
    },
    {
        id: 'hist_nains_4',
        tale: L(
            'Runar emporte la pierre du sceau et prend la route des anciennes galeries avec Hrolf. Les archives des premières mines y sont enfouies, mais les Sauriens chassés de leurs grottes s’y sont réfugiés avec leurs œufs. Leur chamane, Ixa, refuse de laisser entrer d’autres Nains.',
            'Runar takes the seal stone and heads for the old tunnels with Hrolf. The archives of the first mines are buried there, but the Saurians driven from their caves have taken refuge there with their eggs. Their shaman, Ixa, refuses to let any more dwarves in.',
        ),
        pitch: L(
            'Retrouvez les archives des premières mines avant que les galeries s’effondrent.',
            'Find the archives of the first mines before the tunnels collapse.',
        ),
        reward: { pack: true },
        trophy: 'tr_hist_nains_4',
        title: L('Les archives enfouies', 'The Buried Archives'),
        foe: 'sa_ixa',
        before: [
            line(
                'sa_ixa',
                L(
                    'Vos galeries ont livré nos grottes au feu. Je ne vous laisserai pas nos derniers abris.',
                    'Your tunnels delivered our caves to the fire. I will not give you our last shelters.',
                ),
            ),
            line(
                D,
                L(
                    'Les archives disent peut-être comment arrêter ces flammes.',
                    'The archives may tell us how to stop these flames.',
                ),
            ),
            line('sa_ixa', L('Vos promesses n’ont pas protégé nos œufs.', 'Your promises did not protect our eggs.')),
            line(
                D,
                L(
                    'Ni nos enfants. Si nous échouons, le feu montera jusqu’au monde d’en haut.',
                    'Nor our children. If we fail, the fire will climb to the world above.',
                ),
            ),
            line(
                'sa_ixa',
                L(
                    'Alors montrez-moi que vous êtes capables de protéger quelqu’un.',
                    'Then show me you are able to protect someone.',
                ),
            ),
        ],
        win: line(
            'sa_ixa',
            L(
                'Je vous mène aux archives. Ensuite, vous écouterez ce que les miens ont perdu.',
                'I will take you to the archives. Then you will listen to what my people have lost.',
            ),
        ),
        lose: line(
            'sa_ixa',
            L(
                'Mes petits ne risqueront pas leur vie pour vos secrets.',
                'My little ones will not risk their lives for your secrets.',
            ),
        ),
        scene: narration(
            'hist_nains_scene4',
            L(
                'Les registres disent la vérité : le Haut-roi Durgan a fait briser le sceau des ancêtres pour atteindre un filon d’or et acheter du grain au clan. Devant Bardin, il avoue tout. Runar sait regraver le sceau, mais quelqu’un devra retenir la Chose pendant qu’il travaille.',
                'The records tell the truth: High King Durgan had the ancestors’ seal broken to reach a vein of gold and buy grain for the clan. Before Bardin, he confesses everything. Runar knows how to carve the seal again, but someone will have to hold the Thing back while he works.',
            ),
        ),
    },
    {
        id: 'hist_nains_5',
        tale: L(
            'Graveurs, guerriers et Sauriens descendent ensemble jusqu’à la brèche. Durgan marche parmi eux, en silence, la couronne sur la tête. Au fond, la roche s’ouvre sur un œil immense : Tharok, la Chose sous la montagne, qui remonte vers le monde.',
            'Carvers, warriors and Saurians go down to the breach together. Durgan walks among them in silence, his crown on his head. At the bottom, the rock opens onto an enormous eye: Tharok, the Thing Beneath the Mountain, rising toward the world.',
        ),
        pitch: L(
            'Descendez jusqu’au foyer des flammes et refermez la brèche.',
            'Go down to the heart of the flames and close the breach.',
        ),
        reward: { gems: 100, card: 'na_rempart_profondeurs', title: true },
        trophy: 'tr_hist_nains_5',
        title: L('Sous la montagne', 'Beneath the Mountain'),
        foe: 'de_tharok',
        heart: 15,
        mana: 2,
        before: [
            line(
                'de_tharok',
                L(
                    'La pierre s’est ouverte. Je monterai jusqu’à votre ciel.',
                    'The stone has opened. I will climb all the way to your sky.',
                ),
            ),
            line(
                'na_durgan',
                L(
                    'J’ai brisé le sceau pour nourrir mon peuple. Je ne laisserai pas ma faute dévorer le monde.',
                    'I broke the seal to feed my people. I will not let my mistake devour the world.',
                ),
            ),
            line(
                'de_tharok',
                L('Ta faim m’a réveillé. Maintenant, découvre la mienne.', 'Your hunger woke me. Now discover mine.'),
            ),
            line(
                D,
                L(
                    'Bardin, tiens la ligne. Ixa, protège les graveurs.',
                    'Bardin, hold the line. Ixa, protect the carvers.',
                ),
            ),
            line(
                'de_tharok',
                L(
                    'Gravez donc. Je brûlerai vos mains avant la dernière rune.',
                    'Carve away. I will burn your hands before the last rune.',
                ),
            ),
        ],
        win: line(
            'de_tharok',
            L(
                'La pierre se referme… Je me souviendrai de votre faim.',
                'The stone is closing… I will remember your hunger.',
            ),
        ),
        lose: line('de_tharok', L('La montagne sera mon premier repas.', 'The mountain will be my first meal.')),
    },
];
STORIES.nains = {
    id: 'nains',
    faction: 'nains',
    title: L('Les Profondeurs', 'The Deeps'),
    pitch: L(
        'Sauvez le clan et la montagne des flammes venues des profondeurs.',
        'Save the clan and the mountain from flames rising out of the deep.',
    ),
    card: 'na_rempart_profondeurs',
    titleReward: L('Cœur de la montagne', 'Heart of the Mountain'),
    chapters: dwarfChapters,
    intro: [
        narration(
            'hist_nains_intro1',
            L(
                'Les filons s’épuisent sous la montagne et les greniers du clan se vident. Les repas sont de plus en plus maigres, et même les forges commencent à se taire.',
                'The veins are running dry beneath the mountain and the clan’s granaries are emptying. Meals are getting thinner, and even the forges are starting to fall silent.',
            ),
        ),
        narration(
            'hist_nains_intro2',
            L(
                'Le Haut-roi Durgan ordonne de creuser plus profond que jamais. Les mineurs espèrent trouver de quoi acheter du grain avant l’hiver.',
                'High King Durgan orders his people to dig deeper than ever before. The miners hope to find enough to buy grain before winter.',
            ),
        ),
        narration(
            'hist_nains_intro3',
            L(
                'Mais au fond des nouvelles galeries, la roche s’ouvre et des démons en sortent. Les flammes chassent aussi les Sauriens de leurs grottes, et ils accusent les Nains. Runar, graveur de runes, descend avec le maître de forge Bardin pour sauver les mineurs.',
                'But at the bottom of the new tunnels, the rock splits open and demons pour out. The flames also drive the Saurians from their caves, and they blame the dwarves. Runar, a rune carver, goes down with the forge master Bardin to save the miners.',
            ),
        ),
    ],
    epilogue: [
        narration(
            'hist_nains_epilogue',
            L(
                'Durgan retient Tharok dans la brèche pendant que Runar regrave le sceau. Il reste de l’autre côté quand la pierre se referme : le roi donne sa vie pour réparer sa faute.',
                'Durgan holds Tharok in the breach while Runar carves the seal again. He stays on the other side when the stone closes: the king gives his life to make up for his mistake.',
            ),
        ),
        narration(
            'hist_nains_epilogue',
            L(
                'Bardin fait graver la vérité sur la porte de la cité. Les Nains aident les Sauriens à reprendre leurs grottes et partagent leurs maigres réserves : une dette, pas une amitié. Les deux peuples rouvrent les routes vers le monde d’en haut, chacun de son côté du tunnel.',
                'Bardin has the truth carved on the city gate. The dwarves help the Saurians reclaim their caves and share their meagre stores: a debt, not a friendship. The two peoples reopen the roads to the world above, each on their own side of the tunnel.',
            ),
        ),
        narration(
            'hist_nains_epilogue',
            L(
                'Au premier repas commun, Hrolf réclame une plus grosse portion. Ixa lui tend une petite cuillère : les réserves devront durer.',
                'At the first shared meal, Hrolf asks for a bigger helping. Ixa hands him a small spoon: their stores must last.',
            ),
        ),
    ],
};

STORIES.demons = EMPTY_THRONE;
STORIES.pirates = LEVIATHAN_TREASURE;
STORIES.fees = QUEEN_BENEATH;
STORIES.sauriens = WAKING_VOLCANO;
STORIES.dragons = LAST_EGG;

export const allStories = () => Object.values(STORIES);

/** Histoires d'un peuple, dans l'ordre où elles ont été ajoutées (la première porte le nom du peuple). */
export const storiesOf = (faction: Faction) => allStories().filter((story) => story.faction === faction);

/** Chapitres gagnés sur l'ensemble des histoires données, et leur nombre total. */
export function storiesProgress(stories: FactionStory[]): { won: number; total: number } {
    const chapters = stories.flatMap((story) => story.chapters);
    return { won: chapters.filter((chapter) => storyWon(chapter.id)).length, total: chapters.length };
}

// une illustration par page d'épilogue : hist_<id>_epilogue, puis _epilogue2, _epilogue3
for (const st of allStories())
    st.epilogue.forEach((l, i) => {
        if (i && l.img && !/\d$/.test(l.img)) l.img = `${l.img}${i + 1}`;
    });
export const storyForChapter = (id?: string) => allStories().find((s) => s.chapters.some((c) => c.id === id));
export const storyChapter = (id?: string) => storyForChapter(id)?.chapters.find((c) => c.id === id);

/** Un personnage affronté dans le récit reste un adversaire sous ses autres formes jouables. */
/** Héros jouables dans une histoire (par identifiant) quand le récit est écrit pour eux (dialogues à leur nom) ou qu'un héros du peuple
 *  y tient un autre rôle (Titania enlevée, Durgan roi des Nains) ; les autres histoires acceptent tout héros du peuple non adversaire. */
const STORY_HEROES: Record<string, string[]> = {
    humains: ['h_brandon'], // « Sire Brandon » est le messager de Hautemure
    orcs: ['o_grok'], // le Khan Grok mène la horde
    pirates: ['pi_barbe_grise', 'pi_malo'], // Barbe-Grise vole le Fend-Marée ; Malo (débloqué en fin d'histoire) l'accompagne
    fees: ['fe_morgane', 'fe_pic', 'fe_brume'], // Titania est la reine enlevée
    nains: ['na_brunhilde', 'na_helga', 'na_runa'], // Durgan est le roi, personnage du récit
};
export const storyHeroAllowed = (story: FactionStory, heroId: string) =>
    !STORY_HEROES[story.id] || STORY_HEROES[story.id].includes(heroId);

export function isStoryOpponent(story: FactionStory, heroId: string): boolean {
    const characterId = heroId === 'h_varn_repenti' ? 'h_varn' : heroId;
    return story.chapters.some((chapter) => chapter.foe === characterId);
}
/** Ce héros peut-il mener cette histoire ? (peuple de l'histoire, permis par le récit, pas l'un de ses adversaires) */
export const storyHeroFits = (story: FactionStory, hero: Hero) =>
    hero.faction === story.faction && storyHeroAllowed(story, hero.id) && !isStoryOpponent(story, hero.id);
const KEY = 'crepuscule.histoires';
function load(): Record<string, string> {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '{}') || {};
    } catch {
        return {};
    }
}
export const storyWon = (id: string) => !!load()[id];
export const storyOpen = (story: FactionStory, i: number) => storyOpenBy(story, i, storyWon);
/** Même règle, avec « déjà gagné ? » fourni par l'appelant (le serveur lit ses propres notes). */
export const storyOpenBy = (story: FactionStory, i: number, won: (id: string) => boolean) =>
    i === 0 || won(story.chapters[i - 1].id);
/** Récompense de la 1re victoire d'un chapitre (gemmes, pack du peuple, carte, titre), ou null si le chapitre n'existe pas.
 *  Partagée avec le serveur, qui la recalcule lui-même. */
export function chapterReward(
    id: string,
): { gems: number; pack: Faction | null; card: string | null; title: string | null } | null {
    const story = storyForChapter(id);
    const chapter = story?.chapters.find((c) => c.id === id);
    if (!story || !chapter) return null;
    const reward = chapter.reward;
    return {
        gems: reward.gems ?? 0,
        pack: reward.pack ? story.faction : null,
        card: reward.card ?? null,
        title: reward.title ? story.titleReward : null,
    };
}

/** Chapitre gagné : noté (et le titre posé) ; rend la récompense la première fois. Gemmes, pack et carte sont encaissés
 *  par l'écran de fin de partie (claimReward : en ligne, c'est le serveur qui les donne). */
export function winStory(id: string) {
    const story = storyForChapter(id);
    if (!story) return null;
    const i = story.chapters.findIndex((c) => c.id === id);
    if (i < 0 || !storyOpen(story, i) || storyWon(id)) return null;
    const p = load();
    p[id] = new Date().toISOString();
    try {
        localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
        /* ignoré */
    }
    scheduleSync();
    const reward = chapterReward(id)!;
    if (reward.card && reward.title) {
        try {
            if (!localStorage.getItem('crepuscule.titre')) localStorage.setItem('crepuscule.titre', id);
        } catch {
            /* ignoré */
        }
    }
    return reward;
}

/**
 * L'histoire qui débloque ce héros caché : celle qui le nomme dans `unlocks`, sinon la première histoire de son peuple.
 */
export function storyUnlocking(hero: Hero): FactionStory | undefined {
    return allStories().find((story) => story.unlocks?.includes(hero.id)) ?? STORIES[hero.faction];
}

/** Le dernier chapitre gagné suffit, y compris pour une progression synchronisée antérieure. */
export const heroUnlocked = (hero: Hero) => heroUnlockedBy(hero, storyWon);
/** Même règle, avec « chapitre gagné ? » fourni par l'appelant (le serveur lit ses propres notes). */
export function heroUnlockedBy(hero: Hero, won: (id: string) => boolean): boolean {
    if (!hero.hidden) {
        return true;
    }
    const last = storyUnlocking(hero)?.chapters.at(-1);

    return !!last && won(last.id);
}
