// Campagne « La Moisson des âmes » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'demons',
    version: 1,
    faction: 'demons',
    title: {
        fr: 'La Moisson des âmes',
        en: 'The Soul Harvest',
    },
    pitch: {
        fr: 'Ravagez un royaume humain, arrachez ses âmes et conquérez le trône des Enfers.',
        en: 'Ravage a human kingdom, tear away its souls and claim the throne of the Hells.',
    },
    map: 'carte_hist_demons',
    titleReward: {
        fr: 'Moissonneur d’âmes',
        en: 'Soul Reaper',
    },
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Le maître des Enfers a disparu. La loi infernale promet son trône à qui lui offrira le plus d’âmes avant la prochaine éclipse. Dans les fosses, les créatures enchaînées s’éveillent.',
                en: 'The master of the Hells has vanished. Infernal law promises his throne to whoever offers the most souls before the next eclipse. In the pits, chained creatures awaken.',
            },
            img: 'hist_demons_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Soran n’est pas un prince. Il est plus ancien qu’eux, et il dévorait tout sur son passage. Les princes l’ont donc enchaîné au fond de la fosse la plus profonde. Cette nuit, ses chaînes se brisent. Il veut des âmes, et il sait où les prendre : à Valdor, un riche royaume humain très croyant.',
                en: 'Soran is not a prince. He is older than them, and he devoured everything in his path. So the princes chained him at the bottom of the deepest pit. Tonight, his chains break. He wants souls, and he knows where to take them: in Valdor, a rich and devout human kingdom.',
            },
            img: 'hist_demons_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Une nuit de fête, la terre s’ouvre sous les vignes de Valdor. Une lumière rouge sort de la faille, avec des cris qui ne sont pas humains. Il reste quarante jours avant l’éclipse.',
                en: 'On a festival night, the ground opens up beneath the vineyards of Valdor. A red light rises from the rift, with screams that are not human. Forty days remain before the eclipse.',
            },
            img: 'hist_demons_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_demons_1',
            title: {
                fr: 'La Fête des vendanges',
                en: 'The Harvest Festival',
            },
            pitch: {
                fr: 'Ouvrez la faille sous la fête et livrez Valdor à la horde.',
                en: 'Open the rift beneath the festival and deliver Valdor to the horde.',
            },
            tale: {
                fr: 'C’est la nuit des vendanges. Les villageois dansent autour des cuves quand la grand-place s’effondre. La horde de Soran sort de la faille : des bêtes aux mâchoires énormes, des créatures ailées, des démons aux yeux blancs. Les lanternes s’éteignent une à une. Seuls Sire Brandon et sa garde tiennent encore devant le trou.',
                en: 'It is harvest night. The villagers are dancing around the vats when the main square collapses. Soran’s horde comes out of the rift: beasts with huge jaws, winged creatures, white-eyed demons. The lanterns go out one by one. Only Sir Brandon and his guard still hold before the pit.',
            },
            img: 'hist_demons_ch1',
            foe: 'h_brandon',
            before: [
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Tenez la ligne ! Mettez les enfants à l’abri !',
                        en: 'Hold the line! Get the children to safety!',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Personne ne sera épargné cette nuit.',
                        en: 'No one will be spared tonight.',
                    },
                },
                {
                    who: 'h_brandon',
                    text: {
                        fr: 'Quelle créature es-tu ?',
                        en: 'What are you?',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Je suis Soran. J’étais enchaîné sous vos vignes depuis mille ans. Je viens prendre vos âmes.',
                        en: 'I am Soran. I have been chained beneath your vineyards for a thousand years. I have come for your souls.',
                    },
                },
            ],
            win: {
                who: 'h_brandon',
                text: {
                    fr: 'Fuyez… Fuyez tous !',
                    en: 'Run… Everyone, run!',
                },
            },
            lose: {
                who: 'h_brandon',
                text: {
                    fr: 'Repoussez-les dans la faille !',
                    en: 'Drive them back into the rift!',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'À l’aube, le village est vide. Soran a enfermé les âmes des villageois dans des jarres. Dans la chapelle, le père Anselme tient son fils mourant dans ses bras. Un démon lui propose un marché : il sauve l’enfant si le prêtre lui donne la clé de la cathédrale. Le prêtre pleure, puis donne la clé.',
                        en: 'At dawn, the village is empty. Soran has locked the villagers’ souls in jars. In the chapel, Father Anselm holds his dying son in his arms. A demon offers him a bargain: he will save the child if the priest gives him the key to the cathedral. The priest weeps, then hands over the key.',
                    },
                    img: 'hist_demons_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_demons_1',
            pos: {
                x: 0.16,
                y: 0.71,
            },
        },
        {
            id: 'hist_demons_2',
            title: {
                fr: 'La Nuit des hurlements',
                en: 'The Night of Howls',
            },
            pitch: {
                fr: 'Prenez les murailles de la capitale avant le lever du jour.',
                en: 'Take the walls of the capital before the break of day.',
            },
            tale: {
                fr: 'À chaque village détruit, la horde est devenue plus grande. Cette nuit, elle attaque la capitale. Les démons escaladent les murailles avec leurs griffes, et des créatures ailées se posent sur les toits. Les cloches sonnent l’alarme. Sur le rempart, Maître Flèche et le guet tirent sans arrêt sur les démons.',
                en: 'With every village destroyed, the horde has grown bigger. Tonight, it attacks the capital. The demons climb the walls with their claws, and winged creatures land on the roofs. The bells ring the alarm. On the rampart, Master Arrow and the watch shoot at the demons without stopping.',
            },
            img: 'hist_demons_ch2',
            foe: 'h_fleche',
            before: [
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Tenez le mur ! Leur sang coule : ils peuvent mourir !',
                        en: 'Hold the wall! They bleed: they can be killed!',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Tire autant que tu veux. Chaque homme qui meurt me donne son âme.',
                        en: 'Shoot all you like. Every man who dies gives me his soul.',
                    },
                },
                {
                    who: 'h_fleche',
                    text: {
                        fr: 'Ils reviennent sans fin… D’où viennent-ils ?',
                        en: 'They keep coming… Where do they come from?',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Ce sont vos morts. Regarde leurs visages : tu les connais.',
                        en: 'They are your dead. Look at their faces: you know them.',
                    },
                },
            ],
            win: {
                who: 'h_fleche',
                text: {
                    fr: 'Le mur a cédé… Que les dieux nous gardent…',
                    en: 'The wall has fallen… Gods preserve us…',
                },
            },
            lose: {
                who: 'h_fleche',
                text: {
                    fr: 'Le jour vient. Retourne sous terre, démon.',
                    en: 'Day is coming. Go back beneath the earth, demon.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Au matin, la capitale brûle. Les démons enchaînent les survivants dans les rues. Maître Flèche est emmené à la faille, et Soran prend son âme devant ses hommes. Il ne reste qu’une protection à Valdor : la cathédrale. Et c’est le père Anselme qui en a la clé.',
                        en: 'By morning, the capital is burning. The demons chain up the survivors in the streets. Master Arrow is taken to the rift, and Soran takes his soul in front of his men. Valdor has only one protection left: the cathedral. And it is Father Anselm who holds its key.',
                    },
                    img: 'hist_demons_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_demons_2',
            pos: {
                x: 0.36,
                y: 0.37,
            },
        },
        {
            id: 'hist_demons_3',
            title: {
                fr: 'La Cathédrale',
                en: 'The Cathedral',
            },
            pitch: {
                fr: 'Brisez la cathédrale qui garde les âmes de Valdor.',
                en: 'Break the cathedral that guards the souls of Valdor.',
            },
            tale: {
                fr: 'La cathédrale garde le Cœur du soleil, une relique qui protège les âmes du royaume. Tant qu’elle brille, aucun démon ne peut emporter une âme hors de Valdor. À minuit, le père Anselme ouvre la petite porte, sans oser se retourner vers les démons qui le suivent. Dans la nef, Dame Aube garde la relique.',
                en: 'The cathedral holds the Heart of the Sun, a relic that protects the souls of the kingdom. As long as it shines, no demon can carry a soul out of Valdor. At midnight, Father Anselm opens the small door, not daring to turn toward the demons behind him. In the nave, Lady Dawn guards the relic.',
            },
            img: 'hist_demons_ch3',
            foe: 'h_aube',
            before: [
                {
                    who: 'h_aube',
                    text: {
                        fr: 'Recule, créature ! Ce lieu est consacré !',
                        en: 'Back, creature! This ground is holy!',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Ton prêtre m’a ouvert. Il voulait sauver son fils.',
                        en: 'Your priest let me in. He wanted to save his son.',
                    },
                },
                {
                    who: 'h_aube',
                    text: {
                        fr: 'Anselme… Que lui as-tu fait ?',
                        en: 'Anselme… What have you done to him?',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Rien encore. Il verra ce que son choix a coûté.',
                        en: 'Nothing yet. He will see what his choice has cost.',
                    },
                },
            ],
            win: {
                who: 'h_aube',
                text: {
                    fr: 'La relique s’éteint… Que le ciel nous pardonne…',
                    en: 'The relic is going out… May heaven forgive us…',
                },
            },
            lose: {
                who: 'h_aube',
                text: {
                    fr: 'Le Cœur du soleil brûle encore. Recule, démon.',
                    en: 'The Heart of the Sun still burns. Stand back, demon.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Soran prend le Cœur du soleil dans sa main. La relique noircit, se fend et s’éteint. Les cloches s’arrêtent. Dans tout Valdor, les âmes sortent des corps, et la horde se jette sur elles.',
                        en: 'Soran takes the Heart of the Sun in his hand. The relic blackens, cracks and goes out. The bells stop. All over Valdor, souls leave their bodies, and the horde throws itself upon them.',
                    },
                    img: 'hist_demons_scene3',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_demons_3',
            pos: {
                x: 0.5,
                y: 0.66,
            },
        },
        {
            id: 'hist_demons_4',
            title: {
                fr: 'Le Prince voleur',
                en: 'The Thieving Prince',
            },
            pitch: {
                fr: 'Un prince des Enfers veut voler vos âmes. Battez-le.',
                en: 'A prince of Hell wants to steal your souls. Beat him.',
            },
            tale: {
                fr: 'Les autres princes des Enfers sont jaloux de toutes ces âmes. Le prince Azrak arrive à Valdor avec sa légion : il veut prendre les jarres de Soran et le renchaîner dans sa fosse. Les deux armées de démons se font face dans les ruines.',
                en: 'The other princes of Hell are jealous of all these souls. Prince Azrak arrives in Valdor with his legion: he wants to take Soran’s jars and chain him back in his pit. The two demon armies face each other in the ruins.',
            },
            img: 'hist_demons_ch4',
            foe: 'de_azrak',
            before: [
                {
                    who: 'de_azrak',
                    text: {
                        fr: 'À ta fosse, créature. Ces âmes me reviennent.',
                        en: 'Back to your pit, creature. These souls are mine.',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Tu m’as tenu mille ans enchaîné, prince. J’en ai compté les jours.',
                        en: 'You held me chained a thousand years, prince. I counted every day.',
                    },
                },
                {
                    who: 'de_azrak',
                    text: {
                        fr: 'Je t’y tiendrai mille ans de plus !',
                        en: 'I will hold you there a thousand years more!',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Non. Cette fois, je dévorerai ton âme.',
                        en: 'No. This time, I will devour your soul.',
                    },
                },
            ],
            win: {
                who: 'de_azrak',
                text: {
                    fr: 'Non… Je suis prince des Enfers…',
                    en: 'No… I am a prince of the Hells…',
                },
            },
            lose: {
                who: 'de_azrak',
                text: {
                    fr: 'Les chaînes ! Avant qu’il ne se relève !',
                    en: 'The chains! Before it rises again!',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Soran dévore l’âme d’Azrak, puis toutes les âmes que le prince voulait voler. Aux Enfers, les autres princes ont peur. Il manque encore une âme à Soran : celle du maréchal Orren, l’homme le plus honnête de Valdor.',
                        en: 'Soran devours Azrak’s soul, then all the souls the prince wanted to steal. In Hell, the other princes are afraid. Soran still needs one more soul: that of Marshal Orren, the most honest man in Valdor.',
                    },
                    img: 'hist_demons_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_demons_4',
            pos: {
                x: 0.68,
                y: 0.35,
            },
        },
        {
            id: 'hist_demons_5',
            title: {
                fr: 'La Citadelle du jour',
                en: 'The Daylight Citadel',
            },
            pitch: {
                fr: 'Prenez l’âme du dernier champion de Valdor avant l’éclipse.',
                en: 'Claim the soul of Valdor’s last champion before the eclipse.',
            },
            tale: {
                fr: 'Le roi et les derniers survivants se sont enfermés dans la Citadelle du jour. Le maréchal Orren les défend. Aucun démon n’a jamais réussi à le corrompre, et son âme vaut mille âmes ordinaires. Toute la horde encercle les remparts. Dans le ciel, la lune commence à cacher le soleil : l’éclipse arrive.',
                en: 'The king and the last survivors have shut themselves in the Citadel of Day. Marshal Orren defends them. No demon has ever managed to corrupt him, and his soul is worth a thousand ordinary souls. The whole horde surrounds the walls. In the sky, the moon begins to cover the sun: the eclipse is coming.',
            },
            img: 'hist_demons_ch5',
            foe: 'h_marechal_cendre',
            heart: 17,
            mana: 1,
            before: [
                {
                    who: 'h_marechal_cendre',
                    text: {
                        fr: 'Tu ne prendras plus une âme, démon. Pas tant que je vivrai.',
                        en: 'You will take no more souls, demon. Not while I live.',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Je veux la tienne, maréchal. Les autres sont déjà miennes.',
                        en: 'I want yours, marshal. The others are already mine.',
                    },
                },
                {
                    who: 'h_marechal_cendre',
                    text: {
                        fr: 'Alors viens la prendre, si tu l’oses.',
                        en: 'Then come and take it, if you dare.',
                    },
                },
                {
                    who: 'de_sorya',
                    text: {
                        fr: 'Lève les yeux. L’éclipse a commencé.',
                        en: 'Look up. The eclipse has begun.',
                    },
                },
            ],
            win: {
                who: 'h_marechal_cendre',
                text: {
                    fr: 'L’éclipse… Il est trop tard…',
                    en: 'The eclipse… It is too late…',
                },
            },
            lose: {
                who: 'h_marechal_cendre',
                text: {
                    fr: 'Retourne sous terre. Valdor vivra encore.',
                    en: 'Go back underground. Valdor will live on.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'de_porte_couronne',
                title: true,
                heroes: ['de_sorya'],
            },
            trophy: 'tr_hist_demons_5',
            pos: {
                x: 0.84,
                y: 0.59,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Pendant l’éclipse, Soran apporte toutes ses âmes au pied du Trône vide. Jamais personne n’en avait apporté autant. Les princes qui l’avaient enchaîné s’agenouillent devant lui, terrifiés.',
                en: 'During the eclipse, Soran brings all his souls to the foot of the Empty Throne. No one has ever brought so many. The princes who had chained him kneel before him, terrified.',
            },
            img: 'hist_demons_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Valdor devient une province des Enfers. Ses vignes brûlent sans jamais s’éteindre, et les survivants travaillent sous le fouet des démons. Le père Anselme a retrouvé son fils vivant. Mais l’enfant a des cornes, et ses yeux sont rouges.',
                en: 'Valdor becomes a province of Hell. Its vineyards burn without ever going out, and the survivors work under the demons’ whips. Father Anselm has his son back alive. But the child has horns, and his eyes are red.',
            },
            img: 'hist_demons_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Sur son trône, Soran regarde le monde des vivants par la faille. Valdor n’était que le premier royaume. Il veut d’autres âmes.',
                en: 'On his throne, Soran looks at the world of the living through the rift. Valdor was only the first kingdom. He wants more souls.',
            },
            img: 'hist_demons_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
