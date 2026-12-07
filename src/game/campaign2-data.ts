// Campagne 2 « Les Éclats » : tous les textes (FR/EN). Données pures, assemblées par campaign.ts.
// Histoire : l'Éclipse s'est brisée comme un miroir ; ses éclats sont tombés très loin, chez quatre peuples (Fées,
// Sauriens, Pirates, Dragons). Chaque éclat montre à celui qui le regarde ce qu'il désire le plus : les douze héros
// en sont devenus jaloux, avides, querelleurs. Boss : le Reflet de l'Éclipse, ce qu'elle a laissé derrière elle.
import { L } from '../i18n.ts';
import type { Faction } from '../types.ts';

type Say = { open: string; back: string; lose: string; win: string };
type Pg = { img: string; title: string; text: string };
type Ln = { img: string; text: string; boss?: boolean };

/** Les quatre peuples lointains, dans l'ordre de la carte. */
export const FACTIONS2: Faction[] = ['fees', 'sauriens', 'pirates', 'dragons'];

/** Pique d'ouverture, riposte, mot de fin (vaincu / vainqueur) de chaque héros adverse. */
export const LINES2: Record<string, Say> = {
    fe_morgane: {
        open: L(
            'Ne bouge pas. Cet éclat me donne une couronne ; je tuerai pour la garder.',
            'Do not move. This shard grants me a crown; I will kill to keep it.',
        ),
        back: L(
            'Ton visage me défie. Mon mauvais œil saura te faire baisser les yeux.',
            'Your face defies me. My evil eye will make you look away.',
        ),
        lose: L(
            'Mon éclat s’est fendu. Je vois enfin mon visage, et tous ceux que ma jalousie a blessés.',
            'My shard has cracked. I see my own face at last, and those my jealousy has wounded.',
        ),
        win: L(
            'Le miroir m’a choisie. Tu ne vivras pas pour le contester.',
            'The mirror chose me. You cannot dispute it.',
        ),
    },
    fe_titania: {
        open: L(
            'Tout mon royaume dormira bientôt. Ainsi, nul ne souffrira plus de la guerre.',
            'All my kingdom will soon sleep. Then none shall suffer from war again.',
        ),
        back: L(
            'Ferme les yeux. Un siècle de sommeil vaut mieux que la guerre.',
            'Close your eyes. A century of sleep is better than war.',
        ),
        lose: L(
            'Le miroir me promettait la paix… J’ai condamné les miens à un silence sans fin.',
            'The mirror promised me peace… I condemned my people to an endless silence.',
        ),
        win: L('Dors, voyageur. Nul ne viendra troubler ton repos.', 'Sleep, traveller. None shall wake you.'),
    },
    fe_pic: {
        open: L(
            'Contemple le grand Pic ! Mes mains sont vides, mais mon éclat commande à tes regards.',
            'Behold the great Pic! My hands are empty, but my shard commands every eye upon me.',
        ),
        back: L(
            'Ta meilleure créature fuit devant moi. Que tous voient enfin ma puissance !',
            'Your finest creature flees before me. Let all witness my power!',
        ),
        lose: L(
            'Plus de public, plus de voix… J’ai volé les éclats pour être aimé, et je n’ai gagné que leur peur.',
            'No audience, no voices… I stole the shards to be loved, and won only their fear.',
        ),
        win: L(
            'Regarde bien. Le dernier spectacle que tu verras est ma victoire.',
            'Look closely. The last spectacle you will see is my victory.',
        ),
    },
    sa_sssak: {
        open: L(
            'Sssilence. Je suis à l’affût depuis trois jours, et la proie, c’est toi.',
            'Sssilence. I’ve been lying in wait for three days, and you are the prey.',
        ),
        back: L(
            'Mes fléchettes portent le venin du crapaud lunaire. Il te laissera vivant assez longtemps.',
            'My darts bear moon-toad venom. It will keep you alive long enough.',
        ),
        lose: L(
            'L’éclat me montrait la plus grande proie… Mon propre reflet. Les miens ont payé ma chasse.',
            'The shard showed me the greatest prey… My own reflection. My people paid for my hunt.',
        ),
        win: L(
            'Proie capturée. Le marais se nourrira de toi avant la nuit.',
            'Prey caught. The marsh will feed on you before nightfall.',
        ),
    },
    sa_vieille_ecaille: {
        open: L(
            'Ce soleil est à moi. Approche, et je te réduirai en cendres.',
            'This sun is mine. Come closer, and I will reduce you to ashes.',
        ),
        back: L(
            'Ma pierre ne cédera pas. Les autres peuvent mourir dans l’ombre.',
            'My rock will not yield. The others can die in the shade.',
        ),
        lose: L(
            'L’éclat promettait un soleil sans fin… J’ai laissé les petits mourir de froid pour une lumière morte.',
            'The shard promised endless sun… I left the young to freeze to death for a dead light.',
        ),
        win: L('Voilà. Ma pierre restera chaude après ta mort.', 'There. My rock outlasts your life.'),
    },
    sa_ixa: {
        open: L(
            'Je ne muerai plus. Cette peau me protège ; tu mourras avant de la toucher.',
            'I will molt no more. This skin protects me; you will die before touching it.',
        ),
        back: L(
            'Ma peau résistera à tes coups. La tienne ne résistera pas au venin.',
            'My skin will withstand your blows. Yours will not withstand the venom.',
        ),
        lose: L(
            'Ma peau se détache enfin… Je l’ai gardée par peur, jusqu’à presque étouffer dessous.',
            'My skin comes away at last… I kept it out of fear, until it nearly suffocated me.',
        ),
        win: L('Ma peau tiendra. Ton sang nourrira le marais.', 'My skin will hold. Your blood will feed the marsh.'),
    },
    pi_barbe_grise: {
        open: L(
            'À l’abordage ! Mon galion d’or réclame ta cargaison et le sang de ton équipage.',
            'Board her! My golden galleon demands your cargo and your crew’s blood.',
        ),
        back: L(
            'Hissez les voiles ! Aucun témoin ne doit quitter ces eaux.',
            'Hoist the sails! No witness leaves these waters alive.',
        ),
        lose: L(
            'Mon galion d’or… Un rafiot, un miroir à la proue. Mes hommes ont eu faim pendant que je rêvais.',
            'My golden galleon… A leaking hull, a mirror at the prow. My men starved while I dreamed.',
        ),
        win: L(
            'Une prise de plus. Que la mer garde les morts ; nous garderons leur cargaison.',
            'Another prize. Let the sea keep the dead; we will keep their cargo.',
        ),
    },
    pi_anne: {
        open: L(
            'Ta bourse, ta couronne, tes cartes. Je prendrai tout ; ta vie ne vaut pas une pièce.',
            'Your purse, your crown, your cards. I will take them all; your life is worth no coin.',
        ),
        back: L(
            'Une carte de moins dans ta main. Tu n’as encore rien vu de ce que je peux prendre.',
            'One fewer card in your hand. You have yet to see what else I can take.',
        ),
        lose: L(
            'L’éclat promettait un trésor sans fin… J’ai trahi mon équipage pour le poursuivre.',
            'The shard promised endless treasure… I betrayed my crew to pursue it.',
        ),
        win: L(
            'Ton butin est à moi. La mer gardera le reste de toi.',
            'Your plunder is mine. The sea will keep what remains of you.',
        ),
    },
    pi_borgne: {
        open: L(
            'Je vois tout, désormais ! Mon éclat m’a rendu mon œil, et tu ne peux plus te cacher.',
            'I see everything now! My shard restored my eye, and you cannot hide from me.',
        ),
        back: L(
            'Feu à volonté ! Que rien ne survive à portée de mes canons.',
            'Fire at will! Let nothing survive within reach of my guns.',
        ),
        lose: L(
            'Mon deuxième œil… Un morceau de verre. J’ai tiré sur des ombres et frappé des vivants.',
            'My second eye… A piece of glass. I fired at shadows and struck the living.',
        ),
        win: L('En plein cœur. La mer gardera tes morts.', 'Through the heart. The sea will keep your dead.'),
    },
    dr_cendrine: {
        open: L(
            'Il dort encore. Approche de ma couvée, et mon souffle te réduira en cendres.',
            'He still sleeps. Come near my brood and my breath will burn you to ash.',
        ),
        back: L(
            'Mon petit grandira, l’éclat me l’a promis. Nul ne me prendra cet avenir.',
            'My little one will grow, the shard promised. No one shall take that future from me.',
        ),
        lose: L(
            'L’œuf dans l’éclat ne s’ouvrait jamais. Le vrai respire encore… J’ai failli le perdre.',
            'The egg in the shard never opened. The real one still breathes… I nearly lost it.',
        ),
        win: L(
            'Ma couvée vivra. Toi, tu ne verras pas son premier vol.',
            'My brood will live. You will not see its first flight.',
        ),
    },
    dr_gruk: {
        open: L(
            'Ce trésor est à moi. Le tien aussi, si tu tiens à garder la vie.',
            'This treasure is mine. Yours too, if you value your life.',
        ),
        back: L(
            'Un kobold sans or ne commande à personne. Je prendrai le tien.',
            'A kobold without gold commands no one. I will take yours.',
        ),
        lose: L(
            'Une montagne d’or dans le miroir… et dehors, mes sujets dépouillés. Ma couronne pèse plus que mon trésor.',
            'A mountain of gold in the mirror… outside, my subjects stripped bare. My crown weighs more than my treasure.',
        ),
        win: L('Compte tes pièces. Elles paieront ta propre tombe.', 'Your coins will pay for your own grave.'),
    },
    dr_vorlag: {
        open: L(
            'Un seul souffle suffira. Je suis le dernier vrai dragon, et ce miroir me le répète chaque jour.',
            'One breath will do. I am the last true dragon, and this mirror tells me so every day.',
        ),
        back: L(
            'Ne me sous-estime pas, petite chose. Même mon écaille la plus usée vaut ton royaume.',
            'Don’t underestimate me, little thing. Even my most worn scale is worth your kingdom.',
        ),
        lose: L(
            'Je voulais être le seul… J’ai chassé les miens et livré notre montagne à la solitude.',
            'I wanted to be the only one… I drove my kin away and left our mountain desolate.',
        ),
        win: L(
            'Voilà pourquoi je suis le plus grand. Retiens la leçon.',
            'That’s why I’m the greatest. Remember the lesson.',
        ),
    },
    x_reflet: {
        open: L(
            'Douze éclats, douze désirs… Tu m’as rapporté chaque morceau. Tu as servi ma faim.',
            'Twelve shards, twelve desires… You brought me every piece. You served my hunger.',
        ),
        back: L(
            'Tu me vois ? Non. Tu te vois toi-même, en plus sombre. Voyons ce que vaut ton reflet.',
            'Do you see me? No. You see yourself, only darker. Let’s see what your reflection is worth.',
        ),
        lose: L(
            'Je me fissure… Sans désirs pour me nourrir, je ne suis plus qu’un reflet… et un reflet, ça se brise.',
            'I’m cracking… With no desires to feed on, I am nothing but a reflection… and reflections shatter.',
        ),
        win: L(
            'Ton reflet me nourrit. Je garderai aussi ton nom.',
            'Your reflection feeds me. I will keep your name as well.',
        ),
    },
};

