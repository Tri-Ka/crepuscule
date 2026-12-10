// Crépuscule (campagne 1) : les six royaumes envoûtés par les fils, puis l’Éclipse.
// Données au format des campagnes de l'admin (campaign-defs.ts) : sous-campagnes (royaumes), étapes finales (boss).
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'crepuscule',
    version: 2,
    faction: null,
    title: {
        fr: 'Crépuscule',
        en: 'Twilight',
    },
    pitch: {
        fr: '',
        en: '',
    },
    titleReward: {
        fr: '',
        en: '',
    },
    cover: 'couv_camp1',
    coverFocus: 0.15,
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Il y a sept lunes, le soleil s’est arrêté au ras de l’horizon. Depuis, ni jour ni nuit : un crépuscule sans fin. Dans les sabliers, le sable refuse de tomber.',
                en: 'Seven moons ago, the sun stopped just above the horizon. Since then, neither day nor night: an endless twilight. In the hourglasses, the sand refuses to fall.',
            },
            img: 'histoire_ciel',
            title: {
                fr: 'Le soleil qui ne se couche plus',
                en: 'The sun that never sets',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'La même nuit, six souverains reçurent une lettre sans signature. Toutes disaient la même chose : « Tes voisins préparent ta perte. Frappe le premier. » Le sceau était de cire noire, frappé d’un soleil éteint.',
                en: 'That same night, six rulers received an unsigned letter. They all said the same thing: “Your neighbours are plotting your downfall. Strike first.” The seal was black wax, stamped with a dead sun.',
            },
            img: 'histoire_lettres',
            title: {
                fr: 'Six lettres',
                en: 'Six letters',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'À l’aube qui ne vint jamais, six peuples marchaient les uns contre les autres. Chacun se croyait trahi. Aucun ne se demanda qui avait écrit.',
                en: 'At the dawn that never came, six peoples marched against one another. Each believed itself betrayed. None wondered who had written.',
            },
            img: 'histoire_guerre',
            title: {
                fr: 'La guerre',
                en: 'The war',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Puis les héros changèrent. Les plus sages devinrent soupçonneux, les plus doux devinrent cruels. Et dans leurs yeux passait, par instants, une lueur violette. Tu crus l’avoir rêvée.',
                en: 'Then the heroes changed. The wisest grew suspicious, the gentlest grew cruel. And now and then, a violet glimmer passed through their eyes. You thought you had dreamt it.',
            },
            img: 'indice_lettre',
            title: {
                fr: 'Les regards',
                en: 'The eyes',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Partout où tu passes, on te prend pour l’ennemi annoncé par les lettres. Les dix-huit héros des six royaumes se dressent contre toi, même ceux de ton peuple. Pour arrêter cette guerre, il faudra les affronter un à un… et découvrir qui a écrit ces lettres.',
                en: 'Wherever you go, you are taken for the enemy the letters warned of. The eighteen heroes of the six kingdoms rise against you, even those of your own people. To end this war, you will have to face them one by one… and find out who wrote those letters.',
            },
            img: 'indice_fil',
            title: {
                fr: 'Ta quête',
                en: 'Your quest',
            },
        },
    ],
    parts: [
        {
            id: 'humains',
            faction: 'humains',
            title: {
                fr: 'Les cloches sans ennemi',
                en: 'Bells Without an Enemy',
            },
            map: 'carte_humains',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le royaume des Humains vit dans la peur. Les cloches sonnent pour une guerre que personne n’a déclarée.',
                        en: 'The kingdom of Humans lives in fear. The bells ring for a war no one declared.',
                    },
                    img: 'royaume_humains',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Dame Aube prie devant un vitrail apparu en une nuit, Sire Brandon entraîne des recrues trop jeunes, et Maître Flèche ne dort plus : il guette quelque chose dans le ciel.',
                        en: 'Lady Dawn prays before a stained-glass window that appeared overnight, Sir Brandon drills recruits far too young, and Master Arrow no longer sleeps: he watches something in the sky.',
                    },
                    img: 'royaume_humains_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Tous parlent d’un « ennemi de l’Est ». Aucun ne l’a jamais vu. Et aucun ne remarque la lueur violette qui passe, parfois, dans ses yeux.',
                        en: 'Everyone speaks of an “enemy from the East”. No one has ever seen it. And no one notices the violet glimmer that sometimes crosses their eyes.',
                    },
                    img: 'royaume_humains_3',
                },
            ],
            chapters: [
                {
                    id: 'h_aube',
                    title: {
                        fr: 'Dame Aube',
                        en: 'Lady Dawn',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'h_aube',
                    trophy: 'tr_h_aube',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Un matin, un vitrail inconnu est apparu dans la chapelle de Dame Aube : un soleil noir. Depuis, elle croit que la lumière lui ordonne de te combattre.',
                                en: 'One morning, an unknown stained-glass window appeared in Lady Dawn’s chapel: a black sun. Since then, she believes the light commands her to fight you.',
                            },
                            img: 'scene_h_aube',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Que la lumière guide ta main… et qu’elle te pardonne ta défaite.',
                            en: 'May the light guide your hand… and forgive your defeat.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Courageux. Les braves meurent aussi pour leurs rois.',
                            en: 'Brave. The brave die for their kings too.',
                        },
                    },
                    win: {
                        who: 'h_aube',
                        text: {
                            fr: 'Ce vitrail… ce n’était pas la lumière qui me parlait. Mais alors, qui ?',
                            en: 'That window… it wasn’t the light speaking to me. Then who was it?',
                        },
                    },
                    lose: {
                        who: 'h_aube',
                        text: {
                            fr: 'Relève-toi et prie. Tu en auras besoin pour la suite.',
                            en: 'Get up and pray. You’ll need it for what comes next.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Dame Aube est tombé. Une lueur violette glisse de son poignet et s’évanouit. Dame Aube cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Lady Dawn’s Heart has fallen. A violet glimmer slips from their wrist and fades. Lady Dawn blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_h_aube',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les bougies se redressent enfin. Sous le vitrail, tu ramasses un éclat de cire noire, encore tiède.',
                                en: 'The candles finally stand straight. Under the window, you pick up a shard of black wax, still warm.',
                            },
                            img: 'indice_h_aube',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans la chapelle, le vitrail au soleil noir se fissure. Pour la première fois depuis sept lunes, les cloches se taisent une heure entière.',
                                en: 'In the chapel, the black-sun window cracks. For the first time in seven moons, the bells fall silent for a whole hour.',
                            },
                            img: 'chap_h_aube_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dame Aube prie pour les morts et pour la paix. Elle te confie une bougie : « Pour éclairer ton chemin. »',
                                en: 'Lady Dawn prays for the dead and for peace. She gives you a candle: “To light your path.”',
                            },
                            img: 'chap_h_aube_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.18,
                        y: 0.76,
                    },
                    posTall: {
                        x: 0.3,
                        y: 0.78,
                    },
                },
                {
                    id: 'h_brandon',
                    title: {
                        fr: 'Sire Brandon',
                        en: 'Sir Brandon',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'h_brandon',
                    trophy: 'tr_h_brandon',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sur la carte de Sire Brandon, une lettre clouée d’une dague désigne « l’Est ». Il y envoie des recrues qui n’ont jamais tenu une épée. Quand Sire Brandon lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'On Sir Brandon’s map, a letter pinned with a dagger points to “the East”. He sends recruits there who have never held a sword. When Sir Brandon looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_h_brandon',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'En garde ! Mes recrues ont besoin de vivre jusqu’à demain.',
                            en: 'On guard! My recruits must live to see tomorrow.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Recrues, en ligne ! Tenez bon, pour ceux qui sont tombés.',
                            en: 'Recruits, fall in! Hold fast, for those who have fallen.',
                        },
                    },
                    win: {
                        who: 'h_brandon',
                        text: {
                            fr: 'Repli ! …Attendez. Pourquoi combattions-nous ? Ma tête est encore pleine de brouillard.',
                            en: 'Retreat! …Wait. Why were we fighting? My head is still full of fog.',
                        },
                    },
                    lose: {
                        who: 'h_brandon',
                        text: {
                            fr: 'La ligne tient. Nous reprendrons la marche à l’aube.',
                            en: 'The line holds. We march again at dawn.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sire Brandon vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Sir Brandon collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_h_brandon',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Tu décloues la lettre. Pas de signature : juste un sceau de cire noire frappé d’un soleil éteint. Le premier vrai indice.',
                                en: 'You unpin the letter. No signature: just a seal of black wax stamped with a dead sun. The first real clue.',
                            },
                            img: 'indice_lettre',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Au camp, les recrues rentrent chez leurs mères. Brandon brûle sa carte de « l’Est » : il n’y avait rien, à l’Est.',
                                en: 'At the camp, the recruits go home to their families. Brandon burns his map of “the East”: there was nothing in the East.',
                            },
                            img: 'chap_h_brandon_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Mais la lettre au sceau noir, elle, ne brûle pas. Au milieu des flammes, la cire reste froide.',
                                en: 'But the black-sealed letter does not burn. In the middle of the flames, the wax stays cold.',
                            },
                            img: 'chap_h_brandon_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.5,
                        y: 0.62,
                    },
                    posTall: {
                        x: 0.68,
                        y: 0.56,
                    },
                },
                {
                    id: 'h_fleche',
                    title: {
                        fr: 'Maître Flèche',
                        en: 'Master Arrow',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'h_fleche',
                    trophy: 'tr_h_fleche',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Chaque nuit, Maître Flèche tire sur une lueur violette dans le ciel. Ses carreaux passent au travers. Il commence à croire que cette lueur, c’est toi. Toi, maintenant, tu guettes cette lueur. Et chez Maître Flèche aussi, elle est là.',
                                en: 'Every night, Master Arrow shoots at a violet glimmer in the sky. His bolts pass right through. He is starting to think that glimmer is you. You watch for that glimmer now. And in Master Arrow, too, it is there.',
                            },
                            img: 'scene_h_fleche',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Je t’ai pris pour cible. N’avance pas, ou je tire.',
                            en: 'I have you in my sights. Come no closer, or I shoot.',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'Fuis si tu veux. Mes carreaux t’atteindront.',
                            en: 'Run if you like. My bolts will find you.',
                        },
                    },
                    win: {
                        who: 'h_fleche',
                        text: {
                            fr: 'Raté… Une voix m’avait juré que tu serais une cible facile.',
                            en: 'Missed… A voice swore to me you’d be an easy target.',
                        },
                    },
                    lose: {
                        who: 'h_fleche',
                        text: {
                            fr: 'En plein dans le Cœur. Comme toujours.',
                            en: 'Right in the Heart. As always.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Maître Flèche est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Master Arrow’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_h_fleche',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Maître Flèche te tend une bobine de fil violet, trouvée au pied de sa tour : « Elle est tombée du ciel la nuit où le soleil s’est arrêté. »',
                                en: 'Master Arrow hands you a spool of violet thread, found at the foot of his tower: “It fell from the sky the night the sun stopped.”',
                            },
                            img: 'indice_fil',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les villageois sortent sur la place et regardent le ciel en silence. Un chat dort au pied du clocher.',
                                en: 'The villagers come out onto the square and watch the sky in silence. A cat sleeps at the foot of the bell tower.',
                            },
                            img: 'chap_h_fleche_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Maître Flèche pointe l’horizon : « Là-bas aussi, des fils brillent. Ils remontent tous au même endroit. Va. »',
                                en: 'Master Arrow points to the horizon: “Over there, threads are shining too. They all rise to the same place. Go.”',
                            },
                            img: 'chap_h_fleche_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.86,
                        y: 0.36,
                    },
                    posTall: {
                        x: 0.33,
                        y: 0.35,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Humains sont libres.',
                        en: 'The three heroes of the Humans kingdom are free.',
                    },
                    img: 'libre_humains',
                },
            ],
        },
        {
            id: 'orcs',
            faction: 'orcs',
            title: {
                fr: 'Le tambour volé',
                en: 'The Stolen Drum',
            },
            map: 'carte_orcs',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Chez les Orcs, la guerre menace les clans. Cette fois, même les tambours se taisent.',
                        en: 'Among the Orcs, war threatens the clans. This time, even the drums are silent.',
                    },
                    img: 'royaume_orcs',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le tambour sacré de la horde a disparu. Grok accuse les humains, Zog construit des machines qu’il ne comprend pas, et Mère Vipère écoute une voix dans sa fumée.',
                        en: 'The horde’s sacred drum has vanished. Grok blames the humans, Zog builds machines he doesn’t understand, and Mother Viper listens to a voice in her smoke.',
                    },
                    img: 'royaume_orcs_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Quelqu’un veut que la horde se mette en marche. Et la horde marche, les yeux étrangement vides.',
                        en: 'Someone wants the horde on the march. And the horde marches, its eyes strangely empty.',
                    },
                    img: 'royaume_orcs_3',
                },
            ],
            chapters: [
                {
                    id: 'o_grok',
                    title: {
                        fr: 'Grok le Furieux',
                        en: 'Grok the Furious',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'o_grok',
                    trophy: 'tr_o_grok',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le tambour sacré de la horde a disparu. Seules traces : des empreintes d’ombre. Grok te croit coupable et veut protéger les siens.',
                                en: 'The horde’s sacred drum is gone. The only traces: footprints made of shadow. Grok blames you and means to protect his people.',
                            },
                            img: 'scene_o_grok',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Grok défendra la horde. Tu mourras avant de la prendre.',
                            en: 'Grok will defend the horde. You die before it falls.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Tes paroles ne sauveront pas les tiens.',
                            en: 'Your words will not save them.',
                        },
                    },
                    win: {
                        who: 'o_grok',
                        text: {
                            fr: 'Grok… se réveille ? Ce brouillard violet dans ma tête… qui me l’a imposé ?',
                            en: 'Grok… awake? That violet fog in my head… who put it there?',
                        },
                    },
                    lose: {
                        who: 'o_grok',
                        text: {
                            fr: 'La horde vivra. Toi, tu ne passeras pas.',
                            en: 'The horde lives. You shall not pass.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Grok le Furieux est tombé. Une lueur violette glisse de son poignet et s’évanouit. Grok le Furieux cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Grok the Furious’s Heart has fallen. A violet glimmer slips from their wrist and fades. Grok the Furious blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_o_grok',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les empreintes d’ombre ne mènent pas chez les humains. Elles montent vers le ciel… et s’arrêtent net.',
                                en: 'The shadow footprints don’t lead to the humans. They climb towards the sky… and stop dead.',
                            },
                            img: 'indice_o_grok',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Grok rassemble la horde et annonce : « Je me suis trompé. » Les siens écoutent en silence, auprès de leurs morts.',
                                en: 'Grok gathers the horde and says: “I was wrong.” His people listen in silence beside their dead.',
                            },
                            img: 'chap_o_grok_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La horde suit les empreintes d’ombre jusqu’au bord d’une falaise. Elles s’arrêtent net, au-dessus du vide.',
                                en: 'The horde follows the shadow footprints to the edge of a cliff. They stop dead, above the void.',
                            },
                            img: 'chap_o_grok_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.2,
                        y: 0.78,
                    },
                    posTall: {
                        x: 0.3,
                        y: 0.75,
                    },
                },
                {
                    id: 'o_zog',
                    title: {
                        fr: 'Zog le Bricoleur',
                        en: 'Zog the Tinkerer',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'o_zog',
                    trophy: 'tr_o_zog',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Zog a reçu des plans magnifiques, sous un sceau de cire noire. Il ne sait pas ce que fait la machine. Il sait seulement qu’elle doit marcher vers toi. Quand Zog le Bricoleur lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'Zog received magnificent blueprints under a black wax seal. He doesn’t know what the machine does. He only knows it must march towards you. When Zog the Tinkerer looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_o_zog',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'J’ai bâti cette machine pour la horde. Elle broiera ceux qui nous menacent.',
                            en: 'I built this machine for the horde. It will crush those who threaten us.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'La mèche est prête. Tu ne franchiras pas nos terres vivant.',
                            en: 'The fuse is ready. You will not cross our lands alive.',
                        },
                    },
                    win: {
                        who: 'o_zog',
                        text: {
                            fr: 'Le fracas cesse… Mon esprit s’éclaircit. Qui m’a fait construire cette machine ?',
                            en: 'The thunder fades… My mind clears. Who made me build this machine?',
                        },
                    },
                    lose: {
                        who: 'o_zog',
                        text: {
                            fr: 'Elle tient encore. La horde tiendra aussi.',
                            en: 'It still holds. So will the horde.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Zog le Bricoleur vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Zog the Tinkerer collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_o_zog',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Au dos des plans, une note : « Pour la guerre qui vient. » La même écriture que la lettre de Brandon.',
                                en: 'On the back of the blueprints, a note: “For the war to come.” The same handwriting as Brandon’s letter.',
                            },
                            img: 'indice_o_zog',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Zog démonte sa machine pièce par pièce. Au cœur, à la place du moteur : le tambour sacré de la horde, qui bat tout seul.',
                                en: 'Zog takes his machine apart piece by piece. At its core, where the engine should be: the horde’s sacred drum, beating on its own.',
                            },
                            img: 'chap_o_zog_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Chaque battement résonne vers le ciel violet, comme un signal. Quelqu’un, là-haut, écoutait.',
                                en: 'Each beat echoes towards the violet sky, like a signal. Someone, up there, was listening.',
                            },
                            img: 'chap_o_zog_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.57,
                        y: 0.6,
                    },
                    posTall: {
                        x: 0.7,
                        y: 0.48,
                    },
                },
                {
                    id: 'o_vipere',
                    title: {
                        fr: 'Mère Vipère',
                        en: 'Mother Viper',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'o_vipere',
                    trophy: 'tr_o_vipere',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La fumée du chaudron de Mère Vipère lui parle. Elle dit que les autres peuples empoisonnent les puits. Mère Vipère veut sauver la horde, quel qu’en soit le prix. Toi, maintenant, tu guettes cette lueur. Et chez Mère Vipère aussi, elle est là.',
                                en: 'The smoke of Mother Viper’s cauldron speaks to her. It says the other peoples are poisoning the wells. Mother Viper will save the horde at any cost. You watch for that glimmer now. And in Mother Viper, too, it is there.',
                            },
                            img: 'scene_o_vipere',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Approche, mon petit… mon venin a faim, et il n’est pas pressé.',
                            en: 'Come closer, little one… my venom is hungry, and in no hurry.',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'Tu sens ce picotement ? C’est le début.',
                            en: 'Feel that tingle? That’s the beginning.',
                        },
                    },
                    win: {
                        who: 'o_vipere',
                        text: {
                            fr: 'Ssss… Elle avait dit que les autres peuples nous voulaient du mal. Elle a menti ?',
                            en: 'Ssss… She said the other peoples wished us harm. Did she lie?',
                        },
                    },
                    lose: {
                        who: 'o_vipere',
                        text: {
                            fr: 'Dors bien. Très, très longtemps.',
                            en: 'Sleep well. For a very, very long time.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Mère Vipère est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Mother Viper’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_o_vipere',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La fumée se tait quand tu t’approches. Avant de disparaître, elle souffle un seul mot : « Bientôt. »',
                                en: 'The smoke falls silent as you approach. Before vanishing, it breathes a single word: “Soon.”',
                            },
                            img: 'indice_o_vipere',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le tambour sacré retrouve sa place. La horde veille autour jusqu’à l’aube… qui ne vient toujours pas.',
                                en: 'The sacred drum is back in its place. The horde keeps watch until dawn… which still does not come.',
                            },
                            img: 'chap_o_vipere_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Mère Vipère verse ses fioles dans le feu. Dans la fumée, une silhouette encapuchonnée apparaît une seconde, puis se dissipe.',
                                en: 'Mother Viper pours her vials into the fire. In the smoke, a hooded figure appears for a second, then fades.',
                            },
                            img: 'chap_o_vipere_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.83,
                        y: 0.34,
                    },
                    posTall: {
                        x: 0.33,
                        y: 0.25,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Orcs sont libres.',
                        en: 'The three heroes of the Orcs kingdom are free.',
                    },
                    img: 'libre_orcs',
                },
            ],
        },
        {
            id: 'squelettes',
            faction: 'squelettes',
            title: {
                fr: 'Le réveil des tombes',
                en: 'The Graves Awaken',
            },
            map: 'carte_squelettes',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les Squelettes dormaient depuis des siècles. Quelque chose les a réveillés.',
                        en: 'The Skeletons had slept for centuries. Something woke them.',
                    },
                    img: 'royaume_squelettes',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Mortifer jure que ce n’est pas sa magie. Dame Ombrelle garde une âme qu’elle n’arrive pas à ouvrir. Sire Osric défend un champ au nom d’une reine dont il a oublié le visage.',
                        en: 'Mortifer swears it isn’t his magic. Lady Umbra keeps a soul she cannot open. Sir Osric guards a field in the name of a queen whose face he has forgotten.',
                    },
                    img: 'royaume_squelettes_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les morts marchent. Qui commande leurs pas ?',
                        en: 'The dead are marching. Who commands their steps?',
                    },
                    img: 'royaume_squelettes_3',
                },
            ],
            chapters: [
                {
                    id: 'sq_mortifer',
                    title: {
                        fr: 'Mortifer',
                        en: 'Mortifer',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sq_mortifer',
                    trophy: 'tr_sq_mortifer',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Toutes les nuits, les squelettes de Mortifer dansent, comme tirés par des cordes invisibles. Ce n’est pas sa magie. Il redoute ce pouvoir étranger.',
                                en: 'Every night, Mortifer’s skeletons dance, as if pulled by invisible strings. It is not his magic. He fears this alien power.',
                            },
                            img: 'scene_sq_mortifer',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Tes soldats tomberont. Puis ils se relèveront… pour moi.',
                            en: 'Your soldiers will fall. Then they will rise… for me.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Tu entends ces os ? Ils réclament leurs morts.',
                            en: 'Hear those bones? They demand their dead.',
                        },
                    },
                    win: {
                        who: 'sq_mortifer',
                        text: {
                            fr: 'Mes os ne me tirent plus… Qui donc les commandait à ma place ?',
                            en: 'My bones no longer pull at me… Who commanded them in my stead?',
                        },
                    },
                    lose: {
                        who: 'sq_mortifer',
                        text: {
                            fr: 'Un mort de plus. Tu serviras dans mes rangs.',
                            en: 'One more dead for my army. You will serve in my ranks.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Mortifer est tombé. Une lueur violette glisse de son poignet et s’évanouit. Mortifer cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Mortifer’s Heart has fallen. A violet glimmer slips from their wrist and fades. Mortifer blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_sq_mortifer',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Des lueurs violettes se détachent de ses os et remontent vers le ciel. Mortifer murmure : « On me vole jusqu’à mes morts. »',
                                en: 'Violet glimmers come loose from his bones and rise back to the sky. Mortifer whispers: “Even my dead are being stolen.”',
                            },
                            img: 'indice_sq_mortifer',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les squelettes retournent dans leurs tombes. Sur le champ restent les traces de leur marche.',
                                en: 'The skeletons return to their graves. On the field remain the marks of their march.',
                            },
                            img: 'chap_sq_mortifer_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Mortifer cherche la vérité : la magie qui les animait ne vient pas de la terre. Elle vient d’en haut.',
                                en: 'Mortifer seeks the truth: the magic that moved them comes not from the earth, but from above.',
                            },
                            img: 'chap_sq_mortifer_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.15,
                        y: 0.77,
                    },
                    posTall: {
                        x: 0.28,
                        y: 0.73,
                    },
                },
                {
                    id: 'sq_ombrelle',
                    title: {
                        fr: 'Dame Ombrelle',
                        en: 'Lady Umbra',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sq_ombrelle',
                    trophy: 'tr_sq_ombrelle',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dame Ombrelle a reçu en cadeau une âme dans un bocal noir. Elle n’arrive pas à l’ouvrir. Et l’âme… la regarde. Quand Dame Ombrelle lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'Lady Umbra received a soul in a black jar as a gift. She cannot open it. And the soul… is watching her. When Lady Umbra looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_sq_ombrelle',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Ton âme m’appartiendra. Elle connaîtra la même nuit que les autres.',
                            en: 'Your soul will be mine. It will know the same night as the others.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Ta malédiction te suivra, même au-delà de la tombe.',
                            en: 'Your curse will follow you into the grave.',
                        },
                    },
                    win: {
                        who: 'sq_ombrelle',
                        text: {
                            fr: 'Tu m’as eue… Mais l’ombre qui nous guide, elle, ne perd jamais.',
                            en: 'You got me… But the shadow guiding us never loses.',
                        },
                    },
                    lose: {
                        who: 'sq_ombrelle',
                        text: {
                            fr: 'Ton âme restera captive. Nul ne viendra la chercher.',
                            en: 'Your soul will remain captive. None will come for it.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dame Ombrelle vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Lady Umbra collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_sq_ombrelle',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le bocal noir ne contient pas d’âme. Juste une lueur en forme de soleil éteint, qui bat comme un cœur.',
                                en: 'The black jar holds no soul. Just a glow shaped like a dead sun, beating like a heart.',
                            },
                            img: 'indice_bocal',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dame Ombrelle libère les âmes de sa collection, une à une. Elles s’envolent sans un regard pour elle.',
                                en: 'Lady Umbra frees the souls in her collection, one by one. They fly away without looking back.',
                            },
                            img: 'chap_sq_ombrelle_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Seul le bocal noir refuse de s’ouvrir. Dedans, la lueur en forme de soleil éteint bat de plus en plus vite.',
                                en: 'Only the black jar refuses to open. Inside, the dead-sun glow beats faster and faster.',
                            },
                            img: 'chap_sq_ombrelle_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.46,
                        y: 0.56,
                    },
                    posTall: {
                        x: 0.72,
                        y: 0.5,
                    },
                },
                {
                    id: 'sq_osric',
                    title: {
                        fr: 'Sire Osric',
                        en: 'Sir Osric',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sq_osric',
                    trophy: 'tr_sq_osric',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Il y a trois siècles, Sire Osric a juré de garder ce champ pour une reine voilée. Il a oublié son visage. Pas sa couronne : un soleil noir. Toi, maintenant, tu guettes cette lueur. Et chez Sire Osric aussi, elle est là.',
                                en: 'Three centuries ago, Sir Osric swore to guard this field for a veiled queen. He has forgotten her face. Not her crown: a black sun. You watch for that glimmer now. And in Sir Osric, too, it is there.',
                            },
                            img: 'scene_sq_osric',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'J’ai juré de garder ce champ, il y a trois siècles. Je ne fatigue pas.',
                            en: 'I swore to guard this field three centuries ago. I do not tire.',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'Ton courage ne te sauvera pas sur ce champ.',
                            en: 'Your courage will not save you on this field.',
                        },
                    },
                    win: {
                        who: 'sq_osric',
                        text: {
                            fr: 'Mon serment… c’est elle qui me l’a fait prêter. Pour la première fois, je doute.',
                            en: 'My oath… she was the one who made me swear it. For the first time, I doubt.',
                        },
                    },
                    lose: {
                        who: 'sq_osric',
                        text: {
                            fr: 'Repose en paix. Ce champ reste gardé.',
                            en: 'Rest in peace. This field stays guarded.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Sire Osric est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Sir Osric’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_sq_osric',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Délivré de son serment, Osric murmure : « Elle n’était pas reine. Elle était gardienne… la gardienne du jour et de la nuit. »',
                                en: 'Freed from his oath, Osric whispers: “She was no queen. She was a keeper… the keeper of day and night.”',
                            },
                            img: 'indice_sq_osric',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le cimetière s’endort enfin. Osric plante son épée dans le champ qu’il gardait depuis trois siècles, et s’assoit.',
                                en: 'The graveyard finally falls asleep. Osric plants his sword in the field he guarded for three centuries, and sits down.',
                            },
                            img: 'chap_sq_osric_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: '« La reine voilée reviendra, dit-il. Elle revient toujours quand le soleil s’arrête. »',
                                en: '“The veiled queen will return,” he says. “She always returns when the sun stops.”',
                            },
                            img: 'chap_sq_osric_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.81,
                        y: 0.33,
                    },
                    posTall: {
                        x: 0.35,
                        y: 0.25,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Squelettes sont libres.',
                        en: 'The three heroes of the Skeletons kingdom are free.',
                    },
                    img: 'libre_squelettes',
                },
            ],
        },
        {
            id: 'elfes',
            faction: 'elfes',
            title: {
                fr: 'La forêt close',
                en: 'The Closed Forest',
            },
            map: 'carte_elfes',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La forêt des Elfes a fermé ses portes. En une seule nuit, les racines ont avalé les chemins.',
                        en: 'The Elves’ forest has closed its gates. In a single night, the roots swallowed the paths.',
                    },
                    img: 'royaume_elfes',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sylwen a vu des lueurs descendre sur les arbres. Faelar soigne des blessures qui ne guérissent pas. Et la reine Ilyra dort, et dans son sommeil, quelqu’un lui parle.',
                        en: 'Sylwen saw glimmers coming down on the trees. Faelar tends wounds that won’t heal. And Queen Ilyra sleeps, and in her sleep, someone speaks to her.',
                    },
                    img: 'royaume_elfes_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les elfes croient se protéger. Ils se laissent enfermer.',
                        en: 'The elves think they are protecting themselves. They are letting themselves be locked in.',
                    },
                    img: 'royaume_elfes_3',
                },
            ],
            chapters: [
                {
                    id: 'el_sylwen',
                    title: {
                        fr: 'Sylwen',
                        en: 'Sylwen',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'el_sylwen',
                    trophy: 'tr_el_sylwen',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Du haut de sa vigie, Sylwen compte des lueurs violettes qui descendent du ciel. Elle en a compté dix-huit. Elle ne sait pas pourquoi ce nombre l’inquiète.',
                                en: 'From her lookout, Sylwen counts violet glimmers coming down from the sky. She has counted eighteen. She doesn’t know why that number worries her.',
                            },
                            img: 'scene_el_sylwen',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Du haut de mon arbre, je t’ai vu venir depuis le matin.',
                            en: 'From my treetop, I’ve watched you coming since morning.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Tes pas te trahissent. Les miens seront silencieux.',
                            en: 'Your footsteps betray you. Mine will be silent.',
                        },
                    },
                    win: {
                        who: 'el_sylwen',
                        text: {
                            fr: 'Mes yeux… le voile se dissipe. Je descends de mon arbre : nous devons parler.',
                            en: 'My eyes… the veil is lifting at last. I am coming down from my tree: we must speak.',
                        },
                    },
                    lose: {
                        who: 'el_sylwen',
                        text: {
                            fr: 'La forêt garde ses morts. Elle gardera aussi le souvenir de ton nom.',
                            en: 'The forest keeps its dead. It will remember your name too.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Sylwen est tombé. Une lueur violette glisse de son poignet et s’évanouit. Sylwen cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Sylwen’s Heart has fallen. A violet glimmer slips from their wrist and fades. Sylwen blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_el_sylwen',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: '« Ils montent tous vers le même point du ciel, dit Sylwen. Là où le soleil s’est arrêté. »',
                                en: '“They all rise to the same point in the sky,” says Sylwen. “Where the sun stopped.”',
                            },
                            img: 'indice_el_sylwen',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sylwen descend de sa vigie et refait ses comptes : dix-huit lueurs, une par héros. Et une dix-neuvième, plus grande, tout en haut.',
                                en: 'Sylwen climbs down from her lookout and counts again: eighteen glimmers, one per hero. And a nineteenth, bigger, at the very top.',
                            },
                            img: 'chap_el_sylwen_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les racines qui bloquaient les chemins frémissent, comme si la forêt hésitait à se rouvrir.',
                                en: 'The roots blocking the paths quiver, as if the forest were wondering whether to open again.',
                            },
                            img: 'chap_el_sylwen_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.19,
                        y: 0.66,
                    },
                    posTall: {
                        x: 0.28,
                        y: 0.68,
                    },
                },
                {
                    id: 'el_faelar',
                    title: {
                        fr: 'Faelar',
                        en: 'Faelar',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'el_faelar',
                    trophy: 'tr_el_faelar',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les blessés affluent à la source de Faelar. Leurs plaies brillent de violet et refusent de guérir. Il est sûr que c’est ta faute. Quand Faelar lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'The wounded flock to Faelar’s spring. Their wounds glow violet and refuse to heal. He is sure it’s your fault. When Faelar looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_el_faelar',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'La forêt soigne ses enfants. Les tiens, je n’en suis pas sûr.',
                            en: 'The forest heals its children. Yours, I’m not so sure.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Chaque blessure que tu fais, je la referme. Combien de temps tiendras-tu ?',
                            en: 'Every wound you make, I close. How long can you last?',
                        },
                    },
                    win: {
                        who: 'el_faelar',
                        text: {
                            fr: 'Le voile se lève… Je te prenais pour un ennemi. Pardonne-moi, voyageur.',
                            en: 'The veil lifts… I took you for an enemy. Forgive me, traveller.',
                        },
                    },
                    lose: {
                        who: 'el_faelar',
                        text: {
                            fr: 'La forêt survivra. Tes blessés devront attendre.',
                            en: 'The forest will survive. Your wounded must wait.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Faelar vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Faelar collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_el_faelar',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Faelar comprend enfin : ces plaies ne viennent pas des armes. Elles viennent de cette lueur violette, qui boit la force de ceux qu’elle tient.',
                                en: 'Faelar finally understands: these wounds don’t come from weapons. They come from that violet glimmer, which drinks the strength of those it holds.',
                            },
                            img: 'indice_el_faelar',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'À la source, les plaies violettes se referment enfin. Les blessés se relèvent, marqués par la souffrance.',
                                en: 'At the spring, the violet wounds finally close. The wounded rise, marked by their suffering.',
                            },
                            img: 'chap_el_faelar_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Faelar garde une goutte de lumière violette dans une fiole. « Il faut savoir ce qui nous a bus », dit-il.',
                                en: 'Faelar keeps a drop of violet light in a vial. “We must know what drank from us,” he says.',
                            },
                            img: 'chap_el_faelar_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.51,
                        y: 0.42,
                    },
                    posTall: {
                        x: 0.68,
                        y: 0.5,
                    },
                },
                {
                    id: 'el_ilyra',
                    title: {
                        fr: 'Ilyra',
                        en: 'Ilyra',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'el_ilyra',
                    trophy: 'tr_el_ilyra',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La reine Ilyra a fermé la forêt après un rêve. Une voix lui promettait l’éternité. Depuis, elle ne se réveille presque plus. Toi, maintenant, tu guettes cette lueur. Et chez Ilyra aussi, elle est là.',
                                en: 'Queen Ilyra closed the forest after a dream. A voice promised her eternity. Since then, she barely wakes. You watch for that glimmer now. And in Ilyra, too, it is there.',
                            },
                            img: 'scene_el_ilyra',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Tu entres dans mon royaume. Mesure tes pas, et tes paroles.',
                            en: 'You enter my kingdom. Mind your steps, and your words.',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'Une reine ne se bat pas. Elle laisse ses ennemis se perdre.',
                            en: 'A queen does not fight. She lets her enemies lose themselves.',
                        },
                    },
                    win: {
                        who: 'el_ilyra',
                        text: {
                            fr: 'Une éclipse m’a promis l’éternité si je gardais la forêt fermée… J’aurais dû me méfier.',
                            en: 'An eclipse promised me eternity if I kept the forest closed… I should have been wary.',
                        },
                    },
                    lose: {
                        who: 'el_ilyra',
                        text: {
                            fr: 'Le royaume reste fermé. Repars par où tu es venu.',
                            en: 'The kingdom stays closed. Leave the way you came.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur d’Ilyra est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Ilyra’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_el_ilyra',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Ilyra s’éveille, tremblante : « La voix disait que le Crépuscule durerait toujours… si nous nous battions assez. »',
                                en: 'Ilyra wakes, trembling: “The voice said the Twilight would last forever… if we fought enough.”',
                            },
                            img: 'indice_el_ilyra',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les racines se retirent et les portes de la forêt se rouvrent. Les elfes sortent en plissant les yeux, comme après un très long sommeil.',
                                en: 'The roots draw back and the forest gates open again. The elves come out squinting, as if after a very long sleep.',
                            },
                            img: 'chap_el_ilyra_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Ilyra se souvient de la voix de son rêve. Elle ne promettait pas l’éternité aux elfes. Elle se la promettait à elle-même.',
                                en: 'Ilyra remembers the voice from her dream. It wasn’t promising eternity to the elves. It was promising it to itself.',
                            },
                            img: 'chap_el_ilyra_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.82,
                        y: 0.24,
                    },
                    posTall: {
                        x: 0.45,
                        y: 0.24,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Elfes sont libres.',
                        en: 'The three heroes of the Elves kingdom are free.',
                    },
                    img: 'libre_elfes',
                },
            ],
        },
        {
            id: 'nains',
            faction: 'nains',
            title: {
                fr: 'Le client sans visage',
                en: 'The Faceless Client',
            },
            map: 'carte_nains',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sous la montagne, les forges des Nains n’ont jamais tourné aussi fort.',
                        en: 'Under the mountain, the Dwarves’ forges have never roared so hard.',
                    },
                    img: 'royaume_nains',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Durgan est payé en or noir par un client sans visage. Brunnar forge une armure pour un corps qu’il n’a jamais mesuré. Helgor pointe ses canons vers tous les royaumes à la fois.',
                        en: 'Durgan is paid in black gold by a faceless client. Brunnar forges armour for a body he has never measured. Helgor aims his cannons at every kingdom at once.',
                    },
                    img: 'royaume_nains_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les nains vendent des armes à la guerre. Et la guerre n’a qu’un seul client.',
                        en: 'The dwarves sell weapons to the war. And the war has only one client.',
                    },
                    img: 'royaume_nains_3',
                },
            ],
            chapters: [
                {
                    id: 'na_durgan',
                    title: {
                        fr: 'Durgan',
                        en: 'Durgan',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'na_durgan',
                    trophy: 'tr_na_durgan',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Un messager sans visage paie Durgan en or noir pour des armes. Beaucoup d’armes. Pour tout le monde.',
                                en: 'A faceless courier pays Durgan in black gold for weapons. Lots of weapons. For everyone.',
                            },
                            img: 'scene_na_durgan',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Tu menaces le clan. Je défendrai ses portes jusqu’à la mort.',
                            en: 'You threaten the clan. I will defend its gates to the death.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Le clan a creusé cette montagne. Il ne cédera pas devant toi.',
                            en: 'The clan carved out this mountain. It will not yield to you.',
                        },
                    },
                    win: {
                        who: 'na_durgan',
                        text: {
                            fr: 'Ma tête bourdonne… comme après un charme. Combien des miens sont morts pour cette guerre ?',
                            en: 'My head is buzzing… as after a spell. How many of my people died for this war?',
                        },
                    },
                    lose: {
                        who: 'na_durgan',
                        text: {
                            fr: 'Les portes tiennent. Les morts seront pleurés plus tard.',
                            en: 'The gates hold. The dead will be mourned later.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Durgan est tombé. Une lueur violette glisse de son poignet et s’évanouit. Durgan cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Durgan’s Heart has fallen. A violet glimmer slips from their wrist and fades. Durgan blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_na_durgan',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'L’or noir fond entre tes doigts comme de la cire. Sur chaque pièce : un soleil éteint.',
                                en: 'The black gold melts between your fingers like wax. On every coin: a dead sun.',
                            },
                            img: 'indice_na_durgan',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Durgan ferme sa caisse d’or noir à double tour. Dans la nuit, l’or fond et coule sous la porte, vers le ciel.',
                                en: 'Durgan double-locks his chest of black gold. In the night, the gold melts and flows under the door, towards the sky.',
                            },
                            img: 'chap_na_durgan_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les forges ralentissent. Pour la première fois, les nains se demandent pour qui ils forgent.',
                                en: 'The forges slow down. For the first time, the dwarves wonder who they are forging for.',
                            },
                            img: 'chap_na_durgan_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.16,
                        y: 0.76,
                    },
                    posTall: {
                        x: 0.3,
                        y: 0.8,
                    },
                },
                {
                    id: 'na_brunhilde',
                    title: {
                        fr: 'Brunnar',
                        en: 'Brunnar',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'na_brunhilde',
                    trophy: 'tr_na_brunhilde',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Brunnar forge une armure immense pour un client qu’il n’a jamais vu. Les mesures sont arrivées par lettre, sous un sceau noir. Quand Brunnar lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'Brunnar is forging huge armour for a client he has never seen. The measurements came by letter, under a black seal. When Brunnar looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_na_brunhilde',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Mon armure a été forgée trois jours sans dormir. Vas-y, frappe.',
                            en: 'My armour was forged three days without sleep. Go on, strike.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Entends l’acier. Il tiendra jusqu’à ma mort.',
                            en: 'Hear the steel. It will hold until I die.',
                        },
                    },
                    win: {
                        who: 'na_brunhilde',
                        text: {
                            fr: 'Une fissure… et comme un charme qui se rompt. Pour qui je forgeais, moi ? Je n’en sais plus rien.',
                            en: 'A crack… and something like a spell breaking. Who was I forging for? I have no idea any more.',
                        },
                    },
                    lose: {
                        who: 'na_brunhilde',
                        text: {
                            fr: 'Mon armure tient. Les portes resteront closes.',
                            en: 'My armour holds. The gates will remain shut.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Brunnar vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Brunnar collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_na_brunhilde',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'L’armure n’est pas faite pour un guerrier. Elle est faite pour une silhouette fine, encapuchonnée, avec au dos la place d’un soleil.',
                                en: 'The armour isn’t made for a warrior. It’s made for a slender, hooded figure, with room on the back for a sun.',
                            },
                            img: 'indice_na_brunhilde',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Brunnar démonte l’armure immense. Gravés à l’intérieur du casque : un soleil éteint, et une couronne d’étoiles.',
                                en: 'Brunnar takes the huge armour apart. Engraved inside the helmet: a dead sun, and a crown of stars.',
                            },
                            img: 'chap_na_brunhilde_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: '« Cette armure n’est pas faite pour se battre, dit-il. Elle est faite pour régner. »',
                                en: '“This armour isn’t made for fighting,” he says. “It’s made for ruling.”',
                            },
                            img: 'chap_na_brunhilde_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.5,
                        y: 0.53,
                    },
                    posTall: {
                        x: 0.7,
                        y: 0.6,
                    },
                },
                {
                    id: 'na_helga',
                    title: {
                        fr: 'Helgor',
                        en: 'Helgor',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'na_helga',
                    trophy: 'tr_na_helga',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les canons de Helgor visent les six royaumes à la fois. Sur chacun, un petit soleil noir gravé. « Pour la guerre », dit-il. Toi, maintenant, tu guettes cette lueur. Et chez Helgor aussi, elle est là.',
                                en: 'Helgor’s cannons aim at all six kingdoms at once. On each one, a small engraved black sun. “For war,” he says. You watch for that glimmer now. And in Helgor, too, it is there.',
                            },
                            img: 'scene_na_helga',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Helgor allume la mèche. Nul ne franchira nos portes !',
                            en: 'Helgor lights the fuse. No one shall pass our gates!',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'La poudre est prête. Tu ne passeras pas.',
                            en: 'The powder is ready. You shall not pass.',
                        },
                    },
                    win: {
                        who: 'na_helga',
                        text: {
                            fr: 'Ces canons, c’est elle qui nous les a fait forger. « Pour la guerre qui vient », qu’elle disait…',
                            en: 'She had us forge these cannons. “For the war to come”, she said…',
                        },
                    },
                    lose: {
                        who: 'na_helga',
                        text: {
                            fr: 'Le feu a parlé. Recule.',
                            en: 'The guns have spoken. Go.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Helgor est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Helgor’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_na_helga',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans son registre de commandes, un seul client depuis le début. Une seule initiale : « É. »',
                                en: 'In his order book, a single client from the start. A single initial: “E.”',
                            },
                            img: 'indice_na_helga',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Helgor tourne ses canons vers le ciel. « Ils ne viseront plus aucun royaume. »',
                                en: 'Helgor turns his cannons towards the sky. “They will no longer aim at any kingdom.”',
                            },
                            img: 'chap_na_helga_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sous la montagne, les forges se taisent. Dans le registre, l’initiale « É » est entourée de rouge.',
                                en: 'Under the mountain, the forges fall silent. In the order book, the initial “E” is circled in red.',
                            },
                            img: 'chap_na_helga_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.85,
                        y: 0.25,
                    },
                    posTall: {
                        x: 0.28,
                        y: 0.3,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Nains sont libres.',
                        en: 'The three heroes of the Dwarves kingdom are free.',
                    },
                    img: 'libre_nains',
                },
            ],
        },
        {
            id: 'demons',
            faction: 'demons',
            title: {
                fr: 'Le soleil noir',
                en: 'The Black Sun',
            },
            map: 'carte_demons',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Même les Démons redoutent ce qui vient. Leur pouvoir ne les protège plus.',
                        en: 'Even the Demons fear what is coming. Their power no longer protects them.',
                    },
                    img: 'royaume_demons',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les diablotins de Malva tirent sur un fil qui monte jusqu’au ciel. L’abîme d’Azrak se penche vers un soleil noir. Seule Vesper sourit : elle croit savoir qui tire les ficelles.',
                        en: 'Malva’s imps pull on a thread that rises up to the sky. Azrak’s abyss leans towards a black sun. Only Vesper smiles: she thinks she knows who pulls the strings.',
                    },
                    img: 'royaume_demons_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Elle se croit son alliée. Elle n’est que sa dernière marionnette.',
                        en: 'She thinks she is her ally. She is only her latest puppet.',
                    },
                    img: 'royaume_demons_3',
                },
            ],
            chapters: [
                {
                    id: 'de_malva',
                    title: {
                        fr: 'Malva',
                        en: 'Malva',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'de_malva',
                    trophy: 'tr_de_malva',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les diablotins de Malva tirent sur une lueur violette qui monte jusqu’au ciel. À chaque secousse, quelque part, une guerre se rallume.',
                                en: 'Malva’s imps tug on a violet glimmer rising to the sky. With each pull, somewhere, a war flares up again.',
                            },
                            img: 'scene_de_malva',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Mes diablotins ont faim. Tu nourriras leurs flammes.',
                            en: 'My imps hunger. You will feed them.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Allez, mes petits. Ne lui laissez aucun répit.',
                            en: 'Go, my little ones. Give them no respite.',
                        },
                    },
                    win: {
                        who: 'de_malva',
                        text: {
                            fr: 'Mes diablotins ont lâché ce fil… et moi, je m’éveille. Qui nous a poussés à combattre ?',
                            en: 'My imps have dropped the thread… and I wake. Who drove us to fight?',
                        },
                    },
                    lose: {
                        who: 'de_malva',
                        text: {
                            fr: 'Les petits ont fini. Que tes morts nourrissent l’abîme.',
                            en: 'The little ones are done. Let your dead feed the abyss.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Malva est tombé. Une lueur violette glisse de son poignet et s’évanouit. Malva cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Malva’s Heart has fallen. A violet glimmer slips from their wrist and fades. Malva blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_de_malva',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les diablotins lâchent la lueur : c’était un fil. Malva pâlit : « Il nous tient tous. C’est une laisse. »',
                                en: 'The imps drop the glimmer: it was a thread. Malva turns pale: “It holds us all. It is a leash.”',
                            },
                            img: 'indice_de_malva',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les diablotins de Malva enterrent le fil sous un tas de cendres, puis montent la garde autour.',
                                en: 'Malva’s imps bury the thread under a pile of ash, then stand guard around it.',
                            },
                            img: 'chap_de_malva_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Mais la cendre bouge. Dessous, quelque chose cherche encore à remonter vers le soleil noir.',
                                en: 'But the ash moves. Underneath, something is still trying to rise towards the black sun.',
                            },
                            img: 'chap_de_malva_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.16,
                        y: 0.8,
                    },
                    posTall: {
                        x: 0.35,
                        y: 0.8,
                    },
                },
                {
                    id: 'de_azrak',
                    title: {
                        fr: 'Azrak',
                        en: 'Azrak',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'de_azrak',
                    trophy: 'tr_de_azrak',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Pour la première fois en mille ans, l’abîme d’Azrak a peur. Ses flammes se penchent toutes vers le soleil noir, comme des fleurs vers la lumière. Quand Azrak lève les yeux vers toi, une lueur violette y passe. La même que chez ton dernier adversaire.',
                                en: 'For the first time in a thousand years, Azrak’s abyss is afraid. Its flames all lean towards the black sun, like flowers towards the light. When Azrak looks up at you, a violet glimmer crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_de_azrak',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Les abîmes grondent. Ils réclament ton Cœur.',
                            en: 'The abyss rumbles. It demands your Heart.',
                        },
                        replies: {
                            humains: {
                                fr: 'Pour le royaume ! Mes lames sont prêtes.',
                                en: 'For the kingdom! My blades are ready.',
                            },
                            orcs: {
                                fr: 'Assez parlé. La horde défendra les siens !',
                                en: 'Enough talk. The horde will defend its own!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os se mettent en marche.)',
                                en: '…Clack. Clack-clack. (The bones march to war.)',
                            },
                            elfes: {
                                fr: 'Nos flèches parleront pour nous.',
                                en: 'Our arrows will speak for us.',
                            },
                            nains: {
                                fr: 'On a vu plus solide dans nos mines. À l’attaque !',
                                en: 'We’ve seen tougher in our mines. Charge!',
                            },
                            demons: {
                                fr: 'Ton Cœur brûlera comme les autres.',
                                en: 'Your Heart will burn like all the others.',
                            },
                            fees: {
                                fr: 'Que tes rêves te gardent… car nous allons combattre.',
                                en: 'May your dreams guard you… we are going to fight.',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, attends au moins qu’il fasse jour.',
                                en: 'Ssso you want to fight? At least wait for daylight.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
                        },
                        back: {
                            fr: 'Tu brûles déjà. Tu ne le sens pas encore.',
                            en: 'You’re already burning. You just can’t feel it yet.',
                        },
                    },
                    win: {
                        who: 'de_azrak',
                        text: {
                            fr: 'Les abîmes se taisent… et la voix qui me poussait aussi. Pour la première fois depuis mille ans.',
                            en: 'The abyss falls silent… and so does the voice that drove me. For the first time in a thousand years.',
                        },
                    },
                    lose: {
                        who: 'de_azrak',
                        text: {
                            fr: 'Les abîmes ont mangé. Leur faim reviendra.',
                            en: 'The abyss feeds. Its hunger returns.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Azrak vacille, puis se frotte le front, l’air perdu : « Combien sont morts par ma faute ? »',
                                en: 'Azrak collapses, then sits up rubbing their forehead, looking lost. “How many died because of me?”',
                            },
                            img: 'eveil_de_azrak',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Azrak, à voix basse : « Je connais cette faim. Quelque chose se nourrit de nos guerres. Plus nous nous battons, plus le soleil s’éteint. »',
                                en: 'Azrak, quietly: “I know that hunger. Something feeds on our wars. The more we fight, the darker the sun grows.”',
                            },
                            img: 'indice_de_azrak',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'L’abîme d’Azrak se calme. Ses flammes se redressent et, pour la première fois, se détournent du soleil noir.',
                                en: 'Azrak’s abyss calms down. Its flames straighten and, for the first time, turn away from the black sun.',
                            },
                            img: 'chap_de_azrak_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Azrak te montre une faille dans la roche : tout au fond, l’ombre d’une tour que personne n’a jamais vue.',
                                en: 'Azrak shows you a crack in the rock: deep down, the shadow of a tower no one has ever seen.',
                            },
                            img: 'chap_de_azrak_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.48,
                        y: 0.47,
                    },
                    posTall: {
                        x: 0.65,
                        y: 0.53,
                    },
                },
                {
                    id: 'de_vesper',
                    title: {
                        fr: 'Vesper',
                        en: 'Vesper',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'de_vesper',
                    trophy: 'tr_de_vesper',
                    heart: 15,
                    mana: 1,
                    note: {
                        fr: 'deck d’élite',
                        en: 'elite deck',
                    },
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Vesper sourit devant son miroir. Elle sait qui tire les fils, et croit qu’on lui a promis une place à ses côtés. Toi, maintenant, tu guettes cette lueur. Et chez Vesper aussi, elle est là.',
                                en: 'Vesper smiles before her mirror. She knows who pulls the threads, and believes she was promised a place at her side. You watch for that glimmer now. And in Vesper, too, it is there.',
                            },
                            img: 'scene_de_vesper',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Tu es venu jusqu’à moi ? Comme c’est touchant. Comme c’est inutile.',
                            en: 'You came all the way to me? How touching. How pointless.',
                        },
                        replies: {
                            humains: {
                                fr: 'Je vois le fil violet à ton poignet. Pardonne-moi : seul un duel peut le rompre.',
                                en: 'I can see the violet thread on your wrist. Forgive me: only a duel can break it.',
                            },
                            orcs: {
                                fr: 'Ce fil violet te tient. Je dois te vaincre pour libérer ton bras !',
                                en: 'That violet thread holds you. I must defeat you to free your arm!',
                            },
                            squelettes: {
                                fr: '…Clac. Clac-clac. (Les os montrent du doigt le fil à ton poignet.)',
                                en: '…Clack. Clack-clack. (The bones point at the thread on your wrist.)',
                            },
                            elfes: {
                                fr: 'Tes yeux brillent de violet : ce n’est pas toi qui parles. Mes flèches vont te réveiller.',
                                en: 'Your eyes glow violet: it isn’t you speaking. My arrows will wake you.',
                            },
                            nains: {
                                fr: 'Ce fil violet à ton poignet te condamne. Mon marteau te rendra ta liberté.',
                                en: 'That violet thread on your wrist condemns you. My hammer will set you free.',
                            },
                            demons: {
                                fr: 'Quelqu’un tire sur ton fil comme sur une laisse. Je te vaincrai pour le rompre.',
                                en: 'Someone pulls your thread like a leash. I will defeat you to break it.',
                            },
                            fees: {
                                fr: 'Ce fil violet ne vient pas des fées. Il faudra te vaincre pour te délivrer de son emprise.',
                                en: 'That violet thread is no fairy magic. We must defeat you to free you from its hold.',
                            },
                            sauriens: {
                                fr: 'Ton fil violet sssent la mauvaise magie. Mon venin va le ronger.',
                                en: 'Your violet thread ssstinks of bad magic. My venom will eat through it.',
                            },
                            pirates: {
                                fr: 'Un fil violet au poignet, matelot ? On va le trancher au sabre, foi de pirate !',
                                en: 'A violet thread on your wrist, matey? We’ll cut it with a cutlass, pirate’s honour!',
                            },
                            dragons: {
                                fr: 'Ce fil violet sur toi… mon dragon va le brûler d’un seul souffle.',
                                en: 'That violet thread on you… my dragon will burn it in a single breath.',
                            },
                        },
                        back: {
                            fr: 'Regarde-moi dans les yeux… et oublie pourquoi tu te bats.',
                            en: 'Look into my eyes… and forget why you fight.',
                        },
                    },
                    win: {
                        who: 'de_vesper',
                        text: {
                            fr: 'Même moi, je n’étais qu’un pion. Elle arrive. L’Éclipse…',
                            en: 'Even I was just a pawn. She is coming. The Eclipse…',
                        },
                    },
                    lose: {
                        who: 'de_vesper',
                        text: {
                            fr: 'Va. Tes morts ne reviendront pas avec toi.',
                            en: 'Go. Your dead will not return with you.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Vesper est tombé, et pour la troisième fois, la lueur violette s’échappe. Cette fois, tu la vois enfin : un fil, fin comme un cheveu, noué au poignet, qui monte jusqu’au ciel.',
                                en: 'Vesper’s Heart has fallen, and for the third time, the violet glimmer escapes. This time, you finally see it: a thread, thin as hair, tied to the wrist and rising to the sky.',
                            },
                            img: 'eveil_de_vesper',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros sont envoûtés, tenus par ces fils. Leurs guerres, elles, sont bien réelles. Aucune lame ne les coupe : ils ne se relâchent que lorsque le héros tombe en duel. Chaque victoire en libère un… et rapproche de la main qui les tient.',
                                en: 'The heroes are bewitched, held by these threads. Their wars, however, are real. No blade can cut them: they only loosen when the hero falls in a duel. Each victory frees one… and brings you closer to the hand that holds them.',
                            },
                            img: 'histoire_fils',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans le miroir brisé, la silhouette ne sourit plus. Vesper : « Elle ne m’a jamais offert une place. Elle voulait me tenir en laisse. »',
                                en: 'In the shattered mirror, the figure no longer smiles. Vesper: “She never offered me a place. She meant to hold me on a leash.”',
                            },
                            img: 'indice_de_vesper',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Vesper brise ses derniers miroirs. Dans chaque éclat, la même silhouette lui tourne le dos.',
                                en: 'Vesper smashes her last mirrors. In every shard, the same figure turns its back on her.',
                            },
                            img: 'chap_de_vesper_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: '« Elle se croit à l’abri dans sa tour, dit Vesper. Libère les autres, et elle devra descendre. »',
                                en: '“She thinks she’s safe in her tower,” says Vesper. “Free the others, and she’ll have to come down.”',
                            },
                            img: 'chap_de_vesper_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.81,
                        y: 0.25,
                    },
                    posTall: {
                        x: 0.35,
                        y: 0.27,
                    },
                },
            ],
            freed: [
                {
                    who: 'narrateur',
                    title: {
                        fr: 'Trois héros libres',
                        en: 'Three Heroes Free',
                    },
                    text: {
                        fr: 'Les trois héros du royaume des Démons sont libres.',
                        en: 'The three heroes of the Demons kingdom are free.',
                    },
                    img: 'libre_demons',
                },
            ],
        },
    ],
    reveal: [
        {
            who: 'narrateur',
            text: {
                fr: 'Dans tout le pays, plus un seul fil ne brille… sauf un, tout en haut du ciel. Le dernier fil tranché vibre, puis remonte vers le ciel. Le soleil, d’un coup, devient noir. Au sommet d’une tour que personne n’avait jamais vue, une silhouette lève les mains.',
                en: 'Across the land, not a single thread shines any more… except one, high up in the sky. The last cut thread quivers, then rises to the sky. All at once, the sun turns black. Atop a tower no one had ever seen, a figure raises her hands.',
            },
            img: 'histoire_ombre',
        },
        {
            who: 'x_eclipse',
            text: {
                fr: 'Dix-huit héros, dix-huit fils tranchés… Tu as accompli exactement ce que j’attendais de toi.',
                en: 'Eighteen heroes, eighteen severed threads… You have done exactly what I required of you.',
            },
        },
        {
            who: 'x_eclipse',
            text: {
                fr: 'J’étais la gardienne du jour et de la nuit. J’ai arrêté le soleil, et vos guerres m’ont nourrie. Il ne me manquait qu’une chose : que quelqu’un abatte tous ceux qui auraient pu m’arrêter.',
                en: 'I was the keeper of day and night. I stopped the sun, and your wars fed me. I lacked only one thing: someone to strike down everyone who could have stopped me.',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'L’Éclipse t’attend. Elle commande aux six peuples… et ne laissera vivre aucun rival.',
                en: 'The Eclipse awaits. She commands all six peoples… and will spare no rival.',
            },
            img: 'histoire_tour',
        },
    ],
    finale: [
        {
            id: 'x_eclipse',
            title: {
                fr: 'L’Éclipse',
                en: 'The Eclipse',
            },
            pitch: {
                fr: '',
                en: '',
            },
            tale: {
                fr: '',
                en: '',
            },
            foe: 'x_eclipse',
            trophy: 'tr_x_eclipse',
            heart: 15,
            mana: 1,
            note: {
                fr: 'cartes des six peuples',
                en: 'cards of all six peoples',
            },
            before: [],
            taunt: {
                open: {
                    fr: 'Six peuples, six guerres, un seul fil… et c’est moi qui le tenais.',
                    en: 'Six peoples, six wars, one single thread… and I was holding it.',
                },
                replies: {
                    humains: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    orcs: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    squelettes: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    elfes: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    nains: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    demons: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    fees: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    sauriens: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    pirates: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                    dragons: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, le Crépuscule s’achève.',
                        en: 'So it was you, all along. Tonight, the Twilight ends.',
                    },
                },
                back: {
                    fr: 'Tu as abattu mes pions un par un. Voyons si tu tiens face à leur reine.',
                    en: 'You toppled my pawns one by one. Let’s see if you can face their queen.',
                },
            },
            win: {
                who: 'x_eclipse',
                text: {
                    fr: 'Impossible… Le soleil et la lune… se lèvent ensemble ? Alors c’est la fin du Crépuscule…',
                    en: 'Impossible… Sun and moon… rising together? Then this is the end of the Twilight…',
                },
            },
            lose: {
                who: 'x_eclipse',
                text: {
                    fr: 'Le Crépuscule est éternel. Reviens quand tu auras compris pourquoi.',
                    en: 'The Twilight is eternal. Come back when you understand why.',
                },
            },
            after: [],
            reward: {
                packs: 1,
                mystery: true,
                card: 'de_fil_eclipse',
            },
        },
    ],
    chapters: [],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'L’Éclipse se brise comme un miroir. Les fils tombent du ciel en étincelles, et pour la première fois depuis sept lunes, le soleil se lève. Vraiment.',
                en: 'The Eclipse shatters like a mirror. The threads fall from the sky in sparks, and for the first time in seven moons, the sun rises. Truly.',
            },
            img: 'histoire_aube',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Les fils tombés, les dix-huit héros se regardent en silence. Les guerres avaient été provoquées, mais leurs morts sont bien réels. Chacun repart enterrer les siens ; une trêve fragile tient, pour l’instant.',
                en: 'With the threads fallen, the eighteen heroes look at one another in silence. The wars were provoked, but their dead are all too real. Each goes home to bury their own; a fragile truce holds, for now.',
            },
            img: 'histoire_fete',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le Crépuscule est terminé. Les chroniques garderont ton nom, et le souvenir de ceux qui ont payé la victoire.',
                en: 'The Twilight is over. The chronicles will keep your name, and remember those who paid for victory.',
            },
            img: 'histoire_champion',
        },
    ],
    art: {},
} satisfies CampaignDef;
