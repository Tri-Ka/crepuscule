// Les Éclats (campagne 2) : les quatre peuples lointains aveuglés par les éclats, puis le Reflet de l’Éclipse.
// Données au format des campagnes de l'admin (campaign-defs.ts) : sous-campagnes (royaumes), étapes finales (boss).
import type { CampaignDef } from '../campaign-defs.ts';

export default {
    id: 'eclats',
    version: 2,
    faction: null,
    title: {
        fr: 'Les Éclats',
        en: 'The Shards',
    },
    pitch: {
        fr: '',
        en: '',
    },
    titleReward: {
        fr: '',
        en: '',
    },
    cover: 'couv_camp2',
    coverFocus: 0.35,
    intro: [
        {
            who: 'narrateur',
            text: {
                fr: 'Quand l’Éclipse a été vaincue, elle s’est brisée comme un miroir, et le soleil est revenu. Mais ses morceaux ont été projetés très loin, au-delà des terres connues.',
                en: 'When the Eclipse was defeated, it shattered like a mirror, and the sun came back. But its pieces were flung far away, beyond the known lands.',
            },
            img: 'histoire_chute',
            title: {
                fr: 'L’Éclipse brisée',
                en: 'The Eclipse shattered',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Pendant trois nuits, des lumières sont tombées du ciel. Douze éclats sont tombés sur quatre terres que ta carte ne montre même pas : la clairière des Fées, le marais des Sauriens, l’archipel des Pirates et la montagne des Dragons.',
                en: 'For three nights, lights fell from the sky. Twelve shards landed in four lands your map does not even show: the Fairy glade, the Saurian marsh, the Pirate archipelago and the Dragon mountain.',
            },
            img: 'histoire_eclats',
            title: {
                fr: 'Une pluie d’étoiles',
                en: 'A rain of stars',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Chaque peuple a ramassé son éclat, parce qu’il brillait. Personne ne savait encore qu’il était dangereux.',
                en: 'Each people picked up its shard, because it shone. No one knew yet that it was dangerous.',
            },
            img: 'histoire_peuples',
            title: {
                fr: 'Quatre trouvailles',
                en: 'Four finds',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Chaque éclat montre à celui qui le regarde ce qu’il veut le plus : la beauté, le sommeil, les applaudissements, le trésor… Les héros ne peuvent plus s’en détacher. Ils sont devenus jaloux, avides et cruels. Et on voit passer un reflet d’argent dans leurs yeux.',
                en: 'Each shard shows whoever looks into it what they want most: beauty, sleep, applause, treasure… The heroes can no longer tear themselves away. They have become jealous, greedy and cruel. And a silver gleam passes through their eyes.',
            },
            img: 'histoire_regard',
            title: {
                fr: 'Ce que l’on désire',
                en: 'What we desire',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Tu passes la frontière du monde connu. Douze héros, quatre royaumes, douze éclats. Les héros croiront que tu viens voler leur éclat, et ils te combattront. Bats-les un par un pour briser leurs éclats, et découvre qui les a envoyés.',
                en: 'You cross the border of the known world. Twelve heroes, four kingdoms, twelve shards. The heroes will think you have come to steal their shard, and they will fight you. Beat them one by one to break their shards, and find out who sent them.',
            },
            img: 'histoire_voyage',
            title: {
                fr: 'Ta quête',
                en: 'Your quest',
            },
        },
    ],
    parts: [
        {
            id: 'fees',
            faction: 'fees',
            title: {
                fr: 'Le poison des miroirs',
                en: 'The Poison of Mirrors',
            },
            map: 'carte_fees',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le royaume des Fées sent les fleurs et le sucre brûlé. Depuis une nuit d’étoiles filantes, plus personne n’y rit : on se regarde dans de petits éclats de verre, et on se trouve toujours trop laide.',
                        en: 'The Fairy kingdom smells of flowers and burnt sugar. Since a night of shooting stars, nobody laughs there: they look into little shards of glass, and always find themselves too ugly.',
                    },
                    img: 'royaume_fees',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Morgane jette le mauvais œil à quiconque est plus jolie qu’elle, la reine Titania voudrait que tout le royaume dorme pour de bon, et Pic cache des éclats dans ses manches : il veut tous les applaudissements.',
                        en: 'Morgan hexes anyone prettier than she is, Queen Titania would like the whole kingdom to sleep for good, and Pic hides shards up his sleeves: he wants all the applause.',
                    },
                    img: 'royaume_fees_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Aucune ne remarque le reflet d’argent qui passe parfois dans ses propres yeux.',
                        en: 'None of them notices the silver gleam that sometimes passes through her own eyes.',
                    },
                    img: 'royaume_fees_3',
                },
            ],
            chapters: [
                {
                    id: 'fe_morgane',
                    title: {
                        fr: 'Morgane',
                        en: 'Morgan',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'fe_morgane',
                    trophy: 'tr_fe_morgane',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Un éclat pend au cou de Morgane. Il lui montre son visage couronné, le plus beau du royaume. Depuis, son mauvais œil frappe les fées qu’elle jalouse. Elle te voit comme une menace de plus.',
                                en: 'A shard hangs around Morgan’s neck. It shows her crowned face, the fairest in the kingdom. Since then, her evil eye has struck the fairies she envies. She sees you as another threat.',
                            },
                            img: 'scene_fe_morgane',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Ne bouge pas. Cet éclat me donne une couronne ; je tuerai pour la garder.',
                            en: 'Do not move. This shard grants me a crown; I will kill to keep it.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Tu me regardes de haut ? Mon mauvais œil va te faire tomber.',
                            en: 'Looking down on me? My evil eye will bring you down.',
                        },
                    },
                    win: {
                        who: 'fe_morgane',
                        text: {
                            fr: 'Mon éclat s’est fendu. Je vois enfin mon visage, et tous ceux que ma jalousie a blessés.',
                            en: 'My shard has cracked. I see my own face at last, and those my jealousy has wounded.',
                        },
                    },
                    lose: {
                        who: 'fe_morgane',
                        text: {
                            fr: 'Le miroir m’a choisie. Tu ne vivras pas pour le contester.',
                            en: 'The mirror chose me. You cannot dispute it.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Morgane est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Morgane cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Morgan’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Morgan blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_fe_morgane',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'L’éclat fendu tombe dans ta main. Au dos, le verre est brut et tranchant, taillé dans un miroir immense. « Il m’a dit tout ce que je voulais entendre, soupire Morgane. Un vrai miroir ne fait jamais ça. »',
                                en: 'The cracked shard falls into your hand. On the back, the glass is raw and sharp, cut from an immense mirror. “It told me everything I wanted to hear,” sighs Morgan. “A real mirror never does that.”',
                            },
                            img: 'indice_fe_morgane',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans la clairière aux champignons, les fées rangent leurs miroirs une à une. Morgane s’excuse auprès d’elles, mais elles ont encore peur d’elle.',
                                en: 'In the mushroom glade, the fairies put away their mirrors one by one. Morgan apologises to them, but they are still afraid of her.',
                            },
                            img: 'chap_fe_morgane_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Morgane garde l’éclat fendu au creux de sa main : « Pour me rappeler ce que j’ai fait au nom de la beauté. »',
                                en: 'Morgan keeps the cracked shard in the hollow of her hand: “To remind me what I did in the name of beauty.”',
                            },
                            img: 'chap_fe_morgane_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.18,
                        y: 0.78,
                    },
                    posTall: {
                        x: 0.35,
                        y: 0.82,
                    },
                },
                {
                    id: 'fe_titania',
                    title: {
                        fr: 'Titania',
                        en: 'Titania',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'fe_titania',
                    trophy: 'tr_fe_titania',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Titania n’a regardé son éclat qu’une nuit : il lui a montré un royaume endormi, à l’abri de la guerre. Depuis, elle plonge ses fées dans le sommeil de force. Certaines ne se réveilleront peut-être jamais. Quand Titania lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Titania looked into her shard for one night: it showed her a sleeping kingdom, safe from war. Since then, she has forced her fairies to sleep. Some may never wake again. When Titania looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_fe_titania',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Tout mon royaume dormira bientôt. Ainsi, nul ne souffrira plus de la guerre.',
                            en: 'All my kingdom will soon sleep. Then none shall suffer from war again.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Ferme les yeux. Un siècle de sommeil vaut mieux que la guerre.',
                            en: 'Close your eyes. A century of sleep is better than war.',
                        },
                    },
                    win: {
                        who: 'fe_titania',
                        text: {
                            fr: 'Le miroir me promettait la paix… Et j’ai endormi les miens pour toujours.',
                            en: 'The mirror promised me peace… And I put my people to sleep forever.',
                        },
                    },
                    lose: {
                        who: 'fe_titania',
                        text: {
                            fr: 'Dors, voyageur. Pour toujours.',
                            en: 'Sleep, traveller. Forever.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Titania est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Titania cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Titania’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Titania blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_fe_titania',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Titania tremble : « La voix dans l’éclat ressemblait à la mienne. Mais ce n’était pas moi. Quelqu’un d’autre me parlait. »',
                                en: 'Titania trembles: “The voice in the shard sounded like mine. But it wasn’t me. Someone else was speaking to me.”',
                            },
                            img: 'indice_fe_titania',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans le palais-fleur, les fées se réveillent une à une. Titania les compte : il en manque une, toujours endormie. La reine veille auprès de son lit.',
                                en: 'In the flower palace, the fairies wake one by one. Titania counts them: one is missing, still asleep. The queen keeps watch at her bedside.',
                            },
                            img: 'chap_fe_titania_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La reine te donne une fiole de poudre de rêve : « Pour les nuits où tu dormiras mal. »',
                                en: 'The queen gives you a vial of dream dust: “For the nights when you sleep badly.”',
                            },
                            img: 'chap_fe_titania_2',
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
                        x: 0.6,
                        y: 0.52,
                    },
                },
                {
                    id: 'fe_pic',
                    title: {
                        fr: 'Pic',
                        en: 'Pic',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'fe_pic',
                    trophy: 'tr_fe_pic',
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
                                fr: 'Pic a volé trois éclats aux fées de sa cour et en cache un autre dans son chapeau. Chacun lui montre une foule qui l’applaudit. Pour les garder, il a volé les siens et les menace. Quand Pic lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Pic has stolen three shards from the fairies of his court and hides another in his hat. Each one shows him a crowd applauding him. To keep them, he has robbed his own people and threatens them. When Pic looks up at you, a silver gleam passes through his eyes. The same as in your last opponent.',
                            },
                            img: 'scene_fe_pic',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Regarde le grand Pic ! Grâce à mon éclat, tu ne pourras plus détacher tes yeux de moi.',
                            en: 'Behold the great Pic! Thanks to my shard, you won’t be able to take your eyes off me.',
                        },
                        replies: {
                            fees: {
                                fr: 'Cet éclat te rend mauvais. Je vais le briser.',
                                en: 'That shard is making you wicked. I’m going to break it.',
                            },
                            sauriens: {
                                fr: 'Ton éclat te ment. Je vais le brissser.',
                                en: 'Your shard is lying to you. I’m going to break it.',
                            },
                            pirates: {
                                fr: 'Cet éclat te rend fou. Mon sabre va le briser !',
                                en: 'That shard is driving you mad. My sabre will break it!',
                            },
                            dragons: {
                                fr: 'Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.',
                                en: 'That shard is lying to you. My dragon will melt it in a single breath.',
                            },
                            humains: {
                                fr: 'Cet éclat te ment, et seul un duel peut le briser. Pardonne-moi.',
                                en: 'That shard is lying to you, and only a duel can break it. Forgive me.',
                            },
                            orcs: {
                                fr: 'Tu as trop regardé ce miroir. Je vais le briser, même si tu tombes avec lui.',
                                en: 'You’ve stared into that mirror too long. I’ll break it, even if you fall with it.',
                            },
                            squelettes: {
                                fr: '…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)',
                                en: '…Clack. (The bones tap the shard at your neck and shake their skulls.)',
                            },
                            elfes: {
                                fr: 'Cet éclat te ment. Mes flèches vont le briser.',
                                en: 'That shard is lying to you. My arrows will break it.',
                            },
                            nains: {
                                fr: 'Ce miroir fait de toi son esclave. Mon marteau va le briser !',
                                en: 'That mirror has made you its slave. My hammer will break it!',
                            },
                            demons: {
                                fr: 'Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.',
                                en: 'A shard round your neck? I’ll melt it. And you a little with it.',
                            },
                        },
                        back: {
                            fr: 'Ta meilleure créature fuit devant moi. Que tous voient enfin ma puissance !',
                            en: 'Your finest creature flees before me. Let all witness my power!',
                        },
                    },
                    win: {
                        who: 'fe_pic',
                        text: {
                            fr: 'Plus personne ne m’applaudit… J’ai volé les éclats pour être aimé, et maintenant tout le monde a peur de moi.',
                            en: 'No one applauds me anymore… I stole the shards to be loved, and now everyone is afraid of me.',
                        },
                    },
                    lose: {
                        who: 'fe_pic',
                        text: {
                            fr: 'Regarde bien : c’est mon plus beau tour, et tu as perdu.',
                            en: 'Watch closely: this is my best trick, and you’ve lost.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Pic est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.',
                                en: 'Pic’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.',
                            },
                            img: 'eveil_fe_pic',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.',
                                en: 'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.',
                            },
                            img: 'histoire_secret',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Pic dépose ses éclats sur la table, côte à côte : ils s’emboîtent. « Les arêtes se rejoignent, dit-il, comme un puzzle. Il y en a d’autres, un peu partout, et ils veulent se retrouver. »',
                                en: 'Pic lays his shards side by side on the table: they fit together. “The edges match,” he says, “like a puzzle. There are others, all over, and they want to find each other.”',
                            },
                            img: 'indice_fe_pic',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sur la scène, Pic rend les éclats volés à leurs propriétaires, un par un. Dix fées le regardent en silence ; leur confiance ne reviendra pas si vite.',
                                en: 'On stage, Pic returns the stolen shards to their owners, one by one. Ten fairies watch in silence; their trust will not return so quickly.',
                            },
                            img: 'chap_fe_pic_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans les coulisses, l’éclat caché dans le chapeau de Pic a fondu. La flaque d’argent coule toute seule vers l’horizon, comme si quelqu’un l’appelait.',
                                en: 'Backstage, the shard hidden in Pic’s hat has melted. The silver puddle flows on its own toward the horizon, as if someone were calling it.',
                            },
                            img: 'chap_fe_pic_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.82,
                        y: 0.36,
                    },
                    posTall: {
                        x: 0.32,
                        y: 0.26,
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
                        fr: 'Les trois héros du royaume des Fées sont libres.',
                        en: 'The three heroes of the Fairies kingdom are free.',
                    },
                    img: 'libre_fees',
                },
            ],
        },
        {
            id: 'sauriens',
            faction: 'sauriens',
            title: {
                fr: 'Le marais sans sommeil',
                en: 'The Sleepless Swamp',
            },
            map: 'carte_sauriens',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Le marais des Sauriens fume de chaleur. Les lézards y vivent au rythme du soleil : debout à l’aube, couchés au crépuscule. Depuis qu’un éclat est tombé dans la vase, plus personne ne dort.',
                        en: 'The Saurians’ marsh steams with heat. The lizards live by the rhythm of the sun: up at dawn, down at dusk. Since a shard fell in the mud, nobody sleeps.',
                    },
                    img: 'royaume_sauriens',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Sssak guette une proie qui n’existe pas, Vieille Écaille garde le plus beau rocher au soleil et refuse d’en partager l’ombre, Ixa a cessé de muer pour garder sa peau parfaite.',
                        en: 'Sssak stalks prey that does not exist, Old Scale guards the finest sunny rock and refuses to share even its shade, Ixa has stopped molting to keep her skin perfect.',
                    },
                    img: 'royaume_sauriens_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Chacun regarde son éclat. Et personne ne voit que, dans la vase, son reflet bouge tout seul.',
                        en: 'Each one stares at their shard. And no one sees that, in the mud, their reflection moves on its own.',
                    },
                    img: 'royaume_sauriens_3',
                },
            ],
            chapters: [
                {
                    id: 'sa_sssak',
                    title: {
                        fr: 'Sssak',
                        en: 'Sssak',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sa_sssak',
                    trophy: 'tr_sa_sssak',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sssak chasse depuis une semaine la proie que son éclat lui montre dans les roseaux. Il vise son propre reflet sans le savoir. Pendant sa traque, les siens ont faim et les nids restent sans défense.',
                                en: 'Sssak has hunted the prey his shard shows him in the reeds for a week. He aims at his own reflection without knowing it. While he hunts, his people go hungry and the nests lie undefended.',
                            },
                            img: 'scene_sa_sssak',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Sssilence. Je suis à l’affût depuis trois jours, et la proie, c’est toi.',
                            en: 'Sssilence. I’ve been lying in wait for three days, and you are the prey.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Mes fléchettes sont empoisonnées. Bientôt, tu ne sentiras plus tes jambes.',
                            en: 'My darts are poisoned. Soon you won’t feel your legs.',
                        },
                    },
                    win: {
                        who: 'sa_sssak',
                        text: {
                            fr: 'Je chassais mon propre reflet… Et pendant ce temps, les miens avaient faim.',
                            en: 'I was hunting my own reflection… And meanwhile, my people were starving.',
                        },
                    },
                    lose: {
                        who: 'sa_sssak',
                        text: {
                            fr: 'Proie capturée.',
                            en: 'Prey caught.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Sssak est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Sssak cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Sssak’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Sssak blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_sa_sssak',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'En suivant la lumière de l’éclat, Sssak a pisté quelque chose : chaque reflet du marais pointe vers le même endroit, tout au bout du monde. « Un chasseur reconnaît une piste, dit-il. Celle-ci mène à quelqu’un qui nous regarde. »',
                                en: 'Following the shard’s light, Sssak has tracked something: every reflection in the marsh points to the same spot, at the very edge of the world. “A hunter knows a trail,” he says. “This one leads to someone who is watching us.”',
                            },
                            img: 'indice_sa_sssak',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sssak range ses fléchettes et mange enfin un vrai poisson. Les petits sauriens reviennent dans les roseaux, encore craintifs.',
                                en: 'Sssak puts away his darts and finally eats a real fish. The little Saurians return to the reeds, still afraid.',
                            },
                            img: 'chap_sa_sssak_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sssak trace dans la vase la piste des reflets : des centaines de lignes brillantes, qui se rejoignent toutes bien au-delà de l’horizon.',
                                en: 'Sssak traces the trail of reflections in the mud: hundreds of shining lines, all meeting far beyond the horizon.',
                            },
                            img: 'chap_sa_sssak_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.19,
                        y: 0.8,
                    },
                    posTall: {
                        x: 0.3,
                        y: 0.85,
                    },
                },
                {
                    id: 'sa_vieille_ecaille',
                    title: {
                        fr: 'Vieille Écaille',
                        en: 'Old Scale',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sa_vieille_ecaille',
                    trophy: 'tr_sa_vieille_ecaille',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Vieille Écaille garde le plus beau rocher du marais. Son éclat le chauffe comme un soleil qui ne se couche jamais. Elle ne laisse plus personne s’y réchauffer, et les petits sauriens meurent de froid à l’ombre. Quand Vieille Écaille lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Old Scale guards the finest rock in the marsh. Her shard warms it like a sun that never sets. She no longer lets anyone warm up on it, and the little saurians are dying of cold in the shade. When Old Scale looks up at you, a silver gleam passes through her eyes. The same as in your last opponent.',
                            },
                            img: 'scene_sa_vieille_ecaille',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Ce soleil est à moi. Approche, et je te réduirai en cendres.',
                            en: 'This sun is mine. Come closer, and I will reduce you to ashes.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Ma pierre ne cédera pas. Les autres peuvent mourir dans l’ombre.',
                            en: 'My rock will not yield. The others can die in the shade.',
                        },
                    },
                    win: {
                        who: 'sa_vieille_ecaille',
                        text: {
                            fr: 'J’ai laissé les petits mourir de froid pour un faux soleil…',
                            en: 'I let the little ones die of cold for a false sun…',
                        },
                    },
                    lose: {
                        who: 'sa_vieille_ecaille',
                        text: {
                            fr: 'Voilà. Ma pierre restera chaude après ta mort.',
                            en: 'There. My rock outlasts your life.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Vieille Écaille est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Vieille Écaille cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Old Scale’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Old Scale blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_sa_vieille_ecaille',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le rocher refroidit d’un coup. « L’éclat ne chauffait pas, murmure Vieille Écaille. Il buvait ma chaleur, et celle de tous les autres. Ces morceaux de verre ont faim. »',
                                en: 'The rock cools all at once. “The shard wasn’t warming me,” murmurs Old Scale. “It was drinking my warmth, and everyone else’s. These pieces of glass are hungry.”',
                            },
                            img: 'indice_sa_vieille_ecaille',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le rocher chaud est de nouveau à tout le monde. Les petits sauriens s’y serrent les uns contre les autres. Vieille Écaille veille sur eux, mais certains sont déjà morts de froid.',
                                en: 'The warm rock belongs to everyone again. The little saurians huddle together on it. Old Scale watches over them, but some have already died of cold.',
                            },
                            img: 'chap_sa_vieille_ecaille_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le soleil se couche. Vieille Écaille reste avec les petits : certains ne passeront peut-être pas la nuit.',
                                en: 'The sun sets. Old Scale stays with the little ones: some may not survive the night.',
                            },
                            img: 'chap_sa_vieille_ecaille_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.52,
                        y: 0.6,
                    },
                    posTall: {
                        x: 0.68,
                        y: 0.55,
                    },
                },
                {
                    id: 'sa_ixa',
                    title: {
                        fr: 'Ixa',
                        en: 'Ixa',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'sa_ixa',
                    trophy: 'tr_sa_ixa',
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
                                fr: 'Ixa refuse de muer depuis qu’elle s’est vue dans son éclat avec une peau parfaite. Sa vieille peau se craquelle, elle a des plaies partout, et son village n’a plus de chamane. Quand Ixa lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Ixa has refused to molt since she saw herself in her shard with perfect skin. Her old skin is cracking, she has sores everywhere, and her village no longer has a shaman. When Ixa looks up at you, a silver gleam passes through her eyes. The same as in your last opponent.',
                            },
                            img: 'scene_sa_ixa',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Je ne muerai plus. Cette peau me protège ; tu mourras avant de la toucher.',
                            en: 'I will molt no more. This skin protects me; you will die before touching it.',
                        },
                        replies: {
                            fees: {
                                fr: 'Cet éclat te rend mauvais. Je vais le briser.',
                                en: 'That shard is making you wicked. I’m going to break it.',
                            },
                            sauriens: {
                                fr: 'Ton éclat te ment. Je vais le brissser.',
                                en: 'Your shard is lying to you. I’m going to break it.',
                            },
                            pirates: {
                                fr: 'Cet éclat te rend fou. Mon sabre va le briser !',
                                en: 'That shard is driving you mad. My sabre will break it!',
                            },
                            dragons: {
                                fr: 'Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.',
                                en: 'That shard is lying to you. My dragon will melt it in a single breath.',
                            },
                            humains: {
                                fr: 'Cet éclat te ment, et seul un duel peut le briser. Pardonne-moi.',
                                en: 'That shard is lying to you, and only a duel can break it. Forgive me.',
                            },
                            orcs: {
                                fr: 'Tu as trop regardé ce miroir. Je vais le briser, même si tu tombes avec lui.',
                                en: 'You’ve stared into that mirror too long. I’ll break it, even if you fall with it.',
                            },
                            squelettes: {
                                fr: '…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)',
                                en: '…Clack. (The bones tap the shard at your neck and shake their skulls.)',
                            },
                            elfes: {
                                fr: 'Cet éclat te ment. Mes flèches vont le briser.',
                                en: 'That shard is lying to you. My arrows will break it.',
                            },
                            nains: {
                                fr: 'Ce miroir fait de toi son esclave. Mon marteau va le briser !',
                                en: 'That mirror has made you its slave. My hammer will break it!',
                            },
                            demons: {
                                fr: 'Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.',
                                en: 'A shard round your neck? I’ll melt it. And you a little with it.',
                            },
                        },
                        back: {
                            fr: 'Ma peau résistera à tes coups. La tienne ne résistera pas au venin.',
                            en: 'My skin will withstand your blows. Yours will not withstand the venom.',
                        },
                    },
                    win: {
                        who: 'sa_ixa',
                        text: {
                            fr: 'Ma peau se détache enfin… Je l’ai gardée par peur, jusqu’à presque étouffer dessous.',
                            en: 'My skin comes away at last… I kept it out of fear, until it nearly suffocated me.',
                        },
                    },
                    lose: {
                        who: 'sa_ixa',
                        text: {
                            fr: 'Ma peau tiendra. Toi, tu vas mourir dans ce marais.',
                            en: 'My skin will hold. You will die in this marsh.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur d’Ixa est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.',
                                en: 'Ixa’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.',
                            },
                            img: 'eveil_sa_ixa',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.',
                                en: 'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.',
                            },
                            img: 'histoire_secret',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'La vieille peau tombe, et Ixa y trouve un petit éclat collé. « Ce n’est pas du verre ordinaire, dit-elle. Ce sont les morceaux de quelqu’un. Quelqu’un qui veut tout garder et ne jamais rien changer. »',
                                en: 'The old skin falls away, and Ixa finds a small shard stuck to it. “This isn’t ordinary glass,” she says. “These are pieces of someone. Someone who wants to keep everything and never change anything.”',
                            },
                            img: 'indice_sa_ixa',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Ixa mue enfin, au milieu du village. Sa peau immense et transparente tombe ; les enfants regardent les plaies qu’elle cachait.',
                                en: 'Ixa finally molts in the village. Her immense, transparent skin falls away; the children see the wounds it concealed.',
                            },
                            img: 'chap_sa_ixa_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans la peau abandonnée, Ixa trouve un fil d’argent qui monte vers le ciel, tendu vers quelque chose de très loin.',
                                en: 'In the shed skin, Ixa finds a silver thread rising toward the sky, stretched toward something very far away.',
                            },
                            img: 'chap_sa_ixa_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.86,
                        y: 0.32,
                    },
                    posTall: {
                        x: 0.33,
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
                        fr: 'Les trois héros du royaume des Sauriens sont libres.',
                        en: 'The three heroes of the Saurians kingdom are free.',
                    },
                    img: 'libre_sauriens',
                },
            ],
        },
        {
            id: 'pirates',
            faction: 'pirates',
            title: {
                fr: 'Tout, et plus encore',
                en: 'Everything, and More',
            },
            map: 'carte_pirates',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Les Pirates n’ont ni foi ni loi, mais ils partageaient le butin. Depuis qu’un éclat est tombé dans la rade, chaque capitaine veut tout, et plus encore.',
                        en: 'The Pirates have neither faith nor law, but they used to share the loot. Since a shard fell into the harbour, every captain wants everything, and more.',
                    },
                    img: 'royaume_pirates',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Barbe-Grise rêve d’un galion d’or, Anne la Rouge de tous les coffres du monde, et le Borgne voit enfin des deux yeux… mais il tire sur tout ce qu’il voit.',
                        en: 'Graybeard dreams of a golden galleon, Red Anne of all the chests in the world, and One-Eye finally sees with both eyes… but he shoots at everything he sees.',
                    },
                    img: 'royaume_pirates_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Même les mouettes ont quitté le port.',
                        en: 'Even the gulls have left the harbour.',
                    },
                    img: 'royaume_pirates_3',
                },
            ],
            chapters: [
                {
                    id: 'pi_barbe_grise',
                    title: {
                        fr: 'Capitaine Barbe-Grise',
                        en: 'Captain Graybeard',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'pi_barbe_grise',
                    trophy: 'tr_pi_barbe_grise',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Barbe-Grise voit dans son éclat son galion plaqué d’or, cent vaisseaux derrière lui, et le monde qui lui fait la révérence. Dans la réalité, son rafiot prend l’eau et son équipage a faim.',
                                en: 'In his shard, Graybeard sees his gold-plated galleon, a hundred ships behind him, and the world bowing. In reality, his tub leaks and his crew is hungry.',
                            },
                            img: 'scene_pi_barbe_grise',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'À l’abordage ! Mon galion d’or réclame ta cargaison et le sang de ton équipage.',
                            en: 'Board her! My golden galleon demands your cargo and your crew’s blood.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Hissez les voiles ! Aucun témoin ne doit quitter ces eaux.',
                            en: 'Hoist the sails! No witness leaves these waters alive.',
                        },
                    },
                    win: {
                        who: 'pi_barbe_grise',
                        text: {
                            fr: 'Mon galion d’or… Un rafiot, un miroir à la proue. Mes hommes ont eu faim pendant que je rêvais.',
                            en: 'My golden galleon… A leaking hull, a mirror at the prow. My men starved while I dreamed.',
                        },
                    },
                    lose: {
                        who: 'pi_barbe_grise',
                        text: {
                            fr: 'Une prise de plus. Que la mer garde les morts ; nous garderons leur cargaison.',
                            en: 'Another prize. Let the sea keep the dead; we will keep their cargo.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Capitaine Barbe-Grise est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Capitaine Barbe-Grise cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Captain Graybeard’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Captain Graybeard blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_pi_barbe_grise',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Barbe-Grise retourne l’éclat : une carte marine y est gravée, avec une île en forme de cadre. « Une île du Miroir, dit-il. Un endroit qui n’était sur aucune de mes cartes. »',
                                en: 'Graybeard turns the shard over: a sea chart is etched on it, with an island shaped like a frame. “A Mirror Isle,” he says. “A place that was on none of my charts.”',
                            },
                            img: 'indice_pi_barbe_grise',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Barbe-Grise jette l’éclat par-dessus bord. Il voit enfin la vérité : son navire est abîmé et ses hommes ont faim. Il les ramène au port.',
                                en: 'Greybeard throws the shard overboard. At last he sees the truth: his ship is battered and his men are hungry. He brings them back to port.',
                            },
                            img: 'chap_pi_barbe_grise_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans la cabine, la carte aux mille îles est dépliée sur la table. Une seule est dessinée en cadre vide, au milieu des flots.',
                                en: 'In the cabin, the chart of a thousand islands is unfolded on the table. One alone is drawn as an empty frame, amid the waves.',
                            },
                            img: 'chap_pi_barbe_grise_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.17,
                        y: 0.78,
                    },
                    posTall: {
                        x: 0.6,
                        y: 0.86,
                    },
                },
                {
                    id: 'pi_anne',
                    title: {
                        fr: 'Anne la Rouge',
                        en: 'Red Anne',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'pi_anne',
                    trophy: 'tr_pi_anne',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Anne la Rouge a pillé quatre navires pour remplir un coffre que son éclat lui montre sans fond. Elle a trahi son équipage pour garder le butin ; les survivants la craignent autant que leurs ennemis. Quand Anne la Rouge lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Red Anne has plundered four ships to fill a chest her shard shows her as bottomless. She betrayed her crew to keep the loot; the survivors fear her as much as their enemies. When Red Anne looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_pi_anne',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Ta bourse, ta couronne, tes cartes. Je prendrai tout ; ta vie ne vaut pas une pièce.',
                            en: 'Your purse, your crown, your cards. I will take them all; your life is worth no coin.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Une carte de moins dans ta main. Tu n’as encore rien vu de ce que je peux prendre.',
                            en: 'One fewer card in your hand. You have yet to see what else I can take.',
                        },
                    },
                    win: {
                        who: 'pi_anne',
                        text: {
                            fr: 'L’éclat promettait un trésor sans fin… J’ai trahi mon équipage pour le poursuivre.',
                            en: 'The shard promised endless treasure… I betrayed my crew to pursue it.',
                        },
                    },
                    lose: {
                        who: 'pi_anne',
                        text: {
                            fr: 'Ton butin est à moi. Toi, tu finis à la mer.',
                            en: 'Your loot is mine. You end up in the sea.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur d’Anne la Rouge est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Anne la Rouge cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Red Anne’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Red Anne blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_pi_anne',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans son registre, Anne a noté tous les éclats qu’elle a vus passer : douze lignes, et sur chacune la même note, d’une écriture élégante : « à rassembler ». « De qui est cette écriture ? » demande-t-elle.',
                                en: 'In her ledger, Anne wrote down every shard she saw go by: twelve lines, and on each the same note, in elegant handwriting: “to be gathered”. “Whose handwriting is this?” she asks.',
                            },
                            img: 'indice_pi_anne',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Anne rend le butin aux marchands. Elle n’a presque plus d’or, et ses amis ne lui font plus confiance.',
                                en: 'Anne gives the loot back to the merchants. She has almost no gold left, and her friends no longer trust her.',
                            },
                            img: 'chap_pi_anne_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Elle te donne son registre : « Cherche la même écriture sur l’île au cadre. Celui qui a écrit ça ne vole rien lui-même. Il attend qu’on lui apporte tout. »',
                                en: 'She gives you her ledger: “Look for the same handwriting on the frame island. Whoever wrote this never steals anything himself. He waits for everything to be brought to him.”',
                            },
                            img: 'chap_pi_anne_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.49,
                        y: 0.55,
                    },
                    posTall: {
                        x: 0.66,
                        y: 0.43,
                    },
                },
                {
                    id: 'pi_borgne',
                    title: {
                        fr: 'Le Borgne',
                        en: 'One-Eye',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'pi_borgne',
                    trophy: 'tr_pi_borgne',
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
                                fr: 'Le Borgne a coincé un éclat dans son bandeau : il croit voir de ses deux yeux. Il tire sur les ombres que lui montre le verre ; des marins sont morts sous ses boulets, et son équipage tremble. Quand Le Borgne lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'One-Eye has wedged a shard into his eyepatch: he believes he sees with both eyes. He fires at the shadows the glass shows him; sailors have died beneath his cannonballs, and his crew trembles. When One-Eye looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_pi_borgne',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Je vois tout, désormais ! Mon éclat m’a rendu mon œil, et tu ne peux plus te cacher.',
                            en: 'I see everything now! My shard restored my eye, and you cannot hide from me.',
                        },
                        replies: {
                            fees: {
                                fr: 'Cet éclat te rend mauvais. Je vais le briser.',
                                en: 'That shard is making you wicked. I’m going to break it.',
                            },
                            sauriens: {
                                fr: 'Ton éclat te ment. Je vais le brissser.',
                                en: 'Your shard is lying to you. I’m going to break it.',
                            },
                            pirates: {
                                fr: 'Cet éclat te rend fou. Mon sabre va le briser !',
                                en: 'That shard is driving you mad. My sabre will break it!',
                            },
                            dragons: {
                                fr: 'Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.',
                                en: 'That shard is lying to you. My dragon will melt it in a single breath.',
                            },
                            humains: {
                                fr: 'Cet éclat te ment, et seul un duel peut le briser. Pardonne-moi.',
                                en: 'That shard is lying to you, and only a duel can break it. Forgive me.',
                            },
                            orcs: {
                                fr: 'Tu as trop regardé ce miroir. Je vais le briser, même si tu tombes avec lui.',
                                en: 'You’ve stared into that mirror too long. I’ll break it, even if you fall with it.',
                            },
                            squelettes: {
                                fr: '…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)',
                                en: '…Clack. (The bones tap the shard at your neck and shake their skulls.)',
                            },
                            elfes: {
                                fr: 'Cet éclat te ment. Mes flèches vont le briser.',
                                en: 'That shard is lying to you. My arrows will break it.',
                            },
                            nains: {
                                fr: 'Ce miroir fait de toi son esclave. Mon marteau va le briser !',
                                en: 'That mirror has made you its slave. My hammer will break it!',
                            },
                            demons: {
                                fr: 'Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.',
                                en: 'A shard round your neck? I’ll melt it. And you a little with it.',
                            },
                        },
                        back: {
                            fr: 'Feu à volonté ! Que rien ne survive à portée de mes canons.',
                            en: 'Fire at will! Let nothing survive within reach of my guns.',
                        },
                    },
                    win: {
                        who: 'pi_borgne',
                        text: {
                            fr: 'Mon deuxième œil… Un morceau de verre. J’ai tiré sur des ombres et frappé des vivants.',
                            en: 'My second eye… A piece of glass. I fired at shadows and struck the living.',
                        },
                    },
                    lose: {
                        who: 'pi_borgne',
                        text: {
                            fr: 'En plein cœur.',
                            en: 'Right in the heart.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur du Borgne est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.',
                                en: 'One-Eye’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.',
                            },
                            img: 'eveil_pi_borgne',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.',
                                en: 'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.',
                            },
                            img: 'histoire_secret',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Borgne retire l’éclat et regarde à travers : derrière chaque reflet, une silhouette de verre brisé l’observe en silence. « Je ne suis pas fou, jure-t-il. Elle me regardait de l’intérieur. »',
                                en: 'One-Eye takes out the shard and looks through it: behind each reflection, a silhouette of broken glass watches in silence. “I’m not mad,” he swears. “It was watching me from the inside.”',
                            },
                            img: 'indice_pi_borgne',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Borgne fait taire ses canons. Devant les tombes de ses victimes, il comprend que l’éclat lui a fait tirer sur des innocents.',
                                en: 'One-Eye silences his cannons. Before the graves of his victims, he understands that the shard made him shoot innocent people.',
                            },
                            img: 'chap_pi_borgne_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Au bord de la falaise, il pointe sa longue-vue vers l’horizon : très loin, un éclat plus grand que les autres brille comme une étoile en plein jour.',
                                en: 'On the cliff edge, he points his spyglass at the horizon: very far away, a shard bigger than the others shines like a star in broad daylight.',
                            },
                            img: 'chap_pi_borgne_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.87,
                        y: 0.3,
                    },
                    posTall: {
                        x: 0.3,
                        y: 0.2,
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
                        fr: 'Les trois héros du royaume des Pirates sont libres.',
                        en: 'The three heroes of the Pirates kingdom are free.',
                    },
                    img: 'libre_pirates',
                },
            ],
        },
        {
            id: 'dragons',
            faction: 'dragons',
            title: {
                fr: 'La montagne qui gronde',
                en: 'The Rumbling Mountain',
            },
            map: 'carte_dragons',
            arrival: [
                {
                    who: 'narrateur',
                    text: {
                        fr: 'La montagne des Dragons gronde depuis que l’éclat est tombé dans sa plus haute cheminée. Les nids se taisent et les exilés cherchent refuge dans la neige.',
                        en: 'The Dragon mountain has rumbled since the shard fell into its highest chimney. The nests are silent and the exiles seek shelter in the snow.',
                    },
                    img: 'royaume_dragons',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Cendrine couve un œuf qui n’éclôt jamais, Gruk empile un trésor qui ne suffit jamais, et Vorlag Cœur-de-braise veut être le dernier dragon, le seul, le plus grand.',
                        en: 'Cendrine broods an egg that never hatches, Gruk piles up a treasure that is never enough, and Vorlag Emberheart wants to be the last dragon, the only one, the greatest.',
                    },
                    img: 'royaume_dragons_2',
                },
                {
                    who: 'narrateur',
                    text: {
                        fr: 'Dans la montagne, tout le monde veut quelque chose. Et personne ne se demande qui a fait tomber le miroir.',
                        en: 'On the mountain, everyone wants something. And no one wonders who made the mirror fall.',
                    },
                    img: 'royaume_dragons_3',
                },
            ],
            chapters: [
                {
                    id: 'dr_cendrine',
                    title: {
                        fr: 'Cendrine',
                        en: 'Cendrine',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'dr_cendrine',
                    trophy: 'tr_dr_cendrine',
                    heart: 10,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Cendrine veille sur un œuf depuis un mois : dans son éclat, il donne naissance à un dragon immense. Elle ne quitte plus le nid ; ailleurs, les autres œufs refroidissent faute de soins.',
                                en: 'Cendrine has watched over an egg for a month: in her shard, it gives birth to an immense dragon. She no longer leaves the nest; elsewhere, the other eggs grow cold for lack of care.',
                            },
                            img: 'scene_dr_cendrine',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Il dort encore. Approche de ma couvée, et mon souffle te réduira en cendres.',
                            en: 'He still sleeps. Come near my brood and my breath will burn you to ash.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Mon petit grandira, l’éclat me l’a promis. Personne ne me le prendra.',
                            en: 'My little one will grow up, the shard promised me. No one will take him from me.',
                        },
                    },
                    win: {
                        who: 'dr_cendrine',
                        text: {
                            fr: 'L’œuf dans l’éclat ne s’ouvrait jamais. Le vrai respire encore… J’ai failli le perdre.',
                            en: 'The egg in the shard never opened. The real one still breathes… I nearly lost it.',
                        },
                    },
                    lose: {
                        who: 'dr_cendrine',
                        text: {
                            fr: 'Ma couvée vivra. Toi, tu ne verras pas son premier vol.',
                            en: 'My brood will live. You will not see its first flight.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Cendrine est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Cendrine cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Cendrine’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Cendrine blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_dr_cendrine',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'L’œuf frémit. En le soulevant, Cendrine trouve un éclat de verre minuscule collé à la coquille. « Il y en a douze, dit Cendrine, comme les douze pointes d’une couronne. Quelqu’un attend de les assembler. »',
                                en: 'The egg stirs. Lifting it, Cendrine finds a tiny shard of glass stuck to the shell. “There are twelve,” says Cendrine, “like the twelve points of a crown. Someone is waiting to put them together.”',
                            },
                            img: 'indice_dr_cendrine',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Dans le nid, l’œuf demeure fermé. Cendrine le serre contre elle, les yeux pleins de larmes : elle a failli le perdre.',
                                en: 'In the nest, the egg remains closed. Cendrine holds it close, her eyes full of tears: she nearly lost it.',
                            },
                            img: 'chap_dr_cendrine_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Cendrine éloigne l’éclat du nid : « Je me souviendrai toujours de ce que le reflet nous a pris. »',
                                en: 'Cendrine takes the shard away from the nest: “I will always remember what the reflection took from us.”',
                            },
                            img: 'chap_dr_cendrine_2',
                        },
                    ],
                    reward: {
                        packs: 1,
                    },
                    pos: {
                        x: 0.2,
                        y: 0.82,
                    },
                    posTall: {
                        x: 0.44,
                        y: 0.8,
                    },
                },
                {
                    id: 'dr_gruk',
                    title: {
                        fr: 'Gruk le Rusé',
                        en: 'Gruk the Sly',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'dr_gruk',
                    trophy: 'tr_dr_gruk',
                    heart: 15,
                    before: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Gruk le Rusé a empilé de l’or jusqu’au plafond, puis il a regardé son éclat : il y a vu une montagne d’or encore plus grande. Maintenant, il dépouille ses propres sujets, même ceux qui meurent de faim. Quand Gruk le Rusé lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Gruk the Sly has piled gold up to the ceiling, then looked into his shard: he saw an even bigger mountain of gold. Now he strips his own subjects of their possessions, even those who are starving. When Gruk the Sly looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_dr_gruk',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Ce trésor est à moi. Le tien aussi, si tu tiens à garder la vie.',
                            en: 'This treasure is mine. Yours too, if you value your life.',
                        },
                        replies: {
                            fees: {
                                fr: 'Tu ne m’endormiras pas. En garde !',
                                en: 'You won’t put me to sleep. En garde!',
                            },
                            sauriens: {
                                fr: 'Sssi tu veux te battre, je suis prêt.',
                                en: 'If you want to fight, I’m ready.',
                            },
                            pirates: {
                                fr: 'Hissez le pavillon, les gars ! Celui-là, on le pille jusqu’aux bottes !',
                                en: 'Raise the flag, lads! We’ll plunder this one down to the boots!',
                            },
                            dragons: {
                                fr: 'Un seul de mes dragons suffira. Je n’amènerai pas les autres.',
                                en: 'One of my dragons will be enough. I won’t bring the others.',
                            },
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
                        },
                        back: {
                            fr: 'Un kobold sans or ne commande à personne. Je prendrai le tien.',
                            en: 'A kobold without gold commands no one. I will take yours.',
                        },
                    },
                    win: {
                        who: 'dr_gruk',
                        text: {
                            fr: 'Une montagne d’or dans le miroir… et dehors, mes sujets affamés. J’ai tout pris pour un tas d’or.',
                            en: 'A mountain of gold in the mirror… and outside, my starving subjects. I took everything for a heap of gold.',
                        },
                    },
                    lose: {
                        who: 'dr_gruk',
                        text: {
                            fr: 'Compte tes pièces. Elles paieront ta propre tombe.',
                            en: 'Your coins will pay for your own grave.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Gruk le Rusé est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. Gruk le Rusé cligne des yeux, comme au sortir d’un long rêve.',
                                en: 'Gruk the Sly’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. Gruk the Sly blinks, as if waking from a long dream.',
                            },
                            img: 'eveil_dr_gruk',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Gruk consulte sa liste, l’air sombre : « Douze éclats, douze héros. La silhouette dans le verre se nourrit de nos envies. Elle compte sur nous pour nous battre entre nous. »',
                                en: 'Gruk checks his list, looking grim: “Twelve shards, twelve heroes. The figure in the glass feeds on what we want. It is counting on us to fight each other.”',
                            },
                            img: 'indice_dr_gruk',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Gruk ouvre ses coffres et rend des pièces à ses sujets. Ils les prennent sans le remercier : l’or ne rendra pas les jours de faim.',
                                en: 'Gruk opens his chests and returns coins to his subjects. They take them without thanks: gold cannot restore the days they went hungry.',
                            },
                            img: 'chap_dr_gruk_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Sur la porte du trésor, Gruk accroche une pancarte : « Une pièce par kobold. » Les kobolds font la queue, mais ils le surveillent.',
                                en: 'On the treasure door, Gruk hangs a sign: “One coin per kobold.” The kobolds line up, but they keep an eye on him.',
                            },
                            img: 'chap_dr_gruk_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.52,
                        y: 0.6,
                    },
                    posTall: {
                        x: 0.72,
                        y: 0.55,
                    },
                },
                {
                    id: 'dr_vorlag',
                    title: {
                        fr: 'Vorlag Cœur-de-braise',
                        en: 'Vorlag Emberheart',
                    },
                    pitch: {
                        fr: '',
                        en: '',
                    },
                    tale: {
                        fr: '',
                        en: '',
                    },
                    foe: 'dr_vorlag',
                    trophy: 'tr_dr_vorlag',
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
                                fr: 'Vorlag Cœur-de-braise se croit le dernier vrai dragon : son éclat le lui répète chaque matin. Il a chassé les siens du sommet. Seul sur son rocher, il regarde les feux de leurs refuges s’éteindre dans la neige. Quand Vorlag Cœur-de-braise lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.',
                                en: 'Vorlag Emberheart believes he is the last true dragon: his shard tells him so every morning. He has driven his kin from the summit. Alone on his rock, he watches the fires of their shelters die in the snow. When Vorlag Emberheart looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.',
                            },
                            img: 'scene_dr_vorlag',
                        },
                    ],
                    taunt: {
                        open: {
                            fr: 'Un seul souffle suffira. Je suis le dernier vrai dragon, et ce miroir me le répète chaque jour.',
                            en: 'One breath will do. I am the last true dragon, and this mirror tells me so every day.',
                        },
                        replies: {
                            fees: {
                                fr: 'Cet éclat te rend mauvais. Je vais le briser.',
                                en: 'That shard is making you wicked. I’m going to break it.',
                            },
                            sauriens: {
                                fr: 'Ton éclat te ment. Je vais le brissser.',
                                en: 'Your shard is lying to you. I’m going to break it.',
                            },
                            pirates: {
                                fr: 'Cet éclat te rend fou. Mon sabre va le briser !',
                                en: 'That shard is driving you mad. My sabre will break it!',
                            },
                            dragons: {
                                fr: 'Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.',
                                en: 'That shard is lying to you. My dragon will melt it in a single breath.',
                            },
                            humains: {
                                fr: 'Cet éclat te ment, et seul un duel peut le briser. Pardonne-moi.',
                                en: 'That shard is lying to you, and only a duel can break it. Forgive me.',
                            },
                            orcs: {
                                fr: 'Tu as trop regardé ce miroir. Je vais le briser, même si tu tombes avec lui.',
                                en: 'You’ve stared into that mirror too long. I’ll break it, even if you fall with it.',
                            },
                            squelettes: {
                                fr: '…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)',
                                en: '…Clack. (The bones tap the shard at your neck and shake their skulls.)',
                            },
                            elfes: {
                                fr: 'Cet éclat te ment. Mes flèches vont le briser.',
                                en: 'That shard is lying to you. My arrows will break it.',
                            },
                            nains: {
                                fr: 'Ce miroir fait de toi son esclave. Mon marteau va le briser !',
                                en: 'That mirror has made you its slave. My hammer will break it!',
                            },
                            demons: {
                                fr: 'Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.',
                                en: 'A shard round your neck? I’ll melt it. And you a little with it.',
                            },
                        },
                        back: {
                            fr: 'Ne me sous-estime pas, petite chose. Même mon écaille la plus usée vaut ton royaume.',
                            en: 'Don’t underestimate me, little thing. Even my most worn scale is worth your kingdom.',
                        },
                    },
                    win: {
                        who: 'dr_vorlag',
                        text: {
                            fr: 'Je voulais être le seul… J’ai chassé les miens, et je suis resté seul.',
                            en: 'I wanted to be the only one… I drove my kin away, and I was left alone.',
                        },
                    },
                    lose: {
                        who: 'dr_vorlag',
                        text: {
                            fr: 'Voilà pourquoi je suis le plus grand. Retiens la leçon.',
                            en: 'That’s why I’m the greatest. Remember the lesson.',
                        },
                    },
                    after: [
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Le Cœur de Vorlag Cœur-de-braise est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.',
                                en: 'Vorlag Emberheart’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.',
                            },
                            img: 'eveil_dr_vorlag',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.',
                                en: 'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.',
                            },
                            img: 'histoire_secret',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Libéré, Vorlag grogne doucement : « Ce n’est pas l’Éclipse qui nous a envoyé les éclats. C’est son reflet, ce qui reste d’elle. Il se nourrit de nos envies. Et il t’attend, au bout des douze. »',
                                en: 'Freed, Vorlag growls softly: “It wasn’t the Eclipse that sent us the shards. It was its reflection, what is left of it. It feeds on what we want. And it is waiting for you, after the twelve.”',
                            },
                            img: 'indice_dr_vorlag',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Les dragons exilés reviennent au sommet, l’un après l’autre. Vorlag leur fait place sur son rocher : « Je ne peux effacer ce que je vous ai fait. »',
                                en: 'The exiled dragons return to the summit, one after another. Vorlag makes room on his rock: “I cannot undo what I did to you.”',
                            },
                            img: 'chap_dr_vorlag_1',
                        },
                        {
                            who: 'narrateur',
                            text: {
                                fr: 'Très loin, au-delà de douze sommets, une lumière d’argent brille en haut d’une tour que personne n’a jamais vue.',
                                en: 'Far away, beyond twelve peaks, a silver light shines at the top of a tower no one has ever seen.',
                            },
                            img: 'chap_dr_vorlag_2',
                        },
                    ],
                    reward: {
                        packs: 2,
                    },
                    pos: {
                        x: 0.84,
                        y: 0.35,
                    },
                    posTall: {
                        x: 0.35,
                        y: 0.29,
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
                        fr: 'Les trois héros du royaume des Dragons sont libres.',
                        en: 'The three heroes of the Dragons kingdom are free.',
                    },
                    img: 'libre_dragons',
                },
            ],
        },
    ],
    reveal: [
        {
            who: 'narrateur',
            text: {
                fr: 'Dans tout le pays, plus un seul éclat ne brille… sauf un reflet, tout là-bas, plus grand que les autres. Le douzième éclat se fend et s’envole, comme les onze autres, vers le même point. Dans un grand cadre vide, une silhouette faite de verre brisé se lève. Elle n’a pas de bouche, mais on sent qu’elle sourit.',
                en: 'Across the land, not a single shard shines anymore… except one reflection, far away, bigger than the others. The twelfth shard cracks and flies off, like the eleven others, toward the same point. In a great empty frame, a figure made of broken glass stands up. It has no mouth, but you can feel it smiling.',
            },
            img: 'histoire_reflet',
        },
        {
            who: 'x_reflet',
            text: {
                fr: 'Douze désirs, douze éclats… Tu as fait mon travail : tu les as rassemblés, et chaque duel m’a rendu plus fort.',
                en: 'Twelve desires, twelve shards… You did my work: you gathered them, and each duel made me stronger.',
            },
        },
        {
            who: 'x_reflet',
            text: {
                fr: 'Je suis ce que l’Éclipse a laissé derrière elle : son reflet. Sans corps ni nom, je me nourris de ce que chacun désire. Il me manquait seulement de quoi redevenir entière.',
                en: 'I am what the Eclipse left behind: her reflection. With no body and no name, I feed on what everyone desires. All I lacked was a way to become whole again.',
            },
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Le Reflet de l’Éclipse t’attend. Il mêle les cartes des quatre peuples lointains… et dans ses éclats, tu te vois, toi, en plus sombre.',
                en: 'The Eclipse’s Reflection awaits. It mixes the cards of the four distant peoples… and in its shards, you see yourself, only darker.',
            },
            img: 'histoire_salle',
        },
    ],
    finale: [
        {
            id: 'x_reflet',
            title: {
                fr: 'Le Reflet de l’Éclipse',
                en: 'The Eclipse’s Reflection',
            },
            pitch: {
                fr: '',
                en: '',
            },
            tale: {
                fr: '',
                en: '',
            },
            foe: 'x_reflet',
            trophy: 'tr_x_reflet',
            heart: 15,
            mana: 1,
            note: {
                fr: 'cartes des quatre peuples lointains',
                en: 'cards of the four distant peoples',
            },
            before: [],
            taunt: {
                open: {
                    fr: 'Douze éclats… Merci : tu m’as rapporté tous les morceaux.',
                    en: 'Twelve shards… Thank you: you brought me every piece.',
                },
                replies: {
                    fees: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    sauriens: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    pirates: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    dragons: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    humains: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    orcs: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    squelettes: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    elfes: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    nains: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                    demons: {
                        fr: 'Alors c’était toi, depuis le début. Ce soir, je te brise.',
                        en: 'So it was you, all along. Tonight, I break you.',
                    },
                },
                back: {
                    fr: 'Tu me vois ? Non. Tu te vois toi-même, en plus sombre. Voyons ce que vaut ton reflet.',
                    en: 'Do you see me? No. You see yourself, only darker. Let’s see what your reflection is worth.',
                },
            },
            win: {
                who: 'x_reflet',
                text: {
                    fr: 'Je me fissure… Sans désirs pour me nourrir, je ne suis plus qu’un reflet… et un reflet, ça se brise.',
                    en: 'I’m cracking… With no desires to feed on, I am nothing but a reflection… and reflections shatter.',
                },
            },
            lose: {
                who: 'x_reflet',
                text: {
                    fr: 'Ton reflet me nourrit. Je garderai aussi ton nom.',
                    en: 'Your reflection feeds me. I will keep your name as well.',
                },
            },
            after: [],
            reward: {
                packs: 1,
                mystery: true,
                card: 'fe_eclat_reflet',
            },
        },
    ],
    chapters: [],
    epilogue: [
        {
            who: 'narrateur',
            text: {
                fr: 'Le Reflet se brise en mille morceaux, et les douze éclats se rejoignent dans les airs. Ils forment un grand miroir sans une fissure, qui ne montre plus que la vérité.',
                en: 'The Reflection shatters into a thousand pieces, and the twelve shards join together in mid-air. They form a great mirror without a single crack, which now shows only the truth.',
            },
            img: 'histoire_verite',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Chaque héros s’y regarde : Morgane sans sa couronne, Anne sans son or, Vorlag sans son trône. Personne ne parle. Les quatre peuples rentrent chez eux, armes à la main. Ceux qui sont morts ne reviendront pas.',
                en: 'Each hero looks into it: Morgan without her crown, Anne without her gold, Vorlag without his throne. No one speaks. The four peoples go home, weapons in hand. Those who died will not come back.',
            },
            img: 'histoire_banquet',
        },
        {
            who: 'narrateur',
            text: {
                fr: 'Les éclats sont réunis, et le miroir dit la vérité. Ton nom entre dans les chroniques, avec ceux qui sont morts pendant ta quête.',
                en: 'The shards are reunited, and the mirror tells the truth. Your name enters the chronicles, alongside those who died during your quest.',
            },
            img: 'histoire_gloire',
        },
    ],
    art: {},
} satisfies CampaignDef;