/** Réponse du joueur une fois l'envoûtement compris (à partir de 3 héros libérés), selon sa faction. */
export const REPLY_SPELL2: Record<Faction, string> = {
    humains: L(
        'Cet éclat à ton cou te montre ce que tu veux, pas ce qui est. Pardonne-moi : seul un duel le brisera.',
        'That shard at your neck shows what you want, not what is. Forgive me: only a duel will break it.',
    ),
    orcs: L(
        'Tu as trop longtemps fixé ce miroir. Je le briserai, même si tu dois tomber avec lui.',
        'You have stared into this mirror too long. I will break it, even if you must fall with it.',
    ),
    squelettes: L(
        '…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)',
        '…Clack. (The bones tap the shard at your neck and shake their skulls.)',
    ),
    elfes: L(
        'L’éclat à ton cou ne montre que ton désir. Mes flèches mettront fin à son emprise.',
        'The shard at your neck shows only your desire. My arrows will end its hold.',
    ),
    nains: L(
        'Ce miroir à ton cou te tient en servitude. Mon marteau brisera son emprise !',
        'That mirror around your neck holds you in bondage. My hammer will break its hold!',
    ),
    demons: L(
        'Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.',
        'A shard round your neck? I’ll melt it. And you a little with it.',
    ),
    fees: L(
        'Cet éclat souille la magie des fées. Je briserai son emprise, quel qu’en soit le prix.',
        'That shard corrupts fairy magic. I will break its hold, whatever the cost.',
    ),
    sauriens: L(
        'Ton éclat sssent le mensonge. Mon venin va le ronger.',
        'Your shard ssstinks of lies. My venom will eat through it.',
    ),
    pirates: L(
        'Cet éclat à ton cou te mène à ta perte. Mon sabre peut encore te libérer !',
        'That shard at your neck will be your ruin. My cutlass can still free you!',
    ),
    dragons: L(
        'Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.',
        'That shard is lying to you. My dragon will melt it in a single breath.',
    ),
};
export const REPLY_BOSS2 = L(
    'Alors c’était toi, depuis le début : le reflet qui a tout nourri. Ce soir, le miroir se referme.',
    'So it was you all along: the reflection that fed on it all. Tonight, the mirror closes.',
);

