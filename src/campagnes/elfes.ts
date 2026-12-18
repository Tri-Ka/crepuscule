// Campagne « La Prison de lune » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'elfes',
    version: 1,
    faction: 'elfes',
    title: {
        fr: 'La Prison de lune',
        en: 'The Moon Prison',
    },
    pitch: {
        fr: 'Reprenez les arcs anciens pour sauver la forêt sous une lune qui se fissure.',
        en: 'Reclaim the ancient bows to save the forest beneath a cracking moon.',
    },
    map: 'carte_hist_elfes',
    titleReward: {
        fr: 'Archer de la lune',
        en: 'Moon Archer',
    },
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Il y a mille ans, le dragon ancestral Zyrathiel a voulu brûler le monde. Les elfes l’ont enfermé dans la lune, au prix d’une guerre terrible.',
                en: 'A thousand years ago, the ancestral dragon Zyrathiel tried to burn the world. The elves locked him inside the moon, at the cost of a terrible war.',
            },
            img: 'hist_elfes_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Aujourd’hui, des fissures lumineuses apparaissent sur la lune et les nuits deviennent rouges. Les dragons se rassemblent, et les elfes ont peur.',
                en: 'Today, glowing cracks are appearing on the moon and the nights are turning red. The dragons are gathering, and the elves are afraid.',
            },
            img: 'hist_elfes_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Pour réparer la prison, il faut les Arcs de lune, cachés dans d’anciennes ruines elfes que les dragons occupent aujourd’hui. Aélune, une elfe qui a grandi parmi les dragons, connaît le chemin.',
                en: 'To repair the prison, the elves need the Moon Bows, hidden in old elven ruins that the dragons now occupy. Aélune, an elf who grew up among dragons, knows the way.',
            },
            img: 'hist_elfes_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_elfes_1',
            title: {
                fr: 'Les ruines sous les ailes',
                en: 'The Ruins Beneath the Wings',
            },
            pitch: {
                fr: 'Retrouvez les Arcs de lune dans les ruines occupées par les dragons.',
                en: 'Find the Moon Bows in the ruins the dragons have taken over.',
            },
            tale: {
                fr: 'Aélune guide les archers par un sentier de ronces jusqu’aux anciennes ruines elfes. Les dragons s’y sont installés depuis longtemps, et les kobolds qui les servent ont entassé leur trésor sous les arches. Gruk, leur roi, compte ses pièces assis sur un rocher. Les Arcs de lune sont quelque part sous son or.',
                en: 'Aélune leads the archers along a bramble path to the old elven ruins. Dragons settled there long ago, and the kobolds who serve them have piled up their treasure beneath the arches. Gruk, their king, sits on a rock counting his coins. The Moon Bows are somewhere under his gold.',
            },
            img: 'hist_elfes_ch1',
            foe: 'dr_gruk',
            before: [
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Ces ruines sont à moi. Je défendrai tout ce qu’elles abritent !',
                        en: 'These ruins are mine. I will defend all they shelter!',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Les Arcs de lune y sont cachés. Sans eux, notre forêt brûlera.',
                        en: 'The Moon Bows are hidden here. Without them, our forest will burn.',
                    },
                },
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Ces arcs sont aux dragons. Je les garde pour eux.',
                        en: 'Those bows are the dragons’. I guard them for them.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Nous prendrons les arcs. Ton trésor, tu peux le garder.',
                        en: 'We will take the bows. You can keep your treasure.',
                    },
                },
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Tes promesses ne sauveront pas les miens des dragons !',
                        en: 'Your promises will not save my people from the dragons!',
                    },
                },
            ],
            win: {
                who: 'dr_gruk',
                text: {
                    fr: 'Prenez vos arcs ! Les dragons me demanderont des comptes.',
                    en: 'Take your bows! The dragons will hold me to account for this.',
                },
            },
            lose: {
                who: 'dr_gruk',
                text: {
                    fr: 'Les dragons garderont leur trésor, et vous mourrez ici.',
                    en: 'The dragons will keep their treasure, and you will die here.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sous les arches, les elfes retrouvent les Arcs de lune, intacts. Aélune, qui a grandi parmi les dragons avant de revenir chez les elfes, reconnaît des nids abandonnés. Elle interdit de les brûler : les dragons ne sont pas partis sans raison.',
                        en: 'Beneath the arches, the elves find the Moon Bows, intact. Aélune, who grew up among dragons before returning to the elves, recognizes abandoned nests. She forbids anyone to burn them: the dragons did not leave without a reason.',
                    },
                    img: 'hist_elfes_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_elfes_1',
            pos: {
                x: 0.18,
                y: 0.66,
            },
        },
        {
            id: 'hist_elfes_2',
            title: {
                fr: 'Le passage des cendres',
                en: 'The Ash Pass',
            },
            pitch: {
                fr: 'Franchissez le défilé gardé par le grand dragon Vorlag.',
                en: 'Cross the pass guarded by the great dragon Vorlag.',
            },
            tale: {
                fr: 'Pour atteindre le sanctuaire lunaire, il faut passer par un défilé de cendres, au pied du volcan. Les elfes y montent les arcs enveloppés de toile sur le dos. Au sommet, Vorlag Cœur-de-braise garde le passage pour protéger les familles dragonnes réfugiées derrière lui.',
                en: 'To reach the moon sanctuary, they must go through an ash-choked pass at the foot of the volcano. The elves climb it with the bows wrapped in cloth on their backs. At the top, Vorlag Emberheart guards the pass to protect the dragon families sheltering behind him.',
            },
            img: 'hist_elfes_ch2',
            foe: 'dr_vorlag',
            before: [
                {
                    who: 'dr_vorlag',
                    text: {
                        fr: 'Je suis Vorlag Cœur-de-braise. Aucun elfe ne franchira mon sommet.',
                        en: 'I am Vorlag Emberheart. No elf will cross my summit.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'La lune se fissure. Si elle tombe, ton sommet brûlera avec notre forêt.',
                        en: 'The moon is cracking. If it falls, your summit will burn along with our forest.',
                    },
                },
                {
                    who: 'dr_vorlag',
                    text: {
                        fr: 'Les miens se cachent derrière moi. Je ne les abandonnerai pas.',
                        en: 'My people are hiding behind me. I will not abandon them.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Nous ne leur voulons aucun mal. Laisse-nous passer.',
                        en: 'We mean them no harm. Let us through.',
                    },
                },
                {
                    who: 'dr_vorlag',
                    text: {
                        fr: 'Les elfes disaient déjà ça il y a mille ans. Prouve-le contre mes flammes !',
                        en: 'Elves said that a thousand years ago too. Prove it against my flames!',
                    },
                },
            ],
            win: {
                who: 'dr_vorlag',
                text: {
                    fr: 'Passe. Mais si tu mens, je te retrouverai.',
                    en: 'Go. But if you are lying, I will find you.',
                },
            },
            lose: {
                who: 'dr_vorlag',
                text: {
                    fr: 'Ma montagne tient encore.',
                    en: 'My mountain still stands.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le passage est ouvert, mais pendant le combat, des braises ont atteint la forêt. Une partie des archers reste en arrière pour protéger les familles elfes. Aélune emmène les autres vers le sanctuaire.',
                        en: 'The pass is open, but during the fight, embers reached the forest. Some of the archers stay behind to protect the elven families. Aélune takes the rest toward the sanctuary.',
                    },
                    img: 'hist_elfes_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_elfes_2',
            pos: {
                x: 0.3,
                y: 0.36,
            },
        },
        {
            id: 'hist_elfes_3',
            title: {
                fr: 'Le nid dans la pierre',
                en: 'The Nest in the Stone',
            },
            pitch: {
                fr: 'Traversez le sanctuaire où Cendrine, une amie d’enfance, veille sur son œuf de dragon.',
                en: 'Cross the sanctuary where Cendrine, a childhood friend, guards her dragon egg.',
            },
            tale: {
                fr: 'Le sanctuaire lunaire est en ruines. Sur la mosaïque du sol, une griffe a lacéré le grand croissant de lune. Aélune y retrouve Cendrine, une amie d’enfance. Elle s’est installée là pour couver un œuf qui refuse d’éclore. Les anciens écrits du conseil elfe sont cachés derrière son nid.',
                en: 'The moon sanctuary lies in ruins. On the mosaic floor, a claw has slashed through the great crescent moon. Here Aélune finds Cendrine, a childhood friend. She has settled here to brood an egg that refuses to hatch. The elven council’s old writings are hidden behind her nest.',
            },
            img: 'hist_elfes_ch3',
            foe: 'dr_cendrine',
            before: [
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Reculez. Mon œuf n’éclot pas, et je ne le laisserai pas seul.',
                        en: 'Stay back. My egg will not hatch, and I will not leave it alone.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Cendrine, c’est moi. J’ai besoin des écrits qui sont derrière toi.',
                        en: 'Cendrine, it is me. I need the writings behind you.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Partout, les petits dragons meurent dans leur œuf. Personne ne sait pourquoi.',
                        en: 'Everywhere, baby dragons are dying in their eggs. No one knows why.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Alors laisse-moi lire. La réponse est peut-être dans ces écrits.',
                        en: 'Then let me read. The answer may be in those writings.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Je ne risquerai pas sa vie sur une promesse d’elfe !',
                        en: 'I will not risk its life on an elf’s promise!',
                    },
                },
            ],
            win: {
                who: 'dr_cendrine',
                text: {
                    fr: 'Les écrits sont derrière le nid. Ne touche pas à mon petit.',
                    en: 'The writings are behind the nest. Do not touch my little one.',
                },
            },
            lose: {
                who: 'dr_cendrine',
                text: {
                    fr: 'Personne n’approchera de mon œuf.',
                    en: 'No one will come near my egg.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Derrière le nid, Aélune trouve les registres scellés de l’ancien conseil. Une page a été arrachée, celle qui explique comment la prison fonctionne. Cendrine décide de suivre les elfes, son œuf serré contre elle.',
                        en: 'Behind the nest, Aélune finds the old council’s sealed records. A page has been torn out: the one that explains how the prison works. Cendrine decides to follow the elves, her egg held tight against her.',
                    },
                    img: 'hist_elfes_scene3',
                },
            ],
            reward: {
                gems: 100,
                card: 'el_arc_aurore',
            },
            trophy: 'tr_hist_elfes_3',
            pos: {
                x: 0.48,
                y: 0.66,
            },
        },
        {
            id: 'hist_elfes_4',
            title: {
                fr: 'La route argentée',
                en: 'The Silver Road',
            },
            pitch: {
                fr: 'Reprenez la page manquante avant que la lune ne se brise.',
                en: 'Get back the missing page before the moon breaks.',
            },
            tale: {
                fr: 'La route argentée monte vers la prison, sous une lune devenue rouge. À chaque secousse, des pierres tombent du ciel. Au milieu de la route, Gruk attend avec sa bande de kobolds. Il agite une vieille feuille de parchemin : la page arrachée. Les dragons l’ont payé pour la garder.',
                en: 'The silver road climbs toward the prison, beneath a moon turned red. With every tremor, stones fall from the sky. In the middle of the road, Gruk waits with his band of kobolds. He waves an old sheet of parchment: the torn-out page. The dragons paid him to keep it.',
            },
            img: 'hist_elfes_ch4',
            foe: 'dr_gruk',
            before: [
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Vous cherchez ça ? Ça vaut sûrement une fortune.',
                        en: 'Looking for this? It must be worth a fortune.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Cette page explique ce qui arrive aux œufs. Donne-la-nous.',
                        en: 'That page explains what is happening to the eggs. Give it to us.',
                    },
                },
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Les dragons m’ont payé pour la garder. Je prends mes contrats au sérieux.',
                        en: 'The dragons paid me to keep it. I take my contracts seriously.',
                    },
                },
                {
                    who: 'dr_cendrine',
                    text: {
                        fr: 'Gruk, mon petit est en train de mourir. Nous devons savoir.',
                        en: 'Gruk, my little one is dying. We have to know.',
                    },
                },
                {
                    who: 'dr_gruk',
                    text: {
                        fr: 'Alors venez la prendre. Je mourrai avant de la céder !',
                        en: 'Then come and take it. I will die before yielding it!',
                    },
                },
            ],
            win: {
                who: 'dr_gruk',
                text: {
                    fr: 'Tenez. Si les dragons me retrouvent, je paierai cet échec.',
                    en: 'Here. If the dragons find me, I will pay for this failure.',
                },
            },
            lose: {
                who: 'dr_gruk',
                text: {
                    fr: 'Un contrat est un contrat !',
                    en: 'A contract is a contract!',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La page révèle le crime du conseil elfe : depuis mille ans, la prison prend la vie des dragons avant leur naissance pour tenir Zyrathiel enfermé. Les Arcs de lune peuvent arrêter ça. Mais pendant ce temps, quelqu’un devra donner sa propre force pour retenir Zyrathiel. Aélune décide que ce sera elle.',
                        en: 'The page reveals the elven council’s crime: for a thousand years, the prison has taken the life of unborn dragons to keep Zyrathiel locked up. The Moon Bows can stop it. But meanwhile, someone will have to give their own strength to hold Zyrathiel back. Aélune decides it will be her.',
                    },
                    img: 'hist_elfes_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_elfes_4',
            pos: {
                x: 0.65,
                y: 0.39,
            },
        },
        {
            id: 'hist_elfes_5',
            title: {
                fr: 'Au bord de la lune',
                en: 'At the Edge of the Moon',
            },
            pitch: {
                fr: 'Affrontez le dragon ancestral au pied de la prison qui se brise.',
                en: 'Face the ancestral dragon at the foot of the breaking prison.',
            },
            tale: {
                fr: 'Au pied de la prison, la poussière de lune tourbillonne autour des archers. Aélune leur montre où se placer, chacun avec son arc. Puis la pierre éclate : Zyrathiel passe la tête par la fissure, plus grand qu’une montagne. Cendrine reste près d’Aélune, sans un mot.',
                en: 'At the foot of the prison, moon dust swirls around the archers. Aélune shows them where to stand, each with a bow. Then the stone bursts: Zyrathiel thrusts his head through the crack, bigger than a mountain. Cendrine stays close to Aélune, without a word.',
            },
            img: 'hist_elfes_ch5',
            foe: 'dr_zyrathiel',
            heart: 17,
            mana: 1,
            before: [
                {
                    who: 'dr_zyrathiel',
                    text: {
                        fr: 'Mille ans dans la pierre ! Je réduirai votre monde en cendres.',
                        en: 'A thousand years in stone! I will turn your world to ash.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Notre conseil a volé la vie des tiens. Nous allons rompre ce lien.',
                        en: 'Our council stole your people’s lives. We are going to break that link.',
                    },
                },
                {
                    who: 'dr_zyrathiel',
                    text: {
                        fr: 'Vos regrets ne rendront pas les morts. Je prendrai votre forêt.',
                        en: 'Your regrets will not bring back the dead. I will take your forest.',
                    },
                },
                {
                    who: 'el_aelune',
                    text: {
                        fr: 'Je retiendrai ton feu. Les arcs sauveront les deux peuples.',
                        en: 'I will hold back your fire. The bows will save both peoples.',
                    },
                },
                {
                    who: 'dr_zyrathiel',
                    text: {
                        fr: 'Alors brûle avec ton serment !',
                        en: 'Then burn with your oath!',
                    },
                },
            ],
            win: {
                who: 'dr_zyrathiel',
                text: {
                    fr: 'Ma prison ne prend plus la vie des miens… Je suis vaincu.',
                    en: 'My prison no longer takes the lives of my kin… I am beaten.',
                },
            },
            lose: {
                who: 'dr_zyrathiel',
                text: {
                    fr: 'Le monde brûlera sous ma lune.',
                    en: 'The world will burn beneath my moon.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'el_trait_astre',
                title: true,
                heroes: ['el_aelune'],
            },
            trophy: 'tr_hist_elfes_5',
            pos: {
                x: 0.83,
                y: 0.54,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Aélune donne sa force à la prison et retient Zyrathiel. Les archers tirent, et la prison cesse de prendre la vie des dragons à naître. Maintenant, c’est la force de Zyrathiel lui-même qui fait tenir sa prison.',
                en: 'Aélune gives her strength to the prison and holds Zyrathiel back. The archers shoot, and the prison stops taking the life of unborn dragons. Now it is Zyrathiel’s own strength that keeps his prison shut.',
            },
            img: 'hist_elfes_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Cendrine utilise la chaleur de son œuf pour ramener Aélune à la vie. Mais Aélune est devenue aveugle : elle ne verra plus jamais la lune. La forêt et les dragons sont sauvés, et les elfes racontent à tous le crime de leur conseil.',
                en: 'Cendrine uses the warmth of her egg to bring Aélune back to life. But Aélune has gone blind: she will never see the moon again. The forest and the dragons are saved, and the elves tell everyone about their council’s crime.',
            },
            img: 'hist_elfes_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'L’œuf n’a pas éclos, mais il est de nouveau chaud : le petit est vivant. Gruk réclame d’être payé pour avoir gardé la page ; personne ne lui répond. Dans les nids, Cendrine compte les œufs morts avant que la prison soit réparée.',
                en: 'The egg has not hatched, but it is warm again: the little one is alive. Gruk asks to be paid for keeping the page; no one answers him. In the nests, Cendrine counts the eggs that died before the prison was mended.',
            },
            img: 'hist_elfes_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
