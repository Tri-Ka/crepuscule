// Campagne « La Couronne brisée » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'orcs',
    version: 1,
    faction: 'orcs',
    title: {
        fr: 'La Couronne brisée',
        en: 'The Broken Crown',
    },
    pitch: {
        fr: 'Menez la horde contre l’Alliance pour reprendre les Anneaux du Serment et reconquérir l’héritage d’Ourzak.',
        en: 'Lead the horde against the Alliance to reclaim the Oath Rings and Ourzak’s inheritance.',
    },
    map: 'carte_hist_orcs',
    titleReward: {
        fr: 'Porteur de la Couronne',
        en: 'Crown Bearer',
    },
    heroes: ['o_grok'],
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Il y a mille ans, les rois humains et elfes ont volé la Couronne d’Ourzak, le dieu des orcs. Ils l’ont fondue en sept Anneaux du Serment, un pour chaque souverain de leur Alliance.',
                en: 'A thousand years ago, the human and elven kings stole the Crown of Ourzak, god of the orcs. They melted it down into seven Oath Rings, one for each ruler of their Alliance.',
            },
            img: 'hist_orcs_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Depuis, les anneaux rendent l’Alliance riche et prospère. Mais ils tiennent enchaînés les esprits des orcs. Sans eux, les chamanes n’ont plus de magie, et la steppe se meurt un peu plus chaque année.',
                en: 'Since then, the rings have made the Alliance rich and prosperous. But they keep the orc spirits in chains. Without the spirits, the shamans have no magic, and the steppe dies a little more each year.',
            },
            img: 'hist_orcs_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'La Chamane des cendres révèle aux clans la vérité sur ce vol. Le Khan Grok jure de reprendre les sept anneaux et de reforger la Couronne. Pour cela, la horde devra conquérir l’Alliance tout entière.',
                en: 'The Ash Shaman reveals the truth about the theft to the clans. Khan Grok swears to take back all seven rings and reforge the Crown. To do it, the horde will have to conquer the entire Alliance.',
            },
            img: 'hist_orcs_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_orcs_1',
            title: {
                fr: 'La cité du baron',
                en: 'The Baron’s City',
            },
            pitch: {
                fr: 'Marchez sur la première cité de l’Alliance et arrachez son anneau au baron.',
                en: 'March on the first city of the Alliance and tear the ring from its baron.',
            },
            tale: {
                fr: 'La horde descend de la steppe et entre dans les terres de l’Alliance. La première cité sur sa route est riche, bien nourrie et mal défendue : son baron compte depuis toujours sur l’anneau qu’il porte au doigt. Grok, lui, ne compte que sur ses haches.',
                en: 'The horde comes down from the steppe into the lands of the Alliance. The first city on its path is rich, well fed and poorly defended: its baron has always relied on the ring he wears. Grok relies only on his axes.',
            },
            img: 'hist_orcs_ch1',
            foe: 'h_brandon',
            before: [
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Je suis le baron de cette cité. Tes pillards ne passeront pas.',
                        en: 'I am the baron of this city. Your raiders will not pass.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Tu portes notre héritage au doigt. Viens me le rendre.',
                        en: 'You wear our inheritance on your finger. Come and give it back.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Cet anneau protège nos récoltes depuis des siècles.',
                        en: 'This ring has protected our harvests for centuries.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Avec la force volée à nos esprits. Je prends l’anneau, et tes greniers avec.',
                        en: 'With strength stolen from our spirits. I am taking the ring, and your granaries with it.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Il faudra d’abord passer sur mes soldats !',
                        en: 'You will have to get through my soldiers first!',
                    },
                },
            ],
            win: {
                who: 'h_brandon',
                text: {
                    fr: 'Je suis vaincu… Épargne au moins ceux qui fuient.',
                    en: 'I am beaten… At least spare those who flee.',
                },
            },
            lose: {
                who: 'h_brandon',
                text: {
                    fr: 'Rentre dans ta steppe. Cet anneau reste ici.',
                    en: 'Go back to your steppe. This ring stays here.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La cité est pillée et le baron, dépouillé de son anneau. Dès que Grok le passe à son doigt, l’un des esprits enchaînés brise sa chaîne et rentre en hurlant vers la steppe. Un anneau sur sept. La horde acclame son Khan.',
                        en: 'The city is plundered and the baron stripped of his ring. As soon as Grok slips it on, one of the chained spirits breaks free and flies home to the steppe with a howl. One ring out of seven. The horde cheers its Khan.',
                    },
                    img: 'hist_orcs_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_orcs_1',
            pos: {
                x: 0.19,
                y: 0.68,
            },
        },
        {
            id: 'hist_orcs_2',
            title: {
                fr: 'La Forêt d’argent',
                en: 'The Silver Forest',
            },
            pitch: {
                fr: 'Prenez le deuxième anneau, gardé au cœur d’une forêt sacrée des elfes.',
                en: 'Take the second ring, kept at the heart of a sacred elven forest.',
            },
            tale: {
                fr: 'Le deuxième anneau dort au fond de la Forêt d’argent, dans un sanctuaire que les elfes protègent depuis mille ans. Ses arbres pâles poussent grâce à lui. Les archers elfes guettent la horde depuis les branches, et leur gardienne Sylwen l’attend sur le sentier.',
                en: 'The second ring lies deep in the Silver Forest, in a sanctuary the elves have guarded for a thousand years. Its pale trees grow thanks to it. Elven archers watch the horde from the branches, and their guardian Sylwen waits for it on the trail.',
            },
            img: 'hist_orcs_ch2',
            foe: 'el_sylwen',
            before: [
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Je garde cette forêt. Vous n’irez pas plus loin.',
                        en: 'I guard this forest. You will go no farther.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Cet anneau est à mon peuple. Écarte tes archers.',
                        en: 'That ring belongs to my people. Withdraw your archers.',
                    },
                },
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Il garde nos racines en vie. Sans lui, la forêt mourra.',
                        en: 'It keeps our roots alive. Without it, the forest will die.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Notre steppe meurt depuis mille ans pendant que votre forêt pousse sur ce que vous nous avez volé.',
                        en: 'Our steppe has been dying for a thousand years while your forest grows on what you stole from us.',
                    },
                },
                {
                    who: 'el_sylwen',
                    text: {
                        fr: 'Alors la forêt entière se battra contre vous !',
                        en: 'Then the whole forest will fight you!',
                    },
                },
            ],
            win: {
                who: 'el_sylwen',
                text: {
                    fr: 'Prends l’anneau… mais tes flammes brûlent aussi des innocents.',
                    en: 'Take the ring… but your flames burn innocents too.',
                },
            },
            lose: {
                who: 'el_sylwen',
                text: {
                    fr: 'Les racines tiendront contre vos haches.',
                    en: 'The roots will hold against your axes.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La Forêt d’argent brûle et son sanctuaire s’écroule. Des familles elfes périssent avec leurs défenseurs. Grok ramasse le deuxième anneau dans les cendres ; la chamane voit une autre chaîne céder, et remarque que le Khan ne regarde plus les morts.',
                        en: 'The Silver Forest burns and its sanctuary collapses. Elven families die alongside their defenders. Grok picks the second ring out of the ashes; the shaman sees another chain give way, and notices the Khan no longer looks at the dead.',
                    },
                    img: 'hist_orcs_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_orcs_2',
            pos: {
                x: 0.3,
                y: 0.37,
            },
        },
        {
            id: 'hist_orcs_3',
            title: {
                fr: 'Les portes de pierre',
                en: 'The Stone Gates',
            },
            pitch: {
                fr: 'Enfoncez la forteresse qui barre la route de la horde.',
                en: 'Break the fortress that blocks the horde’s path.',
            },
            tale: {
                fr: 'Une forteresse humaine ferme le col qui mène au cœur de l’Alliance. Son seigneur porte le troisième anneau, et sa magie rend les murs presque indestructibles. La horde taille un bélier dans les troncs de la forêt brûlée. Sur le rempart, Maître Flèche et ses arbalétriers attendent.',
                en: 'A human fortress closes the pass into the heart of the Alliance. Its lord wears the third ring, and its magic makes the walls nearly unbreakable. The horde carves a ram from the trunks of the burned forest. On the rampart, Master Arrow and his crossbowmen are waiting.',
            },
            img: 'hist_orcs_ch3',
            foe: 'h_fleche',
            before: [
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Vos incendies ont tué des familles. Cette porte tiendra.',
                        en: 'Your fires killed families. This gate will hold.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Alors mes guerriers l’abattront. Ton seigneur porte un anneau qui m’appartient.',
                        en: 'Then my warriors will bring it down. Your lord wears a ring that belongs to me.',
                    },
                },
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Cet anneau tient nos murs debout. Nous savons ce qu’il a coûté.',
                        en: 'That ring keeps our walls standing. We know what it cost.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Non. C’est nous qui avons payé. Je prendrai ses murs, et son anneau.',
                        en: 'No. We are the ones who paid. I will take his walls, and his ring.',
                    },
                },
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Mes arbalètes défendront chaque pierre !',
                        en: 'My crossbows will defend every stone!',
                    },
                },
            ],
            win: {
                who: 'h_fleche',
                text: {
                    fr: 'La porte cède… Le seigneur vous attend dans la cour.',
                    en: 'The gate is giving way… The lord is waiting for you in the courtyard.',
                },
            },
            lose: {
                who: 'h_fleche',
                text: {
                    fr: 'La forteresse tient encore. Vos morts joncheront le col.',
                    en: 'The fortress still stands. Your dead will litter the pass.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Au troisième coup de bélier, la porte vole en éclats. La horde s’engouffre dans la cour en hurlant et balaie les arbalétriers. Grok abat le seigneur d’un coup de hache et lui arrache le troisième anneau. Les orcs pillent la forteresse jusqu’à la dernière pierre.',
                        en: 'On the third blow of the ram, the gate bursts apart. The horde pours into the courtyard, howling, and sweeps the crossbowmen aside. Grok cuts down the lord with one blow of his axe and tears the third ring from him. The orcs loot the fortress down to the last stone.',
                    },
                    img: 'hist_orcs_scene3',
                },
            ],
            reward: {
                gems: 100,
                card: 'o_gardienne_braises',
            },
            trophy: 'tr_hist_orcs_3',
            pos: {
                x: 0.5,
                y: 0.65,
            },
        },
        {
            id: 'hist_orcs_4',
            title: {
                fr: 'Le sentier des ombres',
                en: 'The Shadow Trail',
            },
            pitch: {
                fr: 'Traversez les terres elfes et prenez l’anneau de leur reine.',
                en: 'Cross the elven lands and take their queen’s ring.',
            },
            tale: {
                fr: 'Pour atteindre la capitale de l’Alliance, la horde doit traverser un vallon si boisé qu’il y fait nuit en plein jour. C’est là que la reine elfe Ilyra a tendu son embuscade. Elle porte le quatrième anneau, et elle sait mieux que personne ce qu’il fait à ceux qui le portent.',
                en: 'To reach the Alliance’s capital, the horde must cross a valley so thickly wooded that it is dark at midday. That is where the elven queen Ilyra has laid her ambush. She wears the fourth ring, and she knows better than anyone what it does to those who wear it.',
            },
            img: 'hist_orcs_ch4',
            foe: 'el_ilyra',
            before: [
                {
                    who: 'el_ilyra',
                    text: {
                        fr: 'Mes archers vous encerclent. Ta conquête s’arrête ici.',
                        en: 'My archers surround you. Your conquest ends here.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Une reine de plus, un anneau de plus. Je les reprendrai tous.',
                        en: 'Another queen, another ring. I reclaim them all.',
                    },
                },
                {
                    who: 'el_ilyra',
                    text: {
                        fr: 'Ces anneaux ont rendu fous tous ceux qui les ont portés. Renonce !',
                        en: 'These rings have driven mad everyone who wore them. Give them up!',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Tu dis ça pour garder le tien. Je prendrai ton anneau et ton trône.',
                        en: 'You say that to keep yours. I will take your ring and your throne.',
                    },
                },
                {
                    who: 'el_ilyra',
                    text: {
                        fr: 'Alors mes flèches t’arrêteront avant eux.',
                        en: 'Then my arrows will stop you before they do.',
                    },
                },
            ],
            win: {
                who: 'el_ilyra',
                text: {
                    fr: 'Regarde tes mains, Khan. Tu commences déjà à leur ressembler.',
                    en: 'Look at your hands, Khan. You are already starting to look like them.',
                },
            },
            lose: {
                who: 'el_ilyra',
                text: {
                    fr: 'Tes anneaux ne te sauveront pas.',
                    en: 'Your rings will not save you.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Ilyra est vaincue et le quatrième anneau change de main. Dans les archives de la reine, la chamane lit l’histoire de rois rendus fous par ces bijoux. Deux souverains terrifiés livrent leurs anneaux sans combattre : six chaînes sur sept sont brisées. Grok refuse de les retirer, même pour dormir.',
                        en: 'Ilyra is defeated and the fourth ring changes hands. In the queen’s archives, the shaman reads of kings driven mad by these jewels. Two terrified rulers hand over their rings without a fight: six chains out of seven are broken. Grok refuses to take them off, even to sleep.',
                    },
                    img: 'hist_orcs_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_orcs_4',
            pos: {
                x: 0.66,
                y: 0.38,
            },
        },
        {
            id: 'hist_orcs_5',
            title: {
                fr: 'Le dernier rempart',
                en: 'The Last Rampart',
            },
            pitch: {
                fr: 'Affrontez le champion de l’Alliance sous les murs de sa capitale.',
                en: 'Face the Alliance’s champion beneath the walls of its capital.',
            },
            tale: {
                fr: 'Le dernier anneau est au doigt du Haut-Paladin Solmar, champion de l’Alliance, qui défend la capitale avec ce qui reste des armées humaines. Les tambours de la horde résonnent d’une colline à l’autre. Grok s’avance seul jusqu’au pied des murailles. Ses six anneaux sont glacés.',
                en: 'The last ring is on the finger of High Paladin Solmar, champion of the Alliance, who defends the capital with what remains of the human armies. The horde’s drums echo from hill to hill. Grok walks alone to the foot of the walls. His six rings are ice cold.',
            },
            img: 'hist_orcs_ch5',
            foe: 'h_paladin',
            heart: 20,
            mana: 2,
            before: [
                {
                    who: 'h_paladin',
                    text: {
                        fr: 'Je porte le dernier anneau au nom de toute l’Alliance. Tu ne prendras pas cette ville.',
                        en: 'I bear the last ring in the name of the whole Alliance. You will not take this city.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Vos rois ont volé la Couronne d’Ourzak. Je reprends chaque morceau, puis vos royaumes.',
                        en: 'Your kings stole Ourzak’s Crown. I am taking back every piece, then your kingdoms.',
                    },
                },
                {
                    who: 'h_paladin',
                    text: {
                        fr: 'Notre richesse a coûté cher à ton peuple, je le sais. Mais tes armées massacrent le mien.',
                        en: 'Our wealth cost your people dearly, I know. But your armies are slaughtering mine.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Qu’ils se mettent à genoux et ils vivront. Tout ce qui brille sera à moi.',
                        en: 'Let them kneel and they will live. Everything that shines will be mine.',
                    },
                },
                {
                    who: 'h_paladin',
                    text: {
                        fr: 'Je tiendrai jusqu’à mon dernier souffle !',
                        en: 'I will hold until my last breath!',
                    },
                },
            ],
            win: {
                who: 'h_paladin',
                text: {
                    fr: 'L’anneau est à toi… Puisses-tu résister à sa faim.',
                    en: 'The ring is yours… May you resist its hunger.',
                },
            },
            lose: {
                who: 'h_paladin',
                text: {
                    fr: 'L’Alliance ne pliera pas devant toi.',
                    en: 'The Alliance will not bow to you.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'o_etendard_cendres',
                title: true,
                heroes: ['o_chamane_cendres'],
            },
            trophy: 'tr_hist_orcs_5',
            pos: {
                x: 0.86,
                y: 0.44,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Solmar tombe et le septième anneau rejoint les six autres. Dans la capitale en flammes, les forgerons de la horde les fondent ensemble : la Couronne d’Ourzak renaît, et les dernières chaînes des esprits se brisent.',
                en: 'Solmar falls and the seventh ring joins the other six. In the burning capital, the horde’s smiths melt them down together: the Crown of Ourzak is reborn, and the spirits’ last chains shatter.',
            },
            img: 'hist_orcs_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'La magie revient aux chamanes et la steppe reverdit. La horde règne désormais sur les royaumes conquis, mais les morts des deux camps jonchent sa route. La Chamane des cendres met Grok en garde : cette couronne a déjà rendu des rois fous.',
                en: 'Magic returns to the shamans and the steppe turns green again. The horde now rules the conquered kingdoms, but the dead of both sides litter its path. The Ash Shaman warns Grok: this crown has driven kings mad before.',
            },
            img: 'hist_orcs_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Grok promet de l’écouter. Mais sur son trône, il serre la Couronne et contemple les royaumes qu’il a dévastés.',
                en: 'Grok promises to listen. But on his throne, he grips the Crown and surveys the kingdoms he has laid waste.',
            },
            img: 'hist_orcs_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