/** Niveaux : texte de la difficulté du boss. */
export const BOSS2_LEVEL_TEXT = L(
    'Cœur 15 · Lueur max 7 · cartes des quatre peuples lointains',
    'Heart 15 · max Glimmer 7 · cards of the four distant peoples',
);

/** Pages d'introduction (1re ouverture de la campagne, puis bouton « Histoire »). */
export const INTRO2: Pg[] = [
    {
        img: 'histoire_chute',
        title: L('L’Éclipse brisée', 'The Eclipse shattered'),
        text: L(
            'Quand l’Éclipse s’est brisée comme un miroir, le soleil s’est enfin remis à tourner. Mais le miroir, lui, ne s’est pas contenté de tomber : ses éclats ont volé très loin, bien au-delà des frontières connues.',
            'When the Eclipse shattered like a mirror, the sun finally began to turn again. But the mirror did not simply fall: its shards flew far away, well beyond the known borders.',
        ),
    },
    {
        img: 'histoire_eclats',
        title: L('Une pluie d’étoiles', 'A rain of stars'),
        text: L(
            'Pendant trois nuits, le ciel a scintillé. Douze éclats sont tombés sur quatre terres que ta carte ne montre même pas : la clairière des Fées, le marais des Sauriens, l’archipel des Pirates et la montagne des Dragons.',
            'For three nights, the sky glittered. Twelve shards fell on four lands your map doesn’t even show: the Fairy glade, the Saurian marsh, the Pirate archipelago and the Dragon mountain.',
        ),
    },
    {
        img: 'histoire_peuples',
        title: L('Quatre trouvailles', 'Four finds'),
        text: L(
            'Chaque peuple a recueilli son éclat, séduit par sa lumière. Nul ne savait encore ce que le verre exigerait en retour.',
            'Each people took up its shard, drawn by its light. None yet knew what the glass would demand in return.',
        ),
    },
    {
        img: 'histoire_regard',
        title: L('Ce que l’on désire', 'What we desire'),
        text: L(
            'Car chaque éclat montre à celui qui le regarde ce qu’il désire le plus : la beauté, le sommeil, les applaudissements, le trésor… Les héros s’y sont perdus. Ils sont devenus jaloux, avides, cruels, et dans leurs yeux passe un reflet d’argent.',
            'For each shard shows whoever looks into it what they desire most: beauty, sleep, applause, treasure… The heroes lost themselves in them. They became jealous, greedy, cruel, and a silver glint passes through their eyes.',
        ),
    },
    {
        img: 'histoire_voyage',
        title: L('Ta quête', 'Your quest'),
        text: L(
            'Tu franchis la frontière du monde connu. Douze héros, quatre royaumes lointains, douze éclats à briser en duel. Ils te prendront pour un voleur de reflets : tout voyageur qui lorgne leur éclat est un rival. Libère-les un à un… et découvre ce qui se cache derrière ce miroir.',
            'You cross the border of the known world. Twelve heroes, four distant kingdoms, twelve shards to break in a duel. They will take you for a thief of reflections: any traveller who eyes their shard is a rival. Free them one by one… and find out what hides behind that mirror.',
        ),
    },
];

