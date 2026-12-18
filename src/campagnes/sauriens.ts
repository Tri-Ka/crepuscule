// Campagne « L’Éveil de Tzalok » : données, au même format que les campagnes créées dans l'espace admin (campaign-defs.ts).
// Modifiable ici (augmenter « version » : la version du code passe devant les retouches faites dans l'admin) ou dans l'admin.
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'sauriens',
    version: 1,
    faction: 'sauriens',
    title: {
        fr: 'L’Éveil de Tzalok',
        en: 'The Waking of Tzalok',
    },
    pitch: {
        fr: 'Les orcs creusent le volcan sacré pour prendre sa pierre de feu. Ixa veut les chasser, quitte à réveiller le dieu qui dort sous la montagne.',
        en: 'The orcs are digging into the sacred volcano to take its fire stone. Ixa wants to drive them out, even if it means waking the god sleeping under the mountain.',
    },
    map: 'carte_hist_sauriens',
    titleReward: {
        fr: 'Veilleur du volcan',
        en: 'Watcher of the Volcano',
    },
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Sous la jungle des Sauriens dort Tzalok, le dieu-volcan. Dans ses flancs, il y a une pierre noire, l’obsidienne, dont le feu ne s’éteint jamais. Les Sauriens n’y touchent pas : arracher cette pierre, ce serait blesser leur dieu.',
                en: 'Beneath the Saurian jungle sleeps Tzalok, the volcano god. In his slopes is a black stone, obsidian, whose fire never goes out. The Saurians never touch it: tearing out that stone would wound their god.',
            },
            img: 'hist_sauriens_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Zog le Bricoleur veut cette pierre pour ses machines de guerre : un seul éclat fait tourner une forge pendant un an. Pour armer sa horde, il a fait raser la moitié de la jungle en une saison. Dans ses galeries, des prisonniers sauriens travaillent enchaînés.',
                en: 'Zog the Tinkerer wants this stone for his war machines: a single shard runs a forge for a year. To arm his horde, he has had half the jungle cut down in one season. In his tunnels, Saurian prisoners work in chains.',
            },
            img: 'hist_sauriens_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Au conseil des anciens, Vieille Écaille demande encore d’attendre. Ixa, chamane de la mue, refuse de laisser mourir les siens. Elle veut réveiller Tzalok pour chasser les orcs. Vieille Écaille la prévient : le dieu pourrait tuer les Sauriens autant que leurs ennemis.',
                en: 'At the council of elders, Old Scale still asks them to wait. Ixa, shaman of the molt, refuses to let her people die. She wants to wake Tzalok to drive out the orcs. Old Scale warns her: the god could kill Saurians as well as their enemies.',
            },
            img: 'hist_sauriens_intro3',
        },
    ],
    chapters: [
        {
            id: 'hist_sauriens_1',
            title: {
                fr: 'Les Lames de Zog',
                en: 'Zog’s Blades',
            },
            pitch: {
                fr: 'Brisez les machines qui ravagent la jungle et délivrez les captifs.',
                en: 'Break the machines ravaging the jungle and free the captives.',
            },
            tale: {
                fr: 'À la lisière, les machines de Zog avancent sur leurs chenilles fumantes et abattent les arbres un par un. Derrière elles, il y a un camp de tentes et des chariots chargés d’obsidienne, tirés par des Sauriens enchaînés. Ixa et Sssak attaquent au coucher du soleil.',
                en: 'At the jungle’s edge, Zog’s machines roll forward on smoking tracks, felling the trees one by one. Behind them are a tent camp and wagons loaded with obsidian, pulled by chained Saurians. Ixa and Sssak attack at sunset.',
            },
            img: 'hist_sauriens_ch1',
            foe: 'o_zog',
            before: [
                {
                    who: 'o_zog',
                    text: {
                        fr: 'Des lézards ! Enchaînez-les. Il nous faut des bras pour les galeries.',
                        en: 'Lizards! Chain them. The tunnels need more hands.',
                    },
                },
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Ces arbres abritaient les miens avant ta naissance. Tu vas le payer.',
                        en: 'These trees sheltered my people before you were born. You will pay for this.',
                    },
                },
                {
                    who: 'o_zog',
                    text: {
                        fr: 'Mes scies les mettront à terre.',
                        en: 'My blades will fell them.',
                    },
                },
            ],
            win: {
                who: 'o_zog',
                text: {
                    fr: 'J’ai perdu ma scie, mais le chef en a commandé cinquante. Elles marcheront toutes avec la pierre de ta montagne.',
                    en: 'I’ve lost my saw, but the chief has ordered fifty. They’ll all run on the stone from your mountain.',
                },
            },
            lose: {
                who: 'o_zog',
                text: {
                    fr: 'Attelez-les aux chariots. Ils tireront jusqu’à leur mort.',
                    en: 'Hitch them to the carts. They will pull until they die.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sssak brise les chaînes des prisonniers. L’un d’eux montre la montagne : les orcs ont creusé jusqu’au cœur du volcan. Au fond, la roche brûle et bouge comme si elle respirait. Ixa y voit une chance. Vieille Écaille, un danger.',
                        en: 'Sssak breaks the prisoners’ chains. One of them points at the mountain: the orcs have dug all the way to the heart of the volcano. Down there, the rock burns and moves as if it were breathing. Ixa sees a chance. Old Scale sees a danger.',
                    },
                    img: 'hist_sauriens_scene1',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_sauriens_1',
            pos: {
                x: 0.16,
                y: 0.65,
            },
        },
        {
            id: 'hist_sauriens_2',
            title: {
                fr: 'Le Marché de la côte',
                en: 'The Bay Trade',
            },
            pitch: {
                fr: 'Coupez la route des marchands de poudre et de chaînes au service des orcs.',
                en: 'Cut off the traders who supply the orcs with powder and chains.',
            },
            tale: {
                fr: 'Dans une baie cachée, un navire pirate débarque de la poudre et des chaînes pour les orcs. En échange, le Borgne reçoit l’or des temples sauriens : les orcs ont fondu les statues des dieux en lingots. Le Borgne sait d’où vient cet or.',
                en: 'In a hidden bay, a pirate ship unloads powder and chains for the orcs. In exchange, One-Eye receives the gold of the Saurian temples: the orcs have melted the statues of the gods into ingots. One-Eye knows where this gold comes from.',
            },
            img: 'hist_sauriens_ch2',
            foe: 'pi_borgne',
            before: [
                {
                    who: 'pi_borgne',
                    text: {
                        fr: 'Je vends des chaînes aux orcs, et leur or paie mon équipage. Vos morts ne me rapportent rien.',
                        en: 'I sell chains to the orcs, and their gold pays my crew. Your dead earn me nothing.',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Il y a un mois, ces lingots étaient nos dieux.',
                        en: 'A month ago, those ingots were our gods.',
                    },
                },
                {
                    who: 'pi_borgne',
                    text: {
                        fr: 'Vos dieux ne vous ont pas sauvés. Cet or achètera de quoi garder mes hommes en vie.',
                        en: 'Your gods did not save you. This gold will keep my men alive.',
                    },
                },
            ],
            win: {
                who: 'pi_borgne',
                text: {
                    fr: 'Gardez la poudre. Je garde l’or ; mes hommes ont risqué leur vie pour ce voyage.',
                    en: 'Keep the powder. I keep the gold; my men risked their lives on this voyage.',
                },
            },
            lose: {
                who: 'pi_borgne',
                text: {
                    fr: 'Ajoutez-les à la cargaison. À Port-Franc, un saurien vivant vaut de l’or.',
                    en: 'Add them to the cargo. A live Saurian fetches gold in Freeport.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le navire repart avec l’or, mais la poudre reste sur la plage. Ixa en remplit des jarres pour faire sauter la roche jusqu’au dieu. Elle sait que l’explosion qui le réveillera peut aussi tuer les siens.',
                        en: 'The ship leaves with the gold, but the powder stays on the beach. Ixa fills jars with it to blast through the rock to the god. She knows the explosion that wakes him could also kill her people.',
                    },
                    img: 'hist_sauriens_scene2',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_sauriens_2',
            pos: {
                x: 0.34,
                y: 0.42,
            },
        },
        {
            id: 'hist_sauriens_3',
            title: {
                fr: 'Les Tunnels',
                en: 'The Mines',
            },
            pitch: {
                fr: 'Descendez les galeries des orcs jusqu’au cœur de la montagne.',
                en: 'Descend the orcs’ tunnels to the mountain’s heart.',
            },
            tale: {
                fr: 'Ixa descend les galeries des orcs vers le cœur du volcan, entre des murs brûlants. Au fond, Mère Vipère, la chamane de la horde, chante pour calmer les esprits du feu et protéger les mineurs. Elle sait ce qui dort sous la montagne, et elle veut ce pouvoir pour son peuple.',
                en: 'Ixa goes down the orc tunnels toward the heart of the volcano, between burning walls. At the bottom, Mother Viper, the horde’s shaman, sings to calm the fire spirits and protect the miners. She knows what sleeps under the mountain, and she wants that power for her people.',
            },
            img: 'hist_sauriens_ch3',
            foe: 'o_vipere',
            before: [
                {
                    who: 'o_vipere',
                    text: {
                        fr: 'Tu entends son cœur battre, toi aussi ? Ce dieu sera à moi, petite écaille. Ma horde a besoin de sa force.',
                        en: 'You hear his heart beating too? That god will be mine, little scale. My horde needs his strength.',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Vos pioches l’ont blessé. Je vais le réveiller.',
                        en: 'Your picks have wounded him. I’m going to wake him.',
                    },
                },
                {
                    who: 'sa_vieille_ecaille',
                    text: {
                        fr: 'Ixa, écoute-moi. S’il se réveille en colère, il nous tuera aussi.',
                        en: 'Ixa, listen to me. If he wakes up angry, he will kill us too.',
                    },
                },
            ],
            win: {
                who: 'o_vipere',
                text: {
                    fr: 'Réveille-le donc. Je serai là, et c’est moi qui lui dirai qui frapper.',
                    en: 'Wake him, then. I’ll be there, and I’ll be the one telling him whom to strike.',
                },
            },
            lose: {
                who: 'o_vipere',
                text: {
                    fr: 'Je ferai un tambour avec ta peau. Les esprits du feu aiment ce son-là.',
                    en: 'I’ll make a drum from your skin. The fire spirits love that sound.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Au bout de la galerie, Ixa pose ses jarres de poudre contre la paroi brûlante et commence le chant de la mue. La montagne tremble. Dans toute la jungle, les oiseaux s’envolent.',
                        en: 'At the end of the tunnel, Ixa sets her jars of powder against the burning wall and begins the song of the molt. The mountain shakes. All over the jungle, the birds take flight.',
                    },
                    img: 'hist_sauriens_scene3',
                },
            ],
            reward: {
                gems: 100,
            },
            trophy: 'tr_hist_sauriens_3',
            pos: {
                x: 0.5,
                y: 0.64,
            },
        },
        {
            id: 'hist_sauriens_4',
            title: {
                fr: 'La Horde sur les flancs',
                en: 'The Horde on the Heights',
            },
            pitch: {
                fr: 'Repoussez la horde de Grok qui vient prendre la montagne.',
                en: 'Drive back Grok’s horde, come to claim the mountain.',
            },
            tale: {
                fr: 'Grok le Furieux arrive avec sa horde pour prendre la montagne. Le sol tremble et de la fumée sort des galeries : les orcs croient que c’est un bon signe. Sur les pentes, au milieu des arbres brûlés, les Sauriens leur barrent la route.',
                en: 'Grok the Furious arrives with his horde to take the mountain. The ground shakes and smoke pours from the tunnels: the orcs think it is a good sign. On the slopes, among the burnt trees, the Saurians block their way.',
            },
            img: 'hist_sauriens_ch4',
            foe: 'o_grok',
            before: [
                {
                    who: 'o_grok',
                    text: {
                        fr: 'La montagne gronde pour moi ! Prenez la pierre et la jungle. Ne leur laissez rien !',
                        en: 'The mountain roars for me! Take the stone and the jungle. Leave them nothing!',
                    },
                },
                {
                    who: 'sa_sssak',
                    text: {
                        fr: 'Elle ne gronde pour personne. Repars avec ta horde, ou vous mourrez tous ici.',
                        en: 'It roars for no one. Leave with your horde, or you will all die here.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Ma horde vivra de ta jungle !',
                        en: 'My horde will live off your jungle!',
                    },
                },
            ],
            win: {
                who: 'o_grok',
                text: {
                    fr: 'Reculez tous ! La montagne brûle ; emportez ceux qui peuvent encore marcher.',
                    en: 'Fall back, all of you! The mountain burns; bring those who can still walk.',
                },
            },
            lose: {
                who: 'o_grok',
                text: {
                    fr: 'Enchaînez-les. Ils creuseront pour nous jusqu’à ce qu’il ne reste plus rien dans la montagne.',
                    en: 'Chain them up. They’ll dig for us until there’s nothing left in the mountain.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le sommet explose. La lave recouvre le camp des orcs, puis descend vers les villages sauriens. Rien ne peut l’arrêter : Tzalok s’est réveillé, et il frappe tout le monde. Vieille Écaille prend sa lance. Il faut sauver ceux que le feu n’a pas encore atteints.',
                        en: 'The summit explodes. The lava covers the orc camp, then flows down toward the Saurian villages. Nothing can stop it: Tzalok has woken, and he strikes everyone. Old Scale takes up her spear. They must save those the fire has not yet reached.',
                    },
                    img: 'hist_sauriens_scene4',
                },
            ],
            reward: {
                pack: true,
            },
            trophy: 'tr_hist_sauriens_4',
            pos: {
                x: 0.67,
                y: 0.34,
            },
        },
        {
            id: 'hist_sauriens_5',
            title: {
                fr: 'Le Cœur du volcan sacré',
                en: 'The Heart of the Volcano',
            },
            pitch: {
                fr: 'Tenez le bord du cratère pendant le chant qui doit rendormir le dieu.',
                en: 'Hold the crater’s edge through the song that must put the god to sleep again.',
            },
            tale: {
                fr: 'Les orcs s’enfuient vers la mer : la guerre est finie. Au bord du cratère restent Ixa, Sssak et Vieille Écaille, face à Tzalok, un dieu de pierre et de lave aussi haut que la montagne. Pour le rendormir, Ixa doit chanter le chant de la mue à l’envers, jusqu’au dernier mot.',
                en: 'The orcs flee toward the sea: the war is over. At the edge of the crater remain Ixa, Sssak and Old Scale, facing Tzalok, a god of stone and lava as tall as the mountain. To put him back to sleep, Ixa must sing the song of the molt backwards, to the very last word.',
            },
            img: 'hist_sauriens_ch5',
            foe: 'sa_tzalok',
            heart: 16,
            mana: 1,
            before: [
                {
                    who: 'sa_tzalok',
                    text: {
                        fr: 'QUI TROUBLE MON SOMMEIL ?',
                        en: 'WHO DISTURBS MY SLEEP?',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Moi. Je voulais chasser nos ennemis avec ta force. Ils sont partis. Rendors-toi, je t’en prie.',
                        en: 'Me. I wanted to drive out our enemies with your strength. They are gone. Go back to sleep, I beg you.',
                    },
                },
                {
                    who: 'sa_tzalok',
                    text: {
                        fr: 'TU M’AS RÉVEILLÉ POUR LA GUERRE. MON FEU BRÛLE TOUT LE MONDE.',
                        en: 'YOU WOKE ME FOR WAR. MY FIRE BURNS EVERYONE.',
                    },
                },
            ],
            win: {
                who: 'sa_tzalok',
                text: {
                    fr: '… TON CHANT M’ENDORT… JE DORMIRAI MILLE ANS… NE ME RÉVEILLE PLUS…',
                    en: '… YOUR SONG LULLS ME… I WILL SLEEP A THOUSAND YEARS… DO NOT WAKE ME AGAIN…',
                },
            },
            lose: {
                who: 'sa_tzalok',
                text: {
                    fr: 'TOUT BRÛLERA.',
                    en: 'EVERYTHING WILL BURN.',
                },
            },
            after: [],
            reward: {
                gems: 100,
                card: 'sa_coeur_tzalok',
                title: true,
                heroes: ['sa_tlaxi'],
            },
            trophy: 'tr_hist_sauriens_5',
            pos: {
                x: 0.85,
                y: 0.57,
            },
        },
    ],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Le chant se termine au lever du soleil. La lave refroidit et s’arrête juste avant les premiers villages. Tzalok dort de nouveau. Sur la côte, les derniers navires orcs disparaissent à l’horizon.',
                en: 'The song ends at sunrise. The lava cools and stops just before the first villages. Tzalok is asleep again. On the coast, the last orc ships vanish over the horizon.',
            },
            img: 'hist_sauriens_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'La moitié de la jungle a brûlé avec les machines des orcs. Devant le conseil, Ixa reconnaît son erreur : si c’était à refaire, elle chercherait une autre solution. Vieille Écaille lui donne une place parmi les anciens, pour qu’ils n’oublient jamais ce que ce choix a coûté.',
                en: 'Half the jungle burned along with the orc machines. Before the council, Ixa admits her mistake: if she had to do it again, she would look for another way. Old Scale gives her a seat among the elders, so they never forget what that choice cost.',
            },
            img: 'hist_sauriens_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Dans la lave refroidie, les Sauriens trouvent un œuf noir, encore chaud. Il s’ouvre, et un petit saurien tout rouge en sort : Tlaxi. Sssak s’occupe de lui au milieu des cendres.',
                en: 'In the cooled lava, the Saurians find a black egg, still warm. It cracks open, and a bright red little saurian comes out: Tlaxi. Sssak looks after him among the ashes.',
            },
            img: 'hist_sauriens_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
