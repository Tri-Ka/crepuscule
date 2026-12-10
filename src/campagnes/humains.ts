// Campagne « Le Siège de Hautemure » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'humains',
    version: 1,
    faction: 'humains',
    title: {
        fr: 'Le Siège de Hautemure',
        en: 'The Siege of Hautemure',
    },
    pitch: {
        fr: 'Brisez le siège et ralliez les elfes avant la chute de la dernière forteresse.',
        en: 'Break the siege and rally the elves before the last fortress falls.',
    },
    map: 'carte_hist_humains',
    titleReward: {
        fr: 'Sauveur de Hautemure',
        en: 'Savior of Hautemure',
    },
    heroes: ['h_brandon'],
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Hautemure, dernière forteresse du royaume, est assiégée depuis quarante jours : au nord par la horde orque de Grok, au sud par les morts d’une liche. Dix mille réfugiés s’entassent derrière ses murs.',
                en: 'Hautemure, the kingdom’s last fortress, has been under siege for forty days: from the north by Grok’s orc horde, from the south by a lich’s dead. Ten thousand refugees are crammed behind its walls.',
            },
            img: 'hist_humains_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Orcs et morts se sont entendus : aux uns le pillage, aux autres les corps. Le général Varn tient les remparts depuis le premier jour. Mais les vivres s’épuisent et les murs cèdent. Le seul secours possible : les elfes de la forêt voisine, qui n’ont aucune raison d’aimer Hautemure.',
                en: 'Orcs and dead have struck a deal: plunder for one, bodies for the other. General Varn has held the walls since the first day. But food is running out and the walls are crumbling. The only possible help: the elves of the nearby forest, who have no reason to love Hautemure.',
            },
            img: 'hist_humains_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Varn choisit lui-même le messager : le héros, un jeune capitaine de la garde. Il lui indique la porte nord, la moins surveillée selon lui. À minuit, des volontaires entrouvrent les battants, et le héros s’élance dans la nuit.',
                en: 'Varn picks the messenger himself: the hero, a young captain of the guard. He points him to the north gate, the least watched by his account. At midnight, volunteers ease the doors open, and the hero rides out into the night.',
            },
            img: 'hist_humains_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_humains_1',
            title: {
                fr: 'La sortie de nuit',
                en: 'The Night Sortie',
            },
            pitch: {
                fr: 'Sortez de Hautemure par la porte nord et percez les lignes orques.',
                en: 'Leave Hautemure by the north gate and break through the orc lines.',
            },
            tale: {
                fr: 'À minuit, la porte nord s’entrouvre juste assez pour laisser passer un cheval. Varn a juré qu’elle était la moins gardée. Pourtant, de l’autre côté du fossé, des dizaines de torches s’allument d’un coup : Grok et ses meilleurs guerriers attendaient là, comme s’ils savaient.',
                en: 'At midnight, the north gate opens just wide enough for a horse. Varn swore it was the least guarded. Yet beyond the moat, dozens of torches flare up at once: Grok and his best warriors were waiting there, as if they knew.',
            },
            img: 'hist_humains_ch1',
            foe: 'o_grok',
            before: [
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Un cavalier, seul, par la porte nord. Exactement comme on me l’avait dit.',
                        en: 'A lone rider, by the north gate. Exactly as I was told.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Qui t’a dit ça ?',
                        en: 'Who told you that?',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Les morts parlent beaucoup. Et pas seulement entre eux.',
                        en: 'The dead talk a lot. And not only to each other.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Alors je passerai en force. Que tes guerriers se préparent.',
                        en: 'Then I will force my way through. Let your warriors prepare.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Essaie, humain. Ma hache t’attend.',
                        en: 'Try it, human. My axe awaits you.',
                    },
                },
            ],
            win: {
                who: 'o_grok',
                text: {
                    fr: 'Passe, alors. Tu reviendras trouver une ville vide.',
                    en: 'Go on, then. You will come back to an empty city.',
                },
            },
            lose: {
                who: 'o_grok',
                text: {
                    fr: 'Personne ne sort de Hautemure. Personne n’y entre.',
                    en: 'Nobody leaves Hautemure. Nobody gets in.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les orcs se ruent vers la porte restée entrouverte. Les volontaires la referment à bras-le-corps et la calent avec des poutres. Tous ne rentrent pas. Le héros, lui, est dehors, et une question ne le quitte plus : qui a prévenu Grok ?',
                        en: 'The orcs rush at the half-open gate. The volunteers shove it closed by hand and wedge it with beams. Not all of them make it back inside. The hero is outside, and one question will not leave him: who warned Grok?',
                    },
                    img: 'hist_humains_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_humains_1',
            pos: {
                x: 0.22,
                y: 0.38,
            },
        },
        {
            id: 'hist_humains_2',
            title: {
                fr: 'Les terres mortes',
                en: 'The Dead Lands',
            },
            pitch: {
                fr: 'Traversez les champs où la liche relève les morts du siège.',
                en: 'Cross the fields where the lich raises the dead of the siege.',
            },
            tale: {
                fr: 'Au lever du jour, le héros traverse les champs où l’on s’est battu pendant quarante jours. Les morts s’y relèvent un à un, tirés de la boue par une magie violette. Sur la seule route qui mène à la forêt, Mortifer, le lieutenant de la liche, l’attend tranquillement.',
                en: 'At daybreak, the hero rides across the fields where the armies fought for forty days. The dead rise there one by one, pulled from the mud by violet magic. On the only road to the forest, Mortifer, the lich’s lieutenant, is calmly waiting for him.',
            },
            img: 'hist_humains_ch2',
            foe: 'sq_mortifer',
            before: [
                {
                    who: 'sq_mortifer',
                    text: {
                        fr: 'Le maître m’a dit de t’attendre ici. Il connaît ta route mieux que toi.',
                        en: 'The master told me to wait for you here. He knows your road better than you do.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Personne ne la connaissait. Personne, à part…',
                        en: 'Nobody knew it. Nobody except…',
                    },
                },
                {
                    who: 'sq_mortifer',
                    text: {
                        fr: 'À part qui ? Tu apprendras son nom bien assez tôt.',
                        en: 'Except whom? You will soon learn their name.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Ces morts étaient des soldats et des paysans. Laisse-les reposer.',
                        en: 'These dead were soldiers and farmers. Let them rest.',
                    },
                },
                {
                    who: 'sq_mortifer',
                    text: {
                        fr: 'Ils se reposeront quand Hautemure sera à nous. Bientôt.',
                        en: 'They will rest when Hautemure is ours. Soon.',
                    },
                },
            ],
            win: {
                who: 'sq_mortifer',
                text: {
                    fr: 'Cours chez les elfes. Quand tu reviendras, la porte sera déjà ouverte. De l’intérieur.',
                    en: 'Run to the elves. When you come back, the gate will already be open. From the inside.',
                },
            },
            lose: {
                who: 'sq_mortifer',
                text: {
                    fr: 'Un soldat de plus pour le siège. Tu serviras mon maître.',
                    en: 'One more soldier for the siege. You will serve my master.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les morts retombent dans la boue derrière lui. Le héros galope vers la forêt sans se retourner. Quelqu’un, à Hautemure, parle à la liche. Et cette personne savait par quelle porte il sortirait.',
                        en: 'The dead fall back into the mud behind him. The hero gallops toward the forest without looking back. Someone in Hautemure is talking to the lich. And that someone knew which gate he would take.',
                    },
                    img: 'hist_humains_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_humains_2',
            pos: {
                x: 0.51,
                y: 0.34,
            },
        },
        {
            id: 'hist_humains_3',
            title: {
                fr: 'La forêt fermée',
                en: 'The Closed Forest',
            },
            pitch: {
                fr: 'Convainquez les elfes de secourir une ville qu’ils ont toutes les raisons de haïr.',
                en: 'Convince the elves to rescue a city they have every reason to hate.',
            },
            tale: {
                fr: 'À l’orée de la forêt, cent arcs se tendent vers le héros. Il y a vingt ans, des soldats de Hautemure ont brûlé cette lisière sur ordre du roi. Celui qui les commandait s’appelait Varn. Le héros pose son arme à terre et demande à parler à quelqu’un qui voudra bien l’écouter.',
                en: 'At the forest’s edge, a hundred bows are drawn on the hero. Twenty years ago, soldiers from Hautemure burned this treeline on the king’s orders. The man who led them was named Varn. The hero lays down his weapon and asks to speak with someone who will hear him out.',
            },
            img: 'hist_humains_ch3',
            foe: 'el_sylwen',
            before: [
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Hautemure ? Le général qui a brûlé nos arbres s’appelle Varn. Qu’il brûle à son tour.',
                        en: 'Hautemure? The general who burned our trees is named Varn. Let him burn in turn.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Dix mille réfugiés vivent derrière ses murs. Eux n’ont rien brûlé.',
                        en: 'Ten thousand refugees live behind his walls. They burned nothing.',
                    },
                },
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Nos arbres non plus n’avaient rien fait.',
                        en: 'Neither had our trees.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Alors fais-le payer à moi. Un duel. Si je gagne, vous venez.',
                        en: 'Then make me pay for it. A duel. If I win, you come.',
                    },
                },
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Et si tu perds, tu rentres seul leur annoncer la nouvelle.',
                        en: 'And if you lose, you go back alone to tell them.',
                    },
                },
            ],
            win: {
                who: 'el_sylwen',
                text: {
                    fr: 'Tu te bats comme quelqu’un qui n’a plus rien à perdre. Nous viendrons. Pas pour Varn : pour les autres.',
                    en: 'You fight like someone with nothing left to lose. We will come. Not for Varn: for the others.',
                },
            },
            lose: {
                who: 'el_sylwen',
                text: {
                    fr: 'Rentre chez toi, humain. La forêt a assez donné à Hautemure.',
                    en: 'Go home, human. The forest has given Hautemure enough.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le Seigneur des cimes rassemble ses archers. L’armée elfe partira dans deux jours ; il lui faut ce temps pour traverser les marais. Le héros repart devant pour annoncer aux défenseurs que le secours arrive.',
                        en: 'The Lord of the Treetops gathers his archers. The elven army will leave in two days; it needs that long to cross the marshes. The hero rides ahead to tell the defenders that help is on its way.',
                    },
                    img: 'hist_humains_scene3',
                },
            ],
            reward: {
                gems: 100,
                card: 'h_passeuse_nuit',
            },
            trophy: 'tr_hist_humains_3',
            pos: {
                x: 0.82,
                y: 0.48,
            },
        },
        {
            id: 'hist_humains_4',
            title: {
                fr: 'Le chemin du retour',
                en: 'The Road Back',
            },
            pitch: {
                fr: 'Rentrez à Hautemure avant qu’elle tombe. Quelqu’un ne veut pas que vous arriviez.',
                en: 'Get back to Hautemure before it falls. Someone does not want you to arrive.',
            },
            tale: {
                fr: 'À une heure de Hautemure, un carreau d’arbalète se plante dans le chemin, juste devant le cheval. Maître Flèche, le plus vieil arbalétrier de la garde, sort des fourrés avec une patrouille. Il sert Varn depuis trente ans, et il a reçu un ordre.',
                en: 'An hour from Hautemure, a crossbow bolt thuds into the road just ahead of the horse. Master Arrow, the oldest crossbowman of the guard, steps out of the bushes with a patrol. He has served Varn for thirty years, and he has been given an order.',
            },
            img: 'hist_humains_ch4',
            foe: 'h_fleche',
            before: [
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Halte. Ordre du général : tu es arrêté. Tu as ouvert la porte nord aux orcs.',
                        en: 'Halt. General’s orders: you are under arrest. You opened the north gate to the orcs.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'J’ai failli mourir devant cette porte ! Qui a pu prévenir Grok, à ton avis ?',
                        en: 'I nearly died at that gate! Who do you think warned Grok?',
                    },
                },
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Le général dit que c’est toi. Et le général ne m’a jamais menti.',
                        en: 'The general says it was you. And the general has never lied to me.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Alors demande-toi pourquoi il a tant besoin que je ne rentre pas.',
                        en: 'Then ask yourself why he needs so badly for me not to come back.',
                    },
                },
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Pose ton arme, petit. Ne me force pas à te tuer ici.',
                        en: 'Put down your weapon, lad. Do not force me to kill you here.',
                    },
                },
            ],
            win: {
                who: 'h_fleche',
                text: {
                    fr: 'Assez. Tu ne te bats pas comme un traître… Viens. J’ai quelque chose à te montrer.',
                    en: 'Enough. You do not fight like a traitor… Come. I have something to show you.',
                },
            },
            lose: {
                who: 'h_fleche',
                text: {
                    fr: 'Désolé, petit. Le général jugera.',
                    en: 'Sorry, lad. The general will judge you.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Flèche sort de sa cape une cloche d’or trouvée dans la tente de Varn : un cadeau de la liche. Quand Varn la sonnerait, les morts sauraient que la grande porte était ouverte. Flèche l’a fêlée d’un coup de botte. Trop tard : derrière eux, Hautemure brûle déjà. Varn n’a pas attendu le signal.',
                        en: 'Arrow draws from his cloak a golden bell he found in Varn’s tent: a gift from the lich. When Varn rang it, the dead would know the great gate stood open. Arrow cracked it with his boot. Too late: behind them, Hautemure is already burning. Varn did not wait for the signal.',
                    },
                    img: 'hist_humains_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_humains_4',
            pos: {
                x: 0.53,
                y: 0.72,
            },
        },
        {
            id: 'hist_humains_5',
            title: {
                fr: 'Les remparts en feu',
                en: 'The Burning Ramparts',
            },
            pitch: {
                fr: 'Arrêtez Varn sur les remparts avant que la grande porte s’ouvre.',
                en: 'Stop Varn on the ramparts before the great gate opens.',
            },
            tale: {
                fr: 'Flèche connaît un escalier de service qui monte derrière la grande porte. La fumée descend entre les marches et leur pique les yeux. Ils débouchent sur le chemin de ronde au moment où Varn ordonne de lever la herse. En bas, les morts attendent en silence.',
                en: 'Arrow knows a service stairway that climbs behind the great gate. Smoke drifts down the steps and stings their eyes. They come out on the wall walk just as Varn orders the portcullis raised. Below, the dead wait in silence.',
            },
            img: 'hist_humains_ch5',
            foe: 'h_varn',
            heart: 17,
            mana: 1,
            before: [
                {
                    who: 'h_varn',
                    text: {
                        fr: 'Tu es revenu. Tu as toujours été têtu.',
                        en: 'You came back. You were always stubborn.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Tu ouvres la porte aux morts. Pourquoi ?',
                        en: 'You are opening the gate to the dead. Why?',
                    },
                },
                {
                    who: 'h_varn',
                    text: {
                        fr: 'Parce que la ville est perdue depuis des semaines. La liche épargnera mes soldats. Je sauve ceux que je peux.',
                        en: 'Because the city has been lost for weeks. The lich will spare my soldiers. I am saving the ones I can.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'En livrant dix mille réfugiés ? Écoute plutôt : les cors elfes. Ils arrivent.',
                        en: 'By handing over ten thousand refugees? Listen instead: elven horns. They are coming.',
                    },
                },
                {
                    who: 'h_varn',
                    text: {
                        fr: 'Ils ne viendront jamais pour moi. Et maintenant, il est trop tard pour reculer.',
                        en: 'They will never come for me. And now it is too late to turn back.',
                    },
                },
            ],
            win: {
                who: 'h_varn',
                text: {
                    fr: 'Les elfes… ils sont vraiment venus. Alors je me suis trompé sur tout.',
                    en: 'The elves… they really came. Then I was wrong about everything.',
                },
            },
            lose: {
                who: 'h_varn',
                text: {
                    fr: 'Tu vois ? Personne ne vient jamais. Levez la herse.',
                    en: 'You see? Nobody ever comes. Raise the portcullis.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'h_defenseur_hautemure',
                title: true,
                heroes: ['h_varn_repenti'],
            },
            trophy: 'tr_hist_humains_5',
            pos: {
                x: 0.21,
                y: 0.69,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'À l’aube, les cors elfes sonnent. Archers et défenseurs repoussent ensemble orcs et morts. La liche se retire dans la brume, et Grok rappelle sa horde.',
                en: 'At dawn, the elven horns sound. Archers and defenders drive back orcs and dead together. The lich withdraws into the mist, and Grok calls back his horde.',
            },
            img: 'hist_humains_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Varn n’a pas fui. Il est descendu se battre à la herse, aux côtés de ceux qu’il avait voulu livrer. Le conseil l’a condamné à l’exil plutôt qu’à la mort ; on dit qu’il cherche encore comment réparer ce qu’il a fait.',
                en: 'Varn did not flee. He went down to fight at the portcullis, beside the people he had meant to hand over. The council sentenced him to exile rather than death; they say he is still looking for a way to make amends.',
            },
            img: 'hist_humains_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Les elfes repartent dès le siège levé, sans un mot pour Varn. La dette de la lisière brûlée n’est pas effacée, seulement suspendue. La cloche fêlée de la liche pend au-dessus de la porte nord, en mémoire des morts.',
                en: 'The elves leave as soon as the siege is lifted, without a word to Varn. The debt for the burned forest edge is not erased, only deferred. The lich’s cracked bell hangs above the north gate, in memory of the dead.',
            },
            img: 'hist_humains_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