const K = (fr: string[], en: string[]) => fr.map((t, i) => L(t, en[i]));
/** À la 1re visite de la carte d'un royaume : trois répliques (illustrées royaume_<f>, _2, _3). */
export const KINGDOM2: Record<string, string[]> = {
    fees: K(
        [
            'Le royaume des Fées sent les fleurs et le sucre brûlé. Depuis une nuit d’étoiles filantes, plus personne n’y rit : on se regarde dans de petits éclats de verre, et on se trouve toujours trop laide.',
            'Morgane jette le mauvais œil à quiconque est plus jolie qu’elle, la reine Titania voudrait que tout le royaume dorme pour de bon, et Pic cache des éclats dans ses manches : il veut tous les applaudissements.',
            'Aucune ne remarque l’éclat qui scintille, parfois, au fond de ses propres yeux.',
        ],
        [
            'The Fairy kingdom smells of flowers and burnt sugar. Since a night of shooting stars, nobody laughs there: they look into little shards of glass, and always find themselves too ugly.',
            'Morgan hexes anyone prettier than she is, Queen Titania would like the whole kingdom to sleep for good, and Pic hides shards up his sleeves: he wants all the applause.',
            'None of them notices the shard that glints, now and then, in the depths of their own eyes.',
        ],
    ),
    sauriens: K(
        [
            'Le marais des Sauriens fume de chaleur. Les lézards y vivent au rythme du soleil : debout à l’aube, couchés au crépuscule. Depuis qu’un éclat est tombé dans la vase, plus personne ne dort.',
            'Sssak guette une proie qui n’existe pas, Vieille Écaille garde le plus beau rocher au soleil et refuse d’en partager l’ombre, Ixa a cessé de muer pour garder sa peau parfaite.',
            'Chacun regarde son éclat. Et dans la vase, le reflet de chacun le regarde en retour.',
        ],
        [
            'The Saurians’ marsh steams with heat. The lizards live by the rhythm of the sun: up at dawn, down at dusk. Since a shard fell in the mud, nobody sleeps.',
            'Sssak stalks prey that does not exist, Old Scale guards the finest sunny rock and refuses to share even its shade, Ixa has stopped molting to keep her skin perfect.',
            'Each one looks into their shard. And in the mud, each one’s reflection looks back.',
        ],
    ),
    pirates: K(
        [
            'Les Pirates n’ont ni foi ni loi, mais ils partageaient le butin. Depuis qu’un éclat est tombé dans la rade, chaque capitaine veut tout, et plus encore.',
            'Barbe-Grise rêve d’un galion d’or, Anne la Rouge de tous les coffres du monde, et le Borgne voit enfin des deux yeux… mais il tire sur tout ce qu’il voit.',
            'Les mouettes ont déserté le port. Même elles ne se fient plus à ce qui brille.',
        ],
        [
            'The Pirates have neither faith nor law, but they used to share the loot. Since a shard fell into the harbour, every captain wants everything, and more.',
            'Graybeard dreams of a golden galleon, Red Anne of all the chests in the world, and One-Eye finally sees with both eyes… but he shoots at everything he sees.',
            'The seagulls have deserted the port. Even they no longer trust what glitters.',
        ],
    ),
    dragons: K(
        [
            'La montagne des Dragons gronde depuis que l’éclat est tombé dans sa plus haute cheminée. Les nids se taisent et les exilés cherchent refuge dans la neige.',
            'Cendrine couve un œuf qui n’éclôt jamais, Gruk empile un trésor qui ne suffit jamais, et Vorlag Cœur-de-braise veut être le dernier dragon, le seul, le plus grand.',
            'Dans la montagne, tout le monde convoite quelque chose. Et personne ne se demande qui a fait tomber le miroir.',
        ],
        [
            'The Dragon mountain has rumbled since the shard fell into its highest chimney. The nests are silent and the exiles seek shelter in the snow.',
            'Cendrine broods an egg that never hatches, Gruk piles up a treasure that is never enough, and Vorlag Emberheart wants to be the last dragon, the only one, the greatest.',
            'In the mountain, everyone covets something. And nobody asks who made the mirror fall.',
        ],
    ),
};

