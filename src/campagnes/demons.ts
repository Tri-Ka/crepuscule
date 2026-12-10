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
                fr: 'Soran n’est pas un prince. Plus ancien que les princes, il dévorait tout sur son passage ; ils l’ont donc enchaîné au fond de la fosse la plus profonde. Cette nuit, ses chaînes cèdent. Il a faim et connaît sa proie : Valdor, un riche royaume humain voué aux dieux.',
                en: 'Soran is no prince. Older than the princes, he devoured all in his path; so they chained him at the bottom of the deepest pit. Tonight, his chains give way. He is hungry and knows his prey: Valdor, a wealthy human kingdom devoted to the gods.',
            },
            img: 'hist_demons_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Une nuit de fête, la terre se déchire sous les vignes de Valdor. Une lueur rouge jaillit de la faille, portée par des cris inhumains. Des milliers de griffes raclent la roche. Dans quarante jours viendra l’éclipse.',
                en: 'On a festival night, the earth tears open beneath the vineyards of Valdor. A red glow rises from the rift, borne on inhuman screams. Thousands of claws scrape the rock. In forty days the eclipse will come.',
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
                fr: 'C’est la nuit des vendanges. Les villageois dansent autour des cuves lorsque la grand-place s’effondre. De la faille surgit la horde de Soran : bêtes aux mâchoires démesurées, créatures ailées, hurleurs aux yeux blancs. Les lanternes s’éteignent une à une. Seuls Sire Brandon et sa garde tiennent encore devant le gouffre.',
                en: 'It is harvest night. The villagers dance around the vats when the main square collapses. From the rift surges Soran’s horde: beasts with monstrous jaws, winged creatures, white-eyed howlers. The lanterns go out one by one. Only Sir Brandon and his guard still hold the ground before the chasm.',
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
                        fr: 'Nul ne sera épargné cette nuit. La moisson commence.',
                        en: 'No one will be spared tonight. The harvest begins.',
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
                        fr: 'La faim qui dormait sous vos vignes. Me voici.',
                        en: 'The hunger that slept beneath your vines. Here I am.',
                    },
                },
            ],
            win: {
                who: 'h_brandon',
                text: {
                    fr: 'Fuyez… Fuyez tous ! Détournez les yeux !',
                    en: 'Run… Everyone run! Turn your eyes away!',
                },
            },
            lose: {
                who: 'h_brandon',
                text: {
                    fr: 'Fermez la faille ! De nos corps, s’il le faut !',
                    en: 'Close the rift! With our bodies, if we must!',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'À l’aube, le village est désert. Les âmes crient dans les jarres de Soran. Dans la chapelle, le père Anselme tient son fils mourant. Une ombre se penche vers lui : la vie de l’enfant contre la clé de la cathédrale. Le prêtre pleure, puis livre la clé.',
                        en: 'At dawn, the village is deserted. Souls cry out in Soran’s jars. In the chapel, Father Anselme holds his dying son. A shadow leans close: the child’s life for the key to the cathedral. The priest weeps, then surrenders the key.',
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
                fr: 'La horde a grossi dans chaque village ravagé. Cette nuit, elle assiège la capitale. Les démons gravissent les murailles à coups de griffes ; des créatures ailées fondent sur les toits. Les cloches donnent l’alarme. Sur le rempart, Maître Flèche et le guet tirent sans relâche dans la masse hurlante.',
                en: 'The horde has grown in every village it ravaged. Tonight it besieges the capital. Demons claw their way up the walls; winged creatures swoop down on the roofs. Bells sound the alarm. On the rampart, Master Arrow and the watch fire without pause into the howling mass.',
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
                        fr: 'Tire encore, homme. Chaque carreau me livre un mort de plus.',
                        en: 'Shoot again, man. Every bolt delivers one more dead to me.',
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
                        fr: 'De vos propres morts. Regarde leurs visages, si tu l’oses.',
                        en: 'From your own dead. Look at their faces, if you dare.',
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
                        fr: 'Au matin, la capitale brûle. Les chaînes traînent dans les rues parmi les cris. Maître Flèche est conduit à la faille ; son âme est arrachée devant ses hommes. Une seule défense protège encore Valdor de la horde : la cathédrale. Et le père Anselme en détient la clé.',
                        en: 'By morning, the capital burns. Chains drag through the streets amid the screams. Master Arrow is taken to the rift; his soul is torn out before his men. Only one defense still shields Valdor from the horde: the cathedral. And Father Anselme holds its key.',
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
                fr: 'La cathédrale abrite le Cœur du soleil, relique gardienne des âmes du royaume. Tant qu’elle brille, nul démon ne peut les emporter hors de Valdor. À minuit, le père Anselme ouvre la petite porte, sans oser voir ce qui rampe derrière lui. Dans la nef, Dame Aube veille sur la relique.',
                en: 'The cathedral shelters the Heart of the Sun, the relic that guards the kingdom’s souls. While it shines, no demon can carry them out of Valdor. At midnight, Father Anselme opens the side door, not daring to see what crawls behind him. In the nave, Dame Aube watches over the relic.',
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
                    fr: 'La lumière meurt… Que le ciel nous pardonne…',
                    en: 'The light is dying… May heaven forgive us…',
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
                        fr: 'Soran referme la main sur le Cœur du soleil. La relique noircit, se fend et meurt. Les cloches se taisent soudain. Dans tout Valdor, les âmes se détachent des corps ; la horde se rue sur elles, et leurs cris emplissent le royaume.',
                        en: 'Soran closes his hand around the Heart of the Sun. The relic blackens, cracks and dies. The bells fall silent at once. Across Valdor, souls tear free of bodies; the horde rushes upon them, and their screams fill the kingdom.',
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
                fr: 'Un prince des Enfers veut saisir votre moisson. Dévorez-le.',
                en: 'A prince of the Hells seeks your harvest. Devour him.',
            },
            tale: {
                fr: 'La plus grande moisson des Enfers attise les convoitises. Le prince Azrak surgit à Valdor avec sa légion : il veut prendre les jarres de Soran et remettre la bête aux chaînes dans sa fosse. Les hordes se font face parmi les ruines fumantes, les âmes captives hurlant entre elles.',
                en: 'The greatest harvest in the Hells stirs fierce desire. Prince Azrak comes to Valdor with his legion: he means to seize Soran’s jars and chain the beast in its pit again. The hordes face each other among the smoking ruins, captive souls screaming between them.',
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
                        fr: 'Soran dévore l’âme d’Azrak et toutes celles que le prince avait volées. Aux Enfers, les autres princes entendent ses hurlements et reculent devant leurs trônes. Une seule âme manque encore à la moisson : la plus pure de Valdor.',
                        en: 'Soran devours Azrak’s soul and all those the prince had stolen. In the Hells, the other princes hear his screams and shrink back before their thrones. One soul is still missing from the harvest: the purest in Valdor.',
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
                fr: 'Le roi et les derniers survivants se sont retranchés dans la Citadelle du jour. Le maréchal Orren les défend : aucun démon n’a jamais pu corrompre cet homme intègre. Son âme vaut mille âmes ordinaires. La horde entière cerne les remparts. Au-dessus, la lune commence à dévorer le soleil.',
                en: 'The king and the last survivors have taken refuge in the Daylight Citadel. Marshal Orren defends them: no demon has ever corrupted this steadfast man. His soul is worth a thousand ordinary ones. The whole horde surrounds the walls. Above, the moon begins to devour the sun.',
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
                        fr: 'Lève les yeux. Ton soleil est en train de mourir.',
                        en: 'Look up. Your sun is dying.',
                    },
                },
            ],
            win: {
                who: 'h_marechal_cendre',
                text: {
                    fr: 'Le soleil… se meurt…',
                    en: 'The sun… is dying…',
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
                fr: 'À l’éclipse, Soran déverse sa moisson au pied du Trône vide : un torrent d’âmes hurlantes, la plus vaste offrande jamais faite. Les princes s’agenouillent et tremblent devant la bête qu’ils avaient enchaînée.',
                en: 'At the eclipse, Soran pours his harvest at the foot of the Empty Throne: a torrent of screaming souls, the greatest offering ever made. The princes kneel and tremble before the beast they had chained.',
            },
            img: 'hist_demons_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Valdor devient une province des Enfers. Ses vignes brûlent sans se consumer, ses cloches sonnent pour les morts et les survivants plient sous le fouet. Le père Anselme a retrouvé son fils vivant. Il porte des cornes, et ses yeux sont rouges.',
                en: 'Valdor becomes a province of the Hells. Its vineyards burn without being consumed, its bells toll for the dead and the survivors bend beneath the whip. Father Anselme has his son back alive. He bears horns, and his eyes are red.',
            },
            img: 'hist_demons_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Sur le trône, Soran contemple le monde des vivants à travers la faille. Valdor n’était que sa première moisson. Sa faim demeure.',
                en: 'On the throne, Soran surveys the world of the living through the rift. Valdor was only his first harvest. His hunger remains.',
            },
            img: 'hist_demons_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
