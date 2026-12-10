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
        fr: 'Les orcs éventrent le volcan sacré pour sa pierre de feu. Ixa veut les chasser, au risque de réveiller le dieu enfoui sous la montagne.',
        en: 'The orcs tear open the sacred volcano for its fire stone. Ixa will drive them out, even at the risk of waking the god buried beneath the mountain.',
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
                fr: 'Sous la jungle des Sauriens dort Tzalok, le dieu-volcan. Ses flancs recèlent une obsidienne noire dont le feu ne meurt jamais. Les Sauriens la laissent dans la roche : arracher cette pierre, ce serait blesser leur dieu endormi.',
                en: 'Beneath the Saurians’ jungle sleeps Tzalok, the volcano god. His flanks hold black obsidian whose fire never dies. The Saurians leave it in the rock: to tear out the stone would be to wound their sleeping god.',
            },
            img: 'hist_sauriens_intro1',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Zog le Bricoleur convoite la pierre pour ses machines de guerre : un seul éclat nourrit une forge pendant un an. Pour armer sa horde, il a fait raser la moitié de la jungle en une saison ; dans ses galeries, des prisonniers sauriens peinent sous les chaînes.',
                en: 'Zog the Tinkerer covets the stone for his war machines: a single shard feeds a forge for a year. To arm his horde, he has razed half the jungle in one season; Saurian captives toil in chains beneath the mountain.',
            },
            img: 'hist_sauriens_intro2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Au conseil des anciens, Vieille Écaille demande encore de la patience. Ixa, chamane de la mue, ne peut plus laisser mourir les siens. Elle veut réveiller Tzalok pour chasser les orcs. Vieille Écaille la met en garde : le dieu pourrait frapper son peuple comme ses ennemis.',
                en: 'At the council of elders, Old Scale asks for patience still. Ixa, the molting shaman, can no longer let her people die. She will wake Tzalok to drive out the orcs. Old Scale warns her: the god may strike her people as well as their enemies.',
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
                fr: 'À la lisière, les machines de Zog avancent sur leurs chenilles fumantes, abattant les arbres les uns après les autres. Derrière elles s’étendent un camp de toile et des chariots chargés d’obsidienne, tirés par des Sauriens enchaînés. Ixa et Sssak frappent au crépuscule.',
                en: 'At the jungle’s edge, Zog’s machines advance on smoking treads, felling tree after tree. Behind them lie a tent camp and carts of obsidian hauled by chained Saurians. Ixa and Sssak strike at dusk.',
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
                        fr: 'Ces arbres ont abrité les miens avant ta naissance. Tu les paieras.',
                        en: 'These trees sheltered my people before you were born. You will pay for them.',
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
                    fr: 'Ma scie est perdue, mais le chef en a commandé cinquante. Toutes marcheront à l’obsidienne de cette montagne.',
                    en: 'My saw is lost, but the chief ordered fifty. All will run on this mountain’s obsidian.',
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
                        fr: 'Sssak brise les chaînes des captifs. L’un d’eux montre la montagne : les orcs ont atteint le cœur du volcan. Là-dessous, la roche brûle et palpite comme une bête. Ixa y voit une chance ; Vieille Écaille, une menace.',
                        en: 'Sssak breaks the captives’ chains. One points to the mountain: the orcs have reached the volcano’s heart. Below, the rock burns and pulses like a beast. Ixa sees a chance; Old Scale sees a threat.',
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
                fr: 'Dans une baie cachée, un navire pirate décharge poudre et chaînes pour les orcs. Le Borgne reçoit en échange l’or des temples sauriens, dont les statues ont été fondues en lingots. Il connaît le prix du sang versé pour ce butin.',
                en: 'In a hidden bay, a pirate ship unloads powder and chains for the orcs. In return, One-Eye takes gold from the Saurian temples, their statues melted into ingots. He knows the price in blood paid for that plunder.',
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
                        fr: 'Le navire gagne le large avec l’or, mais la poudre reste sur la plage. Ixa en remplit des jarres pour atteindre le dieu sous la montagne. Elle sait que le fracas nécessaire à son réveil peut condamner les siens.',
                        en: 'The ship reaches open water with the gold, but the powder remains on the beach. Ixa fills jars to reach the god beneath the mountain. She knows the blast needed to wake him may doom her people.',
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
                fr: 'Ixa descend les galeries orques vers le cœur du volcan, entre des parois brûlantes. Au fond, Mère Vipère, chamane de la horde, chante aux esprits du feu pour qu’ils tolèrent les mineurs. Elle sait ce qui dort sous la montagne et veut donner ce pouvoir à son peuple.',
                en: 'Ixa descends the orc tunnels toward the volcano’s heart, between scorching walls. Deep below, Mother Viper, shaman of the horde, sings to the fire spirits so they will suffer the miners. She knows what sleeps beneath the mountain and wants that power for her people.',
            },
            img: 'hist_sauriens_ch3',
            foe: 'o_vipere',
            before: [
                {
                    who: 'o_vipere',
                    text: {
                        fr: 'Tu entends son cœur, toi aussi ? Il sera mien, petite écaille. Ma horde a besoin de la force de ce dieu.',
                        en: 'You hear his heart too? He will be mine, little scale. My horde needs this god’s strength.',
                    },
                },
                {
                    who: 'sa_ixa',
                    text: {
                        fr: 'Vos pioches l’ont blessé. Je vais lui donner une voix.',
                        en: 'Your picks wounded him. I will give him a voice.',
                    },
                },
                {
                    who: 'sa_vieille_ecaille',
                    text: {
                        fr: 'Ixa, écoute-moi. Sa colère ne nous épargnera pas.',
                        en: 'Ixa, listen to me. His wrath will not spare us.',
                    },
                },
            ],
            win: {
                who: 'o_vipere',
                text: {
                    fr: 'Réveille-le donc. Je me tiendrai sur son chemin, et je conduirai sa fureur.',
                    en: 'Wake him, then. I will stand in his path when he rises and command his fury.',
                },
            },
            lose: {
                who: 'o_vipere',
                text: {
                    fr: 'Ta peau tendra mon tambour. Les esprits du feu aiment ce son-là.',
                    en: 'Your skin will stretch across my drum. The fire spirits love that sound.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Au bout de la galerie, Ixa appuie ses jarres de poudre contre la paroi brûlante et entonne le chant de la mue. La montagne frémit. Dans toute la jungle, les oiseaux prennent leur envol.',
                        en: 'At the end of the tunnel, Ixa sets her powder jars against the burning wall and begins the molting song. The mountain shudders. Across the jungle, the birds take flight.',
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
                fr: 'Grok le Furieux marche avec sa horde pour s’emparer de la montagne. Le sol tremble, la fumée jaillit des galeries ; les orcs y lisent la promesse de la victoire. Sur les pentes, parmi les arbres brûlés, les Sauriens leur barrent la route.',
                en: 'Grok the Furious marches with his horde to seize the mountain. The ground shakes and smoke pours from the tunnels; the orcs see a promise of victory. On the slopes, among burnt trees, the Saurians bar their way.',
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
                        fr: 'Elle ne gronde pour personne. Retire ta horde avant de périr sur ces pentes.',
                        en: 'It roars for no one. Withdraw before these slopes kill you.',
                    },
                },
                {
                    who: 'o_grok',
                    text: {
                        fr: 'Ma horde vivra de ta jungle !',
                        en: 'My horde will eat your jungle!',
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
                    fr: 'Enchaînez-les. Ils creuseront pour nous jusqu’à épuiser la montagne.',
                    en: 'Chain them. They will dig for us until the mountain is spent.',
                },
            },
            after: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le sommet éclate. La lave submerge le camp des orcs, puis dévale vers les villages sauriens. Rien ne détourne sa course : Tzalok s’est éveillé, et sa colère frappe sans distinction. Vieille Écaille saisit sa lance. Il reste à sauver ceux que le feu n’a pas encore atteints.',
                        en: 'The summit bursts. Lava engulfs the orc camp, then pours toward the Saurian villages. Nothing turns its course: Tzalok has awakened, and his wrath strikes without distinction. Old Scale takes up her spear. Those beyond the fire can still be saved.',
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
                fr: 'Les orcs fuient vers la mer ; il n’y a plus de guerre à leur livrer. Au cratère demeurent Ixa, Sssak et Vieille Écaille, face à Tzalok, dieu de pierre et de lave haut comme la montagne. Pour le rendormir, Ixa doit chanter la mue à rebours jusqu’au dernier mot, au bord du gouffre.',
                en: 'The orcs flee toward the sea; there is no war left to fight against them. At the crater Ixa, Sssak and Old Scale face Tzalok, a god of stone and lava as tall as the mountain. To put him to sleep, Ixa must sing the molting song backward to its last word, at the edge of the abyss.',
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
                        fr: 'Moi. Je voulais chasser nos ennemis par ta force. Ils sont partis. Rendors-toi, je t’en prie.',
                        en: 'I did. I sought your strength to drive out our enemies. They are gone. Sleep again, I beg you.',
                    },
                },
                {
                    who: 'sa_tzalok',
                    text: {
                        fr: 'TU M’AS APPELÉ POUR LA GUERRE. MA FLAMME NE CHOISIT PAS SES MORTS.',
                        en: 'YOU CALLED ME TO WAR. MY FIRE CHOOSES NO DEAD.',
                    },
                },
            ],
            win: {
                who: 'sa_tzalok',
                text: {
                    fr: '… TON CHANT ME LIE… JE DORMIRAI MILLE ANS… NE ROMPS PLUS MON REPOS…',
                    en: '… YOUR SONG BINDS ME… I WILL SLEEP A THOUSAND YEARS… BREAK MY REST NO MORE…',
                },
            },
            lose: {
                who: 'sa_tzalok',
                text: {
                    fr: 'TOUT BRÛLERA. LA TERRE SEULE DEMEURERA.',
                    en: 'ALL WILL BURN. ONLY THE EARTH WILL REMAIN.',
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
                fr: 'Le chant s’achève au lever du soleil. La lave se fige en vagues noires au bord des premiers villages. Tzalok dort de nouveau, plus profondément que jamais. Sur la côte, les derniers navires orques disparaissent à l’horizon.',
                en: 'The song ends at sunrise. Lava hardens into black waves at the edge of the first villages. Tzalok sleeps again, deeper than ever. Along the coast, the last orc ships vanish beyond the horizon.',
            },
            img: 'hist_sauriens_epilogue',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'La moitié de la jungle a brûlé avec les machines orques. Devant le conseil, Ixa reconnaît sa faute : si elle devait choisir encore, elle chercherait une autre voie. Vieille Écaille lui confie une place parmi les anciens, afin que le souvenir de ce prix guide leurs décisions.',
                en: 'Half the jungle has burned with the orc machines. Before the council, Ixa admits her fault: if she had to choose again, she would seek another way. Old Scale gives her a seat among the elders, so that the memory of this price may guide their decisions.',
            },
            img: 'hist_sauriens_epilogue2',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Dans la lave refroidie, les Sauriens découvrent un œuf noir, encore chaud. Il se fend, et un petit saurien rouge comme une braise en sort : Tlaxi. Il ouvre les yeux sur une terre meurtrie. Sssak veille sur lui parmi les cendres.',
                en: 'In the cooled lava, the Saurians find a black egg, still warm. It cracks, and a young Saurian red as an ember emerges: Tlaxi. He opens his eyes upon a wounded land. Sssak watches over him among the ashes.',
            },
            img: 'hist_sauriens_epilogue3',
        },
    ],
    art: {},
} satisfies CampaignDef;