/** Avant le 1er combat contre un héros : son histoire ; après la 1re victoire : l'indice qu'il laisse. */
export const STORY2: Record<string, { ctx: string; clue: string }> = {
    fe_morgane: {
        ctx: L(
            'Un éclat pend au cou de Morgane. Il lui montre son visage couronné, le plus beau du royaume. Depuis, son mauvais œil frappe les fées qu’elle jalouse. Elle te voit comme une menace de plus.',
            'A shard hangs around Morgan’s neck. It shows her crowned face, the fairest in the kingdom. Since then, her evil eye has struck the fairies she envies. She sees you as another threat.',
        ),
        clue: L(
            'L’éclat fendu tombe dans ta main. Au dos, le verre est brut et tranchant, taillé dans un miroir immense. « Il m’a dit tout ce que je voulais entendre, soupire Morgane. Un vrai miroir ne fait jamais ça. »',
            'The cracked shard falls into your hand. On the back, the glass is raw and sharp, cut from an immense mirror. “It told me everything I wanted to hear,” sighs Morgan. “A real mirror never does that.”',
        ),
    },
    fe_titania: {
        ctx: L(
            'Titania n’a regardé son éclat qu’une nuit : il lui a montré un royaume endormi, à l’abri de la guerre. Depuis, elle plonge ses fées dans le sommeil de force. Certaines ne se réveilleront peut-être jamais.',
            'Titania looked into her shard for one night: it showed her a sleeping kingdom, safe from war. Since then, she has forced her fairies to sleep. Some may never wake again.',
        ),
        clue: L(
            'Titania tremble : « La voix dans l’éclat avait la mienne. Mais elle ne riait jamais. Une voix ne rit pas quand elle n’a pas de bouche. »',
            'Titania trembles: “The voice in the shard sounded like mine. But it never laughed. A voice doesn’t laugh when it has no mouth.”',
        ),
    },
    fe_pic: {
        ctx: L(
            'Pic a volé trois éclats aux fées de sa cour et en cache un dernier dans son chapeau. Chacun lui montre une foule qui l’acclame. Pour garder ces visions, il a dépouillé les siens et les tient sous sa coupe.',
            'Pic has stolen three shards from the fairies of his court and hides a last one in his hat. Each shows him a cheering crowd. To keep these visions, he has robbed his people and holds them in his power.',
        ),
        clue: L(
            'Pic dépose ses éclats sur la table, côte à côte : ils s’emboîtent. « Les arêtes se rejoignent, dit-il, comme un puzzle. Il y en a d’autres, un peu partout, et ils veulent se retrouver. »',
            'Pic lays his shards side by side on the table: they fit together. “The edges match,” he says, “like a puzzle. There are others, all over, and they want to find each other.”',
        ),
    },
    sa_sssak: {
        ctx: L(
            'Sssak chasse depuis une semaine la proie que son éclat lui montre dans les roseaux. Il vise son propre reflet sans le savoir. Pendant sa traque, les siens ont faim et les nids restent sans défense.',
            'Sssak has hunted the prey his shard shows him in the reeds for a week. He aims at his own reflection without knowing it. While he hunts, his people go hungry and the nests lie undefended.',
        ),
        clue: L(
            'En suivant la lumière de l’éclat, Sssak a pisté quelque chose : chaque reflet du marais pointe vers le même endroit, tout au bout du monde. « Un chasseur reconnaît une piste, dit-il. Celle-ci mène à quelqu’un qui nous regarde. »',
            'Following the shard’s light, Sssak has tracked something: every reflection in the marsh points to the same spot, at the very edge of the world. “A hunter knows a trail,” he says. “This one leads to someone who is watching us.”',
        ),
    },
    sa_vieille_ecaille: {
        ctx: L(
            'Vieille Écaille garde le plus beau rocher du marais, qu’un éclat inonde d’un soleil sans fin. Elle ne veut plus que personne s’y réchauffe. Les petits sauriens meurent de froid à l’ombre.',
            'Old Scale guards the finest rock in the marsh, which a shard bathes in an endless sun. She no longer wants anyone to warm themselves there. The young Saurians freeze to death in the shade.',
        ),
        clue: L(
            'Le rocher refroidit d’un coup. « L’éclat ne chauffait pas, murmure Vieille Écaille. Il buvait ma chaleur, et celle de tous les autres. Ces morceaux de verre ont faim. »',
            'The rock cools all at once. “The shard wasn’t warming me,” murmurs Old Scale. “It was drinking my warmth, and everyone else’s. These pieces of glass are hungry.”',
        ),
    },
    sa_ixa: {
        ctx: L(
            'Ixa refuse de muer depuis qu’elle s’est vue dans son éclat : une peau parfaite, sans une rayure. Sa peau se craquelle ; ses plaies la rongent, et son village reste sans chamane.',
            'Ixa has refused to molt ever since she saw herself in her shard: perfect skin, without a scratch. Her skin cracks; her wounds torment her, and her village is left without its shaman.',
        ),
        clue: L(
            'La vieille peau tombe, et dedans Ixa retrouve un petit éclat collé. « Ces éclats ne sont pas du verre ordinaire, dit-elle. Ce sont les restes d’une grande silhouette, qui a voulu tout garder sans jamais rien changer. »',
            'The old skin falls away, and inside it Ixa finds a tiny shard stuck. “These aren’t ordinary glass,” she says. “They are what is left of a great silhouette, which wanted to keep everything without ever changing.”',
        ),
    },
    pi_barbe_grise: {
        ctx: L(
            'Barbe-Grise voit dans son éclat son galion plaqué d’or, cent vaisseaux derrière lui, et le monde qui lui fait la révérence. Dans la réalité, son rafiot prend l’eau et son équipage a faim.',
            'In his shard, Graybeard sees his gold-plated galleon, a hundred ships behind him, and the world bowing. In reality, his tub leaks and his crew is hungry.',
        ),
        clue: L(
            'Barbe-Grise retourne l’éclat : une carte marine y est gravée, avec une île en forme de cadre. « Une île du Miroir, dit-il. Un endroit qui n’était sur aucune de mes cartes. »',
            'Graybeard turns the shard over: a sea chart is etched on it, with an island shaped like a frame. “A Mirror Isle,” he says. “A place that was on none of my charts.”',
        ),
    },
    pi_anne: {
        ctx: L(
            'Anne la Rouge a pillé quatre navires pour remplir un coffre que son éclat lui montre sans fond. Elle a trahi son équipage pour garder le butin ; les survivants la craignent autant que leurs ennemis.',
            'Red Anne has plundered four ships to fill a chest her shard shows her as bottomless. She betrayed her crew to keep the loot; the survivors fear her as much as their enemies.',
        ),
        clue: L(
            'Dans son registre, Anne a noté tous les éclats qu’elle a vus passer : douze lignes, et sur chacune la même note, d’une écriture élégante : « à rassembler ». « De qui est cette écriture ? » demande-t-elle.',
            'In her ledger, Anne wrote down every shard she saw go by: twelve lines, and on each the same note, in elegant handwriting: “to be gathered”. “Whose handwriting is this?” she asks.',
        ),
    },
    pi_borgne: {
        ctx: L(
            'Le Borgne a coincé un éclat dans son bandeau : il croit voir de ses deux yeux. Il tire sur les ombres que lui montre le verre ; des marins sont morts sous ses boulets, et son équipage tremble.',
            'One-Eye has wedged a shard into his eyepatch: he believes he sees with both eyes. He fires at the shadows the glass shows him; sailors have died beneath his cannonballs, and his crew trembles.',
        ),
        clue: L(
            'Le Borgne retire l’éclat et regarde à travers : derrière chaque reflet, une silhouette de verre brisé l’observe en silence. « Je ne suis pas fou, jure-t-il. Elle me regardait de l’intérieur. »',
            'One-Eye takes out the shard and looks through it: behind each reflection, a silhouette of broken glass watches in silence. “I’m not mad,” he swears. “It was watching me from the inside.”',
        ),
    },
    dr_cendrine: {
        ctx: L(
            'Cendrine veille sur un œuf depuis un mois : dans son éclat, il donne naissance à un dragon immense. Elle ne quitte plus le nid ; ailleurs, les autres œufs refroidissent faute de soins.',
            'Cendrine has watched over an egg for a month: in her shard, it gives birth to an immense dragon. She no longer leaves the nest; elsewhere, the other eggs grow cold for lack of care.',
        ),
        clue: L(
            'L’œuf frémit. En le soulevant, Cendrine trouve un éclat de verre minuscule collé à la coquille. « Il y en a douze, dit Cendrine, comme les douze pointes d’une couronne. Quelqu’un attend de les assembler. »',
            'The egg stirs. Lifting it, Cendrine finds a tiny shard of glass stuck to the shell. “There are twelve,” says Cendrine, “like the twelve points of a crown. Someone is waiting to put them together.”',
        ),
    },
    dr_gruk: {
        ctx: L(
            'Gruk le Rusé a empilé de l’or jusqu’au plafond, puis il a regardé son éclat : il y a vu une montagne d’or encore plus grande. Maintenant, il dépouille ses propres sujets, même ceux qui meurent de faim.',
            'Gruk the Sly has piled gold up to the ceiling, then looked into his shard: he saw an even bigger mountain of gold. Now he strips his own subjects of their possessions, even those who are starving.',
        ),
        clue: L(
            'Gruk consulte sa liste, l’air sombre : « Douze éclats, douze héros. Douze envies de plus pour la silhouette dans le verre. Elle compte sur nous pour nous battre entre nous. »',
            'Gruk reads his list, grim: “Twelve shards, twelve heroes. Twelve more desires for the silhouette in the glass. She’s counting on us to fight each other.”',
        ),
    },
    dr_vorlag: {
        ctx: L(
            'Vorlag Cœur-de-braise se croit le dernier vrai dragon : son éclat le lui répète chaque matin. Il a chassé les siens du sommet. Seul sur son rocher, il regarde les feux de leurs refuges s’éteindre dans la neige.',
            'Vorlag Emberheart believes he is the last true dragon: his shard tells him so every morning. He has driven his kin from the summit. Alone on his rock, he watches the fires of their shelters die in the snow.',
        ),
        clue: L(
            'Libéré, Vorlag rugit doucement : « Celle qui nous a envoyé les éclats n’est pas l’Éclipse. C’est son reflet : tout ce qu’elle a laissé en tombant. Il a faim de désirs. Et il t’attend, au bout des douze. »',
            'Freed, Vorlag growls softly: “Whoever sent us the shards is not the Eclipse. It is her reflection: everything she left behind when she fell. It hungers for desires. And it waits for you, at the end of the twelve.”',
        ),
    },
};

