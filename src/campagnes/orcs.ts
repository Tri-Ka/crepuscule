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
        fr: 'Menez la horde contre l’Alliance et reprenez les sept Anneaux du Serment, fondus dans la Couronne d’Ourzak.',
        en: 'Lead the horde against the Alliance and take back the seven Oath Rings, melted from the Crown of Ourzak.',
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
                fr: 'Depuis, les anneaux rendent l’Alliance riche. Mais leur magie retient prisonniers les esprits des orcs. Sans leurs esprits, les chamanes n’ont plus de magie, et la steppe devient chaque année plus sèche.',
                en: 'Since then, the rings have made the Alliance rich. But their magic holds the orc spirits prisoner. Without their spirits, the shamans have no magic, and the steppe grows drier every year.',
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
                fr: 'La horde descend de la steppe et entre dans les terres de l’Alliance. La première cité sur sa route est riche et mal défendue : son baron croit que l’anneau qu’il porte suffit à la protéger. Grok l’attaque avec toute la horde.',
                en: 'The horde comes down from the steppe into the lands of the Alliance. The first city on its way is rich and poorly defended: its baron believes the ring he wears is enough to protect it. Grok attacks it with the whole horde.',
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
                        fr: 'La cité est pillée et le baron perd son anneau. Dès que Grok le met à son doigt, un des esprits prisonniers est libéré et repart vers la steppe. Il reste six anneaux à prendre. La horde acclame son Khan.',
                        en: 'The city is plundered and the baron loses his ring. As soon as Grok puts it on, one of the captive spirits is freed and returns to the steppe. Six rings are left to take. The horde cheers its Khan.',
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
                fr: 'Le deuxième anneau est caché au fond de la Forêt d’argent, dans un sanctuaire que les elfes protègent depuis mille ans. C’est grâce à lui que les arbres de cette forêt poussent. Les archers elfes attendent la horde dans les branches, et leur gardienne Sylwen l’attend sur le sentier.',
                en: 'The second ring is hidden deep in the Silver Forest, in a sanctuary the elves have protected for a thousand years. It is thanks to the ring that the trees of this forest grow. Elven archers wait for the horde in the branches, and their warden Sylwen waits on the path.',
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
                        fr: 'La Forêt d’argent brûle et son sanctuaire s’écroule. Des familles elfes meurent avec leurs soldats. Grok ramasse le deuxième anneau dans les cendres. La chamane sent un deuxième esprit se libérer. Elle remarque aussi que Grok ne regarde plus les morts.',
                        en: 'The Silver Forest burns and its sanctuary collapses. Elven families die along with their soldiers. Grok picks up the second ring from the ashes. The shaman feels a second spirit break free. She also notices that Grok no longer looks at the dead.',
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
                    fr: 'La forteresse tient toujours. Vos morts resteront dans le col.',
                    en: 'The fortress still stands. Your dead will stay in the pass.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Au troisième coup de bélier, la porte se brise. La horde entre dans la cour et tue les arbalétriers. Grok abat le seigneur d’un coup de hache et lui prend le troisième anneau. Puis les orcs pillent toute la forteresse.',
                        en: 'On the third blow of the ram, the gate breaks. The horde pours into the courtyard and kills the crossbowmen. Grok cuts down the lord with one blow of his axe and takes the third ring from him. Then the orcs plunder the whole fortress.',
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
                fr: 'Pour atteindre la capitale de l’Alliance, la horde doit traverser une vallée couverte d’une forêt très épaisse et très sombre. C’est là que la reine elfe Ilyra l’attend avec ses archers. Elle porte le quatrième anneau, et elle sait que ces anneaux rendent fous ceux qui les portent.',
                en: 'To reach the capital of the Alliance, the horde must cross a valley covered by a very thick, very dark forest. That is where the elf queen Ilyra waits with her archers. She wears the fourth ring, and she knows these rings drive their wearers mad.',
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
                    fr: 'Fais attention, Khan. Tu deviens comme les rois que tu combats.',
                    en: 'Be careful, Khan. You are becoming like the kings you fight.',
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
                        fr: 'Ilyra est vaincue et Grok prend le quatrième anneau. Dans les archives de la reine, la chamane lit l’histoire de rois devenus fous à cause de ces anneaux. Deux autres rois ont peur et donnent leurs anneaux sans combattre. Grok en a maintenant six. Il refuse de les enlever, même pour dormir.',
                        en: 'Ilyra is defeated and Grok takes the fourth ring. In the queen’s archives, the shaman reads about kings who went mad because of these rings. Two other kings are afraid and hand over their rings without a fight. Grok now has six. He refuses to take them off, even to sleep.',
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
                fr: 'Le dernier anneau est au doigt du Haut-Paladin Solmar, le champion de l’Alliance. Il défend la capitale avec ce qui reste des armées humaines. La horde encercle la ville, et Grok s’avance seul jusqu’au pied des murailles pour le défier.',
                en: 'The last ring is on the finger of High Paladin Solmar, champion of the Alliance. He defends the capital with what is left of the human armies. The horde surrounds the city, and Grok walks alone to the foot of the walls to challenge him.',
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
                    fr: 'L’anneau est à toi… Fais attention : il rend fou celui qui le porte.',
                    en: 'The ring is yours… Be careful: it drives its wearer mad.',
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
                fr: 'Solmar tombe, et Grok prend le septième anneau. Dans la capitale en flammes, les forgerons de la horde fondent les sept anneaux ensemble et refont la Couronne d’Ourzak. Tous les esprits des orcs sont libres.',
                en: 'Solmar falls, and Grok takes the seventh ring. In the burning capital, the horde’s smiths melt the seven rings together and remake the Crown of Ourzak. All the orc spirits are free.',
            },
            img: 'hist_orcs_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Les chamanes retrouvent leur magie, et l’herbe repousse dans la steppe. La horde règne maintenant sur les royaumes conquis, mais la guerre a tué beaucoup de monde dans les deux camps. La Chamane des cendres prévient Grok : cette couronne a déjà rendu des rois fous.',
                en: 'The shamans regain their magic, and grass grows back on the steppe. The horde now rules the conquered kingdoms, but the war has killed many on both sides. The Ash Shaman warns Grok: this crown has already driven kings mad.',
            },
            img: 'hist_orcs_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Grok promet de l’écouter. Mais assis sur son trône, il garde la Couronne sur la tête et ne l’enlève plus jamais.',
                en: 'Grok promises to listen. But seated on his throne, he keeps the Crown on his head and never takes it off again.',
            },
            img: 'hist_orcs_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