/** Suite dans le royaume après la 1re victoire sur un héros : deux textes (illustrés chap_<héros>_1 et _2). */
export const CHAPTER2: Record<string, [string[], string[]]> = {
    fe_morgane: [
        [
            'Dans la clairière aux champignons, les fées rangent leurs miroirs, une à une. Morgane parle à sa voisine ; entre elles, la peur demeure malgré les excuses.',
            'Morgane garde l’éclat fendu au creux de sa main : « Pour me rappeler ce que j’ai fait au nom de la beauté. »',
        ],
        [
            'In the mushroom glade, the fairies put away their mirrors, one by one. Morgan speaks to her neighbour; fear remains between them despite her apology.',
            'Morgan keeps the cracked shard in the hollow of her hand: “To remind me what I did in the name of beauty.”',
        ],
    ],
    fe_titania: [
        [
            'Dans le palais-fleur, les fées se réveillent une à une. Titania les compte : il en manque une, toujours endormie. La reine veille auprès de son lit.',
            'La reine te glisse une fiole de poudre de rêve : « Pour les nuits où tu rêveras mal. Mais pas pour tes jours. »',
        ],
        [
            'In the flower palace, the fairies wake one by one. Titania counts them: one is missing, still asleep. The queen keeps watch at her bedside.',
            'The queen slips you a vial of dream dust: “For the nights you dream badly. But not for your days.”',
        ],
    ],
    fe_pic: [
        [
            'Sur la scène, Pic rend les éclats volés à leurs propriétaires, un par un. Dix fées le regardent en silence ; leur confiance ne reviendra pas si vite.',
            'Dans les coulisses, l’éclat caché dans le chapeau de Pic a fondu en une flaque d’argent qui coule vers l’horizon, comme appelée.',
        ],
        [
            'On stage, Pic returns the stolen shards to their owners, one by one. Ten fairies watch in silence; their trust will not return so quickly.',
            'Backstage, the shard hidden in Pic’s hat has melted into a puddle of silver that flows towards the horizon, as if called.',
        ],
    ],
    sa_sssak: [
        [
            'Sssak range ses fléchettes et mange enfin un vrai poisson. Les petits sauriens reviennent dans les roseaux, encore craintifs.',
            'Sssak trace dans la vase la piste des reflets : des centaines de lignes brillantes, qui se rejoignent toutes bien au-delà de l’horizon.',
        ],
        [
            'Sssak puts away his darts and finally eats a real fish. The little Saurians return to the reeds, still afraid.',
            'Sssak traces the trail of reflections in the mud: hundreds of shining lines, all meeting far beyond the horizon.',
        ],
    ],
    sa_vieille_ecaille: [
        [
            'Le rocher chaud est de nouveau ouvert à tous. Les petits sauriens s’y pressent ; Vieille Écaille veille sur eux sans effacer leur souffrance.',
            'Au bord du marais, le soleil se couche enfin. La vieille gardienne veille : certains des siens ne survivront peut-être pas à la nuit.',
        ],
        [
            'The warm rock is open to all again. The little Saurians crowd upon it; Old Scale watches over them, unable to undo their suffering.',
            'At the edge of the marsh, the sun sets at last. The old warden keeps watch: some of her people may not survive the night.',
        ],
    ],
    sa_ixa: [
        [
            'Ixa mue enfin, au milieu du village. Sa peau immense et transparente tombe ; les enfants regardent les plaies qu’elle cachait.',
            'Dans la peau abandonnée, Ixa trouve un cordon d’argent qui monte vers le ciel, tendu vers une présence encore lointaine.',
        ],
        [
            'Ixa finally molts in the village. Her immense, transparent skin falls away; the children see the wounds it concealed.',
            'In the discarded skin, Ixa finds a silver cord rising into the sky, drawn towards a distant presence.',
        ],
    ],
    pi_barbe_grise: [
        [
            'Barbe-Grise jette l’éclat par-dessus bord. La mer lui apparaît enfin telle qu’elle est ; il ramène au port son équipage affamé et son navire meurtri.',
            'Dans la cabine, la carte aux mille îles est dépliée sur la table. Une seule est dessinée en cadre vide, au milieu des flots.',
        ],
        [
            'Graybeard throws the shard overboard. At last he sees the sea as it is; he brings his starving crew and battered ship back to port.',
            'In the cabin, the chart of a thousand islands is unfolded on the table. One alone is drawn as an empty frame, amid the waves.',
        ],
    ],
    pi_anne: [
        [
            'Anne la Rouge rend le butin aux marchands ; les mouettes tournent au-dessus du port. Son or diminue, et ses amis gardent leurs distances.',
            'Elle te donne son registre : « Cherche la même écriture sur l’île au cadre. Celui qui l’a tracée n’a jamais rien volé… il se contente d’attendre. »',
        ],
        [
            'Red Anne returns the loot to the merchants; gulls circle over the harbour. Her gold dwindles, and her friends keep their distance.',
            'She gives you her ledger: “Look for the same handwriting on the island with the frame. Whoever wrote it never stole a thing… he just waits.”',
        ],
    ],
    pi_borgne: [
        [
            'Le Borgne fait taire ses canons. Devant les tombes de ses victimes, il songe aux ombres qui les lui ont fait prendre pour des ennemis.',
            'Au bord de la falaise, il pointe sa longue-vue vers l’horizon : très loin, un éclat plus grand que les autres brille comme une étoile en plein jour.',
        ],
        [
            'One-Eye silences his cannons. Before his victims’ graves, he remembers the shadows that made him mistake them for enemies.',
            'On the cliff edge, he points his spyglass at the horizon: very far away, a shard bigger than the others shines like a star in broad daylight.',
        ],
    ],
    dr_cendrine: [
        [
            'Dans le nid, l’œuf demeure fermé. Cendrine le serre contre elle, les yeux pleins de larmes : elle a failli le perdre.',
            'Cendrine éloigne l’éclat du nid : « Je me souviendrai toujours de ce que le reflet nous a pris. »',
        ],
        [
            'In the nest, the egg remains closed. Cendrine holds it close, her eyes full of tears: she nearly lost it.',
            'Cendrine takes the shard away from the nest: “I will always remember what the reflection took from us.”',
        ],
    ],
    dr_gruk: [
        [
            'Gruk ouvre ses coffres et rend des pièces à ses sujets. Ils les prennent sans le remercier : l’or ne rendra pas les jours de faim.',
            'Sur la porte du trésor, Gruk accroche une pancarte griffonnée. Les kobolds attendent leur part, mais nul ne lui tourne le dos.',
        ],
        [
            'Gruk opens his chests and returns coins to his subjects. They take them without thanks: gold cannot restore the days they went hungry.',
            'On the treasury door, Gruk hangs a scrawled sign. The kobolds await their share, but none turns his back on him.',
        ],
    ],
    dr_vorlag: [
        [
            'Les dragons exilés reviennent au sommet, l’un après l’autre. Vorlag leur fait place sur son rocher : « Je ne peux effacer ce que je vous ai fait. »',
            'Au loin, au-delà de douze pics, une lueur argentée palpite au sommet d’une tour que personne n’a jamais vue : le reflet se prépare.',
        ],
        [
            'The exiled dragons return to the summit, one after another. Vorlag makes room on his rock: “I cannot undo what I did to you.”',
            'Far away, beyond twelve peaks, a silver glow pulses atop a tower no one has ever seen: the reflection is getting ready.',
        ],
    ],
};

/** Rebondissement : les douze héros vaincus, le Reflet se dévoile. */
export const REVEAL2: Ln[] = [
    {
        img: 'histoire_reflet',
        text: L(
            'Le douzième éclat se fend et s’élève, comme les onze autres, tous attirés vers le même point. Dans un grand cadre vide, au bout d’une salle sans fin, une silhouette de verre brisé se redresse et sourit sans bouche.',
            'The twelfth shard cracks and rises, like the eleven others, all drawn towards the same point. In a great empty frame, at the end of an endless hall, a silhouette of broken glass stands up and smiles without a mouth.',
        ),
    },
    {
        img: '',
        boss: true,
        text: L(
            'Douze désirs, douze éclats… Tu as fait mon travail : tu les as rassemblés, et chaque duel m’a rendu plus fort.',
            'Twelve desires, twelve shards… You did my work: you gathered them, and each duel made me stronger.',
        ),
    },
    {
        img: '',
        boss: true,
        text: L(
            'Je suis ce que l’Éclipse a laissé derrière elle : son reflet. Sans corps ni nom, je me nourris de ce que chacun désire. Il me manquait seulement de quoi redevenir entière.',
            'I am what the Eclipse left behind: her reflection. With no body and no name, I feed on what everyone desires. All I lacked was a way to become whole again.',
        ),
    },
    {
        img: 'histoire_salle',
        text: L(
            'Le Reflet de l’Éclipse t’attend. Il mêle les cartes des quatre peuples lointains… et dans ses éclats, tu te vois, toi, en plus sombre.',
            'The Eclipse’s Reflection awaits. It mixes the cards of the four distant peoples… and in its shards, you see yourself, only darker.',
        ),
    },
];
/** Après la victoire contre le Reflet. */
export const EPILOGUE2: Ln[] = [
    {
        img: 'histoire_verite',
        text: L(
            'Le Reflet se brise en mille morceaux, et les douze éclats se rejoignent dans les airs. Ils forment un grand miroir sans une fissure, qui ne montre plus que la vérité.',
            'The Reflection shatters into a thousand pieces, and the twelve shards join together in mid-air. They form a great mirror without a single crack, which now shows only the truth.',
        ),
    },
    {
        img: 'histoire_banquet',
        text: L(
            'Chaque héros s’y regarde : Morgane sans sa couronne, Anne sans son or, Vorlag sans son trône. Personne ne parle. Les quatre peuples repartent chacun chez eux, armes à la main : ce qu’ils ont perdu ne se rachète pas.',
            'Each hero looks into it: Morgan without her crown, Anne without her gold, Vorlag without his throne. No one speaks. The four peoples return to their homes, weapons in hand: what they have lost cannot be bought back.',
        ),
    },
    {
        img: 'histoire_gloire',
        text: L(
            'Les éclats sont réunis, le miroir dit vrai. Ton nom demeure dans les chroniques, avec ceux qui ont payé ta victoire.',
            'The shards are gathered, the mirror speaks true. Your name endures in the chronicles, alongside those who paid for your victory.',
        ),
    },
];

/** Réveil d'un héros libéré : 1er et 2e (n < 3), 3e (le secret des éclats), puis les suivants. */
export const wake2 = (name: string, n: number): { text: string; extra?: { img: string; text: string } } =>
    n < 3
        ? {
              text: L(
                  `Le Cœur de ${name} est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. ${name} cligne des yeux, comme au sortir d’un long rêve.`,
                  `${name}’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. ${name} blinks, as if waking from a long dream.`,
              ),
          }
        : n === 3
          ? {
                text: L(
                    `Le Cœur de ${name} est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.`,
                    `${name}’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.`,
                ),
                extra: {
                    img: 'histoire_secret',
                    text: L(
                        'Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.',
                        'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.',
                    ),
                },
            }
          : {
                text: L(
                    `Le Cœur de ${name} est tombé : l’éclat se fend en étoile et le reflet doré s’éteint. L’envoûtement du désir se dissipe, et tu ramasses l’éclat. ${name} est libre.`,
                    `${name}’s Heart has fallen: the shard cracks into a star and the golden reflection fades. The spell of desire fades, and you pick up the shard. ${name} is free.`,
                ),
            };

/** Narration ajoutée avant un combat selon ce que le joueur a compris (1 : un reflet d'argent ; 2 : l'éclat). */
export const more2 = (name: string, k: number) =>
    k === 1
        ? L(
              ` Quand ${name} lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.`,
              ` When ${name} looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.`,
          )
        : k === 2
          ? L(
                ` Un éclat de miroir pend au cou de ${name} et luit d’un reflet doré : l’envoûtement du désir. Seule une défaite en duel peut le briser.`,
                ` A mirror shard hangs from ${name}’s neck and gleams with a golden reflection: the spell of desire. Only a defeat in a duel can break it.`,
            )
          : '';

/** Fin du chapitre d'un royaume : les trois héros sont libres (left = éclats encore brillants ailleurs). */
export const free2 = (kingdom: string, left: number) =>
    left > 0
        ? L(
              `Les trois héros du royaume des ${kingdom} sont libres. Mais au loin, au-dessus des autres royaumes, ${left} éclat${left > 1 ? 's' : ''} scintille${left > 1 ? 'nt' : ''} encore.`,
              `The three heroes of the ${kingdom} kingdom are free. But far away, above the other kingdoms, ${left} shard${left > 1 ? 's' : ''} still glitter${left > 1 ? '' : 's'}.`,
          )
        : L(
              `Les trois héros du royaume des ${kingdom} sont libres. Dans tout le pays, plus un seul éclat ne scintille… sauf un reflet, tout là-bas, plus grand que tous les autres.`,
              `The three heroes of the ${kingdom} kingdom are free. Across the land, not a single shard glitters any more… except one reflection, far away, bigger than all the others.`,
          );
