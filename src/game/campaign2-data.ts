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
    open: L('Chut, ne bouge pas : tu gâches mon reflet. Mon beau, beau reflet.', 'Shh, don’t move: you’re spoiling my reflection. My lovely, lovely reflection.'),
    back: L('Trop mignon pour être honnête. Je vais arranger ça avec un petit mauvais œil.', 'Too cute to be honest. I’ll fix that with a little evil eye.'),
    lose: L('Mon éclat s’est fendu ! Et dedans, je ne suis plus si… belle. Oh. Je suis juste moi. Ça va aussi.', 'My shard cracked! And in it, I’m not so… beautiful any more. Oh. I’m just me. That’s fine too.'),
    win: L('Tu vois ? La plus belle, c’est moi. Le miroir l’a dit.', 'See? I’m the fairest. The mirror said so.') },
  fe_titania: {
    open: L('Tout le royaume dormira bientôt. Toi aussi, si tu veux. Ce sera si doux.', 'The whole kingdom will soon be asleep. You too, if you like. It will be so gentle.'),
    back: L('Ferme les yeux. Un tout petit somme. Un siècle ou deux.', 'Close your eyes. Just a tiny nap. A century or two.'),
    lose: L('Le rêve du miroir était parfait… et vide. Personne n’y riait. Merci de m’avoir réveillée.', 'The mirror’s dream was perfect… and empty. Nobody laughed in it. Thank you for waking me.'),
    win: L('Dors, voyageur. Je te réveillerai… plus tard.', 'Sleep, traveller. I’ll wake you… later.') },
  fe_pic: {
    open: L('Mesdames et messieurs, le grand Pic ! Rien dans les mains, rien dans les manches… sauf un éclat.', 'Ladies and gentlemen, the great Pic! Nothing in my hands, nothing up my sleeves… except a shard.'),
    back: L('Et hop ! Ta meilleure créature est retournée dans ta main. Applaudissez, voyons !', 'And hey presto! Your best creature is back in your hand. Applaud, come on!'),
    lose: L('Plus de public, plus d’applaudissements… Dis, tu veux bien en faire un, de tout petit ? Pour la route ?', 'No audience, no applause… Say, would you give me one tiny clap? For the road?'),
    win: L('Ovation ! Ovation ! Bon, c’est moi qui applaudis, mais ça compte.', 'Standing ovation! Well, it’s only me clapping, but it counts.') },
  sa_sssak: {
    open: L('Sssilence. Je suis à l’affût depuis trois jours, et la proie, c’est toi.', 'Sssilence. I’ve been lying in wait for three days, and you are the prey.'),
    back: L('Mes fléchettes sont enduites de venin de crapaud lunaire. Elles ne tuent pas : elles ratatinent.', 'My darts are coated in moon-toad venom. They don’t kill: they shrivel.'),
    lose: L('L’éclat me montrait la plus grosse proie du monde… C’était mon reflet. Sssacrée plaisanterie.', 'The shard showed me the biggest prey in the world… It was my own reflection. Ssssome joke.'),
    win: L('Proie capturée. Je te relâche… dans un petit moment.', 'Prey caught. I’ll let you go… in a little while.') },
  sa_vieille_ecaille: {
    open: L('Tu bloques mon soleil, petit. Pousse-toi, ou je te fais fondre.', 'You’re blocking my sun, little one. Move, or I’ll melt you.'),
    back: L('À mon âge, on ne bouge plus. On attend que les autres se fatiguent.', 'At my age, one doesn’t move. One waits for the others to tire.'),
    lose: L('L’éclat me promettait un soleil sans fin… mais sans jamais de nuit pour le désirer. Bien joué, jeune écaille.', 'The shard promised me an endless sun… but never a night to long for it. Well played, young scale.'),
    win: L('Voilà. Maintenant, laisse-moi ma pierre chaude.', 'There. Now leave me my warm rock.') },
  sa_ixa: {
    open: L('Je ne mue plus. Jamais. Ma peau est parfaite, et toi, tu vas l’abîmer.', 'I no longer molt. Ever. My skin is perfect, and you’re going to damage it.'),
    back: L('Une écaille cassée ? Je la remplace. Les tiennes, en revanche…', 'A broken scale? I replace it. Yours, however…'),
    lose: L('Oh… ma peau se détache d’un coup. Quel soulagement ! Je ne savais pas que j’étais si à l’étroit.', 'Oh… my skin comes off all at once. What a relief! I didn’t know I was so cramped.'),
    win: L('Ma peau est intacte. La tienne, pas tellement.', 'My skin is intact. Yours, not so much.') },
  pi_barbe_grise: {
    open: L('À l’abordage, moussaillon ! Mon galion plaqué or n’attend que ta cargaison.', 'Board her, lad! My gold-plated galleon is just waiting for your cargo.'),
    back: L('Mes gars, hissez les voiles ! …Les voiles, pas les poules.', 'Lads, hoist the sails! …The sails, not the hens.'),
    lose: L('Mon galion d’or… c’était un vieux rafiot avec un miroir à la proue. Je rame depuis des mois dans une flaque !', 'My golden galleon… was an old tub with a mirror on the prow. I’ve been rowing in a puddle for months!'),
    win: L('Tonnerre ! Une prise de plus. Sers-toi un rhum… ah non, c’est moi qui le bois.', 'Thunder! One more prize. Help yourself to a rum… oh no, I’m drinking it.') },
  pi_anne: {
    open: L('Ta bourse, ta couronne, ton deck. Je prends tout, et je te laisse le reste. Si, si : le reste.', 'Your purse, your crown, your deck. I’ll take it all and leave you the rest. Yes, really: the rest.'),
    back: L('Une carte de moins dans ta main ? Je n’y suis pour rien. Du tout. Regarde ailleurs.', 'One card fewer in your hand? Nothing to do with me. At all. Look elsewhere.'),
    lose: L('Un tas d’or sans fin dans l’éclat… et pas un seul ami pour le compter. Quelle triste pile.', 'An endless pile of gold in the shard… and not one friend to count it with. What a sad pile.'),
    win: L('Merci pour le butin ! Je te rendrai tes affaires… jamais.', 'Thanks for the loot! I’ll return your things… never.') },
  pi_borgne: {
    open: L('Je vois tout, maintenant ! Avec mon éclat, j’ai DEUX yeux. Et je n’ai toujours pas de lunettes.', 'I see everything now! With my shard, I’ve got TWO eyes. And I still don’t have glasses.'),
    back: L('Feu à volonté ! …Ma volonté, pas la tienne. Ouvre grand les oreilles.', 'Fire at will! …My will, not yours. Open your ears wide.'),
    lose: L('Mon deuxième œil… c’était un bout de verre. Mais tiens, je vise mieux avec un seul. Allez comprendre.', 'My second eye… was a piece of glass. But look, I aim better with just one. Go figure.'),
    win: L('Plein dans le mille ! Le perroquet confirme. Il dit « aïe ».', 'Bullseye! The parrot confirms. He says “ouch”.') },
  dr_cendrine: {
    open: L('Chut, il dort ! Fais moins de bruit, ou ma couvée va te faire une démonstration de souffle.', 'Shh, he’s sleeping! Keep it down, or my brood will give you a demonstration of breath.'),
    back: L('Mon petit dragon grandira très, très vite. Regarde-le : il sourit. Enfin, je crois.', 'My little dragon will grow up very, very fast. Look at him: he’s smiling. I think.'),
    lose: L('L’œuf dans l’éclat éclosait toujours et ne s’ouvrait jamais. Le vrai vient de craquer. Regarde !', 'The egg in the shard was always hatching and never opened. The real one just cracked. Look!'),
    win: L('Ils ont tous grandi un peu plus. Toi, tu as rapetissé.', 'They’ve all grown a bit more. You, you’ve shrunk.') },
  dr_gruk: {
    open: L('Un trésor ! Pas le tien : le mien. Mais le tien, je le prends aussi.', 'A treasure! Not yours: mine. But I’ll take yours too.'),
    back: L('Un kobold ne triche pas. Il « optimise ses gains ». C’est différent.', 'A kobold doesn’t cheat. He “optimises his earnings”. It’s different.'),
    lose: L('Une montagne d’or dans le miroir… et dehors, une couronne trop grande et pas un copain. Je prends l’or de l’amitié, alors ?', 'A mountain of gold in the mirror… and outside, a crown too big and not one pal. I’ll take the gold of friendship, then?'),
    win: L('Compte tes pièces. Ah non, ce sont les miennes.', 'Count your coins. Oh no, they’re mine.') },
  dr_vorlag: {
    open: L('Un seul souffle suffira. Je suis le dernier vrai dragon, et ce miroir me le répète chaque jour.', 'One breath will do. I am the last true dragon, and this mirror tells me so every day.'),
    back: L('Ne me sous-estime pas, petite chose. Même mon écaille la plus usée vaut ton royaume.', 'Don’t underestimate me, little thing. Even my most worn scale is worth your kingdom.'),
    lose: L('Je voulais être le seul… Mais un dragon seul n’a personne pour l’admirer. Merci, petite chose.', 'I wanted to be the only one… But a lone dragon has no one to admire him. Thank you, little thing.'),
    win: L('Voilà pourquoi je suis le plus grand. Retiens la leçon.', 'That’s why I’m the greatest. Remember the lesson.') },
  x_reflet: {
    open: L('Douze éclats, douze désirs… et tu m’en as rapporté chaque morceau. Merci, vraiment.', 'Twelve shards, twelve desires… and you brought me back every piece. Thank you, truly.'),
    back: L('Tu me vois ? Non. Tu te vois toi-même, en plus sombre. Voyons ce que vaut ton reflet.', 'Do you see me? No. You see yourself, only darker. Let’s see what your reflection is worth.'),
    lose: L('Je me fissure… Sans désirs pour me nourrir, je ne suis plus qu’un reflet… et un reflet, ça se brise.', 'I’m cracking… With no desires to feed on, I am nothing but a reflection… and reflections shatter.'),
    win: L('Ton reflet est plus beau que toi. Je le garde.', 'Your reflection is prettier than you. I’m keeping it.') },
};

/** Réponse du joueur une fois l'envoûtement compris (à partir de 3 héros libérés), selon sa faction. */
export const REPLY_SPELL2: Record<Faction, string> = {
  humains: L('Cet éclat à ton cou te montre ce que tu veux, pas ce qui est. Pardonne-moi : seul un duel le brisera.', 'That shard at your neck shows what you want, not what is. Forgive me: only a duel will break it.'),
  orcs: L('Toi regarder petit miroir trop longtemps. Moi casser miroir, toi dire merci !', 'You stare at little mirror too long. Me break mirror, you say thanks!'),
  squelettes: L('…Clac. (Les os tapotent l’éclat à ton cou et secouent le crâne.)', '…Clack. (The bones tap the shard at your neck and shake their skulls.)'),
  elfes: L('L’éclat à ton cou ne montre que ton désir. Mes flèches vont le briser, doucement.', 'The shard at your neck shows only your desire. My arrows will break it, gently.'),
  nains: L('T’as un bout de miroir au cou, l’ami. On va te le fendre au marteau, tout en douceur !', 'You’ve got a bit of mirror round your neck, friend. We’ll crack it with a hammer, nice and gentle!'),
  demons: L('Un éclat à ton cou ? Je vais le fondre. Et toi un peu avec.', 'A shard round your neck? I’ll melt it. And you a little with it.'),
  fees: L('Un éclat ? Ce n’est pas de la vraie magie de fée. On va le croquer avec nos petites dents !', 'A shard? That’s no real fairy magic. We’ll nibble it with our little teeth!'),
  sauriens: L('Ton éclat sssent le mensonge. Mon venin va le ronger.', 'Your shard ssstinks of lies. My venom will eat through it.'),
  pirates: L('Un éclat de miroir au cou, matelot ? On va le briser à coups de sabre, foi de pirate !', 'A mirror shard round your neck, matey? We’ll smash it with a cutlass, pirate’s honour!'),
  dragons: L('Cet éclat te ment. Mon dragon va le faire fondre d’un seul souffle.', 'That shard is lying to you. My dragon will melt it in a single breath.'),
};
export const REPLY_BOSS2 = L('Alors c’était toi, depuis le début : le reflet qui a tout nourri. Ce soir, le miroir se referme.', 'So it was you all along: the reflection that fed on it all. Tonight, the mirror closes.');

/** Niveaux : texte de la difficulté du boss. */
export const BOSS2_LEVEL_TEXT = L('Cœur 15 · Lueur max 7 · cartes des quatre peuples lointains', 'Heart 15 · max Glimmer 7 · cards of the four distant peoples');

/** Pages d'introduction (1re ouverture de la campagne, puis bouton « Histoire »). */
export const INTRO2: Pg[] = [
  { img: 'histoire_chute', title: L('L’Éclipse brisée', 'The Eclipse shattered'),
    text: L('Quand l’Éclipse s’est brisée comme un miroir, le soleil s’est enfin remis à tourner. Mais le miroir, lui, ne s’est pas contenté de tomber : ses éclats ont volé très loin, bien au-delà des frontières connues.', 'When the Eclipse shattered like a mirror, the sun finally began to turn again. But the mirror did not simply fall: its shards flew far away, well beyond the known borders.') },
  { img: 'histoire_eclats', title: L('Une pluie d’étoiles', 'A rain of stars'),
    text: L('Pendant trois nuits, le ciel a scintillé. Douze éclats sont tombés sur quatre terres que ta carte ne montre même pas : la clairière des Fées, le marais des Sauriens, l’archipel des Pirates et la montagne des Dragons.', 'For three nights, the sky glittered. Twelve shards fell on four lands your map doesn’t even show: the Fairy glade, the Saurian marsh, the Pirate archipelago and the Dragon mountain.') },
  { img: 'histoire_peuples', title: L('Quatre trouvailles', 'Four finds'),
    text: L('Chaque peuple a ramassé son éclat avec ravissement. Un éclat de miroir, ça brille, c’est joli, et ça ne coûte rien. Du moins, au début…', 'Each people picked up its shard with delight. A mirror shard is shiny, pretty, and free. At least, at first…') },
  { img: 'histoire_regard', title: L('Ce que l’on désire', 'What we desire'),
    text: L('Car chaque éclat montre à celui qui le regarde ce qu’il désire le plus : la beauté, le sommeil, les applaudissements, le trésor… Les héros s’y sont perdus. Ils sont devenus jaloux, avides, querelleurs, et dans leurs yeux passe un reflet d’argent.', 'For each shard shows whoever looks into it what they desire most: beauty, sleep, applause, treasure… The heroes lost themselves in them. They became jealous, greedy, quarrelsome, and a silver glint passes through their eyes.') },
  { img: 'histoire_voyage', title: L('Ta quête', 'Your quest'),
    text: L('Tu franchis la frontière du monde connu. Douze héros, quatre royaumes lointains, douze éclats à briser en duel. Ils te prendront pour un voleur de reflets : tout voyageur qui lorgne leur éclat est un rival. Libère-les un à un… et découvre ce qui se cache derrière ce miroir.', 'You cross the border of the known world. Twelve heroes, four distant kingdoms, twelve shards to break in a duel. They will take you for a thief of reflections: any traveller who eyes their shard is a rival. Free them one by one… and find out what hides behind that mirror.') },
];

const K = (fr: string[], en: string[]) => fr.map((t, i) => L(t, en[i]));
/** À la 1re visite de la carte d'un royaume : trois répliques (illustrées royaume_<f>, _2, _3). */
export const KINGDOM2: Record<string, string[]> = {
  fees: K(['Le royaume des Fées sent les fleurs et le sucre brûlé. Depuis une nuit d’étoiles filantes, plus personne n’y rit : on se regarde dans de petits éclats de verre, et on se trouve toujours trop laide.',
    'Morgane jette le mauvais œil à quiconque est plus jolie qu’elle, la reine Titania voudrait que tout le royaume dorme pour de bon, et Pic cache des éclats dans ses manches : il veut tous les applaudissements.',
    'Aucune ne remarque l’éclat qui scintille, parfois, au fond de ses propres yeux.'],
  ['The Fairy kingdom smells of flowers and burnt sugar. Since a night of shooting stars, nobody laughs there: they look into little shards of glass, and always find themselves too ugly.',
    'Morgan hexes anyone prettier than she is, Queen Titania would like the whole kingdom to sleep for good, and Pic hides shards up his sleeves: he wants all the applause.',
    'None of them notices the shard that glints, now and then, in the depths of their own eyes.']),
  sauriens: K(['Le marais des Sauriens fume de chaleur. Les lézards y vivent au rythme du soleil : debout à l’aube, couchés au crépuscule. Depuis qu’un éclat est tombé dans la vase, plus personne ne dort.',
    'Sssak guette une proie qui n’existe pas, Vieille Écaille garde le plus beau rocher au soleil et refuse d’en partager l’ombre, Ixa a cessé de muer pour garder sa peau parfaite.',
    'Chacun regarde son éclat. Et dans la vase, le reflet de chacun le regarde en retour.'],
  ['The Saurians’ marsh steams with heat. The lizards live by the rhythm of the sun: up at dawn, down at dusk. Since a shard fell in the mud, nobody sleeps.',
    'Sssak stalks prey that does not exist, Old Scale guards the finest sunny rock and refuses to share even its shade, Ixa has stopped molting to keep her skin perfect.',
    'Each one looks into their shard. And in the mud, each one’s reflection looks back.']),
  pirates: K(['Les Pirates n’ont ni foi ni loi, mais ils partageaient le butin. Depuis qu’un éclat est tombé dans la rade, chaque capitaine veut tout, et plus encore.',
    'Barbe-Grise rêve d’un galion d’or, Anne la Rouge de tous les coffres du monde, et le Borgne voit enfin des deux yeux… mais il tire sur tout ce qu’il voit.',
    'Les mouettes ont déserté le port. Même elles ne se fient plus à ce qui brille.'],
  ['The Pirates have neither faith nor law, but they used to share the loot. Since a shard fell into the harbour, every captain wants everything, and more.',
    'Graybeard dreams of a golden galleon, Red Anne of all the chests in the world, and One-Eye finally sees with both eyes… but he shoots at everything he sees.',
    'The seagulls have deserted the port. Even they no longer trust what glitters.']),
  dragons: K(['La montagne des Dragons gronde depuis que l’éclat est tombé dans sa plus haute cheminée. Les Dragons n’ont jamais eu besoin de miroir : ils savent déjà qu’ils sont magnifiques.',
    'Cendrine couve un œuf qui n’éclôt jamais, Gruk empile un trésor qui ne suffit jamais, et Vorlag Cœur-de-braise veut être le dernier dragon, le seul, le plus grand.',
    'Dans la montagne, tout le monde convoite quelque chose. Et personne ne se demande qui a fait tomber le miroir.'],
  ['The Dragon mountain has rumbled ever since the shard fell into its highest chimney. Dragons never needed a mirror: they already know they are magnificent.',
    'Cendrine broods an egg that never hatches, Gruk piles up a treasure that is never enough, and Vorlag Emberheart wants to be the last dragon, the only one, the greatest.',
    'In the mountain, everyone covets something. And nobody asks who made the mirror fall.']),
};

/** Avant le 1er combat contre un héros : son histoire ; après la 1re victoire : l'indice qu'il laisse. */
export const STORY2: Record<string, { ctx: string; clue: string }> = {
  fe_morgane: { ctx: L('Un éclat de miroir pend au cou de Morgane. Il lui montre la fée la plus belle du monde, couronnée par tous, c’est-à-dire elle. Depuis, elle jette le mauvais œil à quiconque brille plus qu’elle. Toi, tu brilles un peu.', 'A mirror shard hangs round Morgan’s neck. It shows her the fairest fairy in the world, adored by all, which is to say herself. Since then she hexes anyone who shines more than she does. You shine a little.'),
    clue: L('L’éclat fendu tombe dans ta main. Au dos, le verre est brut et tranchant, taillé dans un miroir immense. « Il m’a dit tout ce que je voulais entendre, soupire Morgane. Un vrai miroir ne fait jamais ça. »', 'The cracked shard falls into your hand. On the back, the glass is raw and sharp, cut from an immense mirror. “It told me everything I wanted to hear,” sighs Morgan. “A real mirror never does that.”') },
  fe_titania: { ctx: L('Titania n’a regardé son éclat qu’une seule nuit : il lui a montré un royaume endormi, paisible, parfait. Depuis, elle saupoudre ses fées de poudre de sommeil. Les fées ronflent et la reine sourit.', 'Titania looked into her shard for a single night: it showed her a sleeping kingdom, peaceful, perfect. Since then she sprinkles her fairies with sleeping dust. The fairies snore and the queen smiles.'),
    clue: L('Titania tremble : « La voix dans l’éclat avait la mienne. Mais elle ne riait jamais. Une voix ne rit pas quand elle n’a pas de bouche. »', 'Titania trembles: “The voice in the shard sounded like mine. But it never laughed. A voice doesn’t laugh when it has no mouth.”') },
  fe_pic: { ctx: L('Pic a volé trois éclats dans les manches de ses voisines et en cache un dernier dans son chapeau. Dans chacun, un public immense l’applaudit à tout rompre. Il n’a plus qu’une idée : jouer devant tout le monde, tout le temps.', 'Pic has stolen three shards from his neighbours’ sleeves and hides a last one in his hat. In each, a huge audience applauds him wildly. He has only one idea left: to perform in front of everyone, all the time.'),
    clue: L('Pic dépose ses éclats sur la table, côte à côte : ils s’emboîtent. « Les arêtes se rejoignent, dit-il, comme un puzzle. Il y en a d’autres, un peu partout, et ils veulent se retrouver. »', 'Pic lays his shards side by side on the table: they fit together. “The edges match,” he says, “like a puzzle. There are others, all over, and they want to find each other.”') },
  sa_sssak: { ctx: L('Sssak chasse depuis une semaine la plus grosse proie du monde, que son éclat lui montre dans les roseaux. Il ne l’a jamais attrapée. Il n’a pas remarqué que ses fléchettes visent toujours son propre reflet.', 'Sssak has been hunting the biggest prey in the world for a week, which his shard shows him in the reeds. He has never caught it. He hasn’t noticed that his darts always aim at his own reflection.'),
    clue: L('En suivant la lumière de l’éclat, Sssak a pisté quelque chose : chaque reflet du marais pointe vers le même endroit, tout au bout du monde. « Un chasseur reconnaît une piste, dit-il. Celle-ci mène à quelqu’un qui nous regarde. »', 'Following the shard’s light, Sssak has tracked something: every reflection in the marsh points to the same spot, at the very edge of the world. “A hunter knows a trail,” he says. “This one leads to someone who is watching us.”') },
  sa_vieille_ecaille: { ctx: L('Vieille Écaille garde le plus beau rocher du marais, qu’un éclat inonde d’un soleil sans fin. Elle ne veut plus que personne s’y réchauffe. Les petits sauriens grelottent à l’ombre.', 'Old Scale guards the finest rock in the marsh, which a shard bathes in an endless sun. She no longer wants anyone to warm themselves there. The little Saurians shiver in the shade.'),
    clue: L('Le rocher refroidit d’un coup. « L’éclat ne chauffait pas, murmure Vieille Écaille. Il buvait ma chaleur, et celle de tous les autres. Ces morceaux de verre ont faim. »', 'The rock cools all at once. “The shard wasn’t warming me,” murmurs Old Scale. “It was drinking my warmth, and everyone else’s. These pieces of glass are hungry.”') },
  sa_ixa: { ctx: L('Ixa refuse de muer depuis qu’elle s’est vue dans son éclat : une peau parfaite, sans une rayure. Sa peau se tend, se craquelle, et elle jure que tout va bien.', 'Ixa has refused to molt ever since she saw herself in her shard: perfect skin, without a scratch. Her skin tightens, cracks, and she swears everything is fine.'),
    clue: L('La vieille peau tombe, et dedans Ixa retrouve un petit éclat collé. « Ces éclats ne sont pas du verre ordinaire, dit-elle. Ce sont les restes d’une grande silhouette, qui a voulu tout garder sans jamais rien changer. »', 'The old skin falls away, and inside it Ixa finds a tiny shard stuck. “These aren’t ordinary glass,” she says. “They are what is left of a great silhouette, which wanted to keep everything without ever changing.”') },
  pi_barbe_grise: { ctx: L('Barbe-Grise voit dans son éclat son galion plaqué d’or, cent vaisseaux derrière lui, et le monde qui lui fait la révérence. Dans la réalité, son rafiot prend l’eau et son équipage a faim.', 'In his shard, Graybeard sees his gold-plated galleon, a hundred ships behind him, and the world bowing. In reality, his tub leaks and his crew is hungry.'),
    clue: L('Barbe-Grise retourne l’éclat : une carte marine y est gravée, avec une île en forme de cadre. « Une île du Miroir, dit-il. Un endroit qui n’était sur aucune de mes cartes. »', 'Graybeard turns the shard over: a sea chart is etched on it, with an island shaped like a frame. “A Mirror Isle,” he says. “A place that was on none of my charts.”') },
  pi_anne: { ctx: L('Anne la Rouge a pillé quatre navires et un marché aux poissons pour remplir un coffre que son éclat lui montre sans fond. Elle n’a plus d’amis, mais une montagne de pièces à compter. Seule.', 'Red Anne has plundered four ships and a fish market to fill a chest her shard shows her as bottomless. She has no friends left, but a mountain of coins to count. Alone.'),
    clue: L('Dans son registre, Anne a noté tous les éclats qu’elle a vus passer : douze lignes, et sur chacune la même note, d’une écriture élégante : « à rassembler ». « De qui est cette écriture ? » demande-t-elle.', 'In her ledger, Anne wrote down every shard she saw go by: twelve lines, and on each the same note, in elegant handwriting: “to be gathered”. “Whose handwriting is this?” she asks.') },
  pi_borgne: { ctx: L('Le Borgne a coincé un éclat dans son bandeau : il voit enfin de ses deux yeux ! Du coup, il tire sur tout, y compris la mouette qui le surveille et le perroquet qui se plaint.', 'One-Eye has wedged a shard into his eyepatch: at last he sees with both eyes! As a result he fires at everything, including the seagull watching him and the parrot who complains.'),
    clue: L('Le Borgne retire l’éclat et regarde à travers : derrière chaque reflet, une silhouette de verre brisé l’observe en silence. « Je ne suis pas fou, jure-t-il. Elle me regardait de l’intérieur. »', 'One-Eye takes out the shard and looks through it: behind each reflection, a silhouette of broken glass watches in silence. “I’m not mad,” he swears. “It was watching me from the inside.”') },
  dr_cendrine: { ctx: L('Cendrine couve un œuf depuis un mois : dans son éclat, il est sur le point d’éclore en un dragon aussi grand qu’une montagne. Dans la réalité, elle ne l’a pas lâché depuis des semaines, et le petit dragon dedans s’impatiente.', 'Cendrine has been brooding an egg for a month: in her shard, it is about to hatch into a dragon as big as a mountain. In reality, she hasn’t let go of it for weeks, and the little dragon inside is getting impatient.'),
    clue: L('L’œuf éclôt. Dans la coquille, le petit dragon tousse un éclat de verre minuscule. « Il y en a douze, dit Cendrine, comme les douze pointes d’une couronne. Quelqu’un attend de les assembler. »', 'The egg hatches. In the shell, the baby dragon coughs up a tiny piece of glass. “There are twelve,” says Cendrine, “like the twelve points of a crown. Someone is waiting to put them together.”') },
  dr_gruk: { ctx: L('Gruk le Rusé a empilé de l’or jusqu’au plafond, puis il a regardé son éclat : il y a vu une montagne d’or encore plus grande. Maintenant, il fouille les poches de ses propres sujets.', 'Gruk the Sly has piled gold up to the ceiling, then looked into his shard: he saw an even bigger mountain of gold. Now he picks the pockets of his own subjects.'),
    clue: L('Gruk consulte sa liste, l’air sombre : « Douze éclats, douze héros. Douze envies de plus pour la grosse silhouette dans le verre. Elle compte sur nous pour nous battre entre nous. »', 'Gruk reads his list, grim: “Twelve shards, twelve heroes. Twelve more desires for the big silhouette in the glass. She’s counting on us to fight each other.”') },
  dr_vorlag: { ctx: L('Vorlag Cœur-de-braise se croit le dernier vrai dragon : son éclat le lui répète chaque matin. Il a chassé tous les autres du sommet, même sa vieille tante. Perché seul sur son rocher, il se trouve magnifique.', 'Vorlag Emberheart believes he is the last true dragon: his shard tells him so every morning. He has driven all the others from the summit, even his old aunt. Perched alone on his rock, he finds himself magnificent.'),
    clue: L('Libéré, Vorlag rugit doucement : « Celle qui nous a envoyé les éclats n’est pas l’Éclipse. C’est son reflet : tout ce qu’elle a laissé en tombant. Il a faim de désirs. Et il t’attend, au bout des douze. »', 'Freed, Vorlag growls softly: “Whoever sent us the shards is not the Eclipse. It is her reflection: everything she left behind when she fell. It hungers for desires. And it waits for you, at the end of the twelve.”') },
};

/** Suite dans le royaume après la 1re victoire sur un héros : deux textes (illustrés chap_<héros>_1 et _2). */
export const CHAPTER2: Record<string, [string[], string[]]> = {
  fe_morgane: [['Dans la clairière aux champignons, les fées rangent leurs miroirs de poche, un à un. Morgane fait un compliment à sa voisine. Les pâquerettes s’évanouissent de surprise.', 'Morgane garde l’éclat fendu au creux de sa main : « Pour me rappeler que le plus joli reflet, c’est celui qui rit. »'],
    ['In the mushroom glade, the fairies put away their pocket mirrors, one by one. Morgan pays her neighbour a compliment. The daisies faint with surprise.', 'Morgan keeps the cracked shard in the hollow of her hand: “To remind me that the prettiest reflection is the one that laughs.”']],
  fe_titania: [['Dans le palais-fleur, les fées bâillent, s’étirent et se réveillent une à une. Titania les compte, soulagée : il en manque une, la plus lève-tard, qui dort encore.', 'La reine te glisse une fiole de poudre de rêve : « Pour les nuits où tu rêveras mal. Mais pas pour tes jours. »'],
    ['In the flower palace, the fairies yawn, stretch and wake up one by one. Titania counts them, relieved: one is missing, the latest riser, still asleep.', 'The queen slips you a vial of dream dust: “For the nights you dream badly. But not for your days.”']],
  fe_pic: [['Sur la scène, Pic rend les éclats volés à leurs propriétaires, un par un, en s’inclinant. Le public, dix fées en pyjama, applaudit sincèrement. Pic en pleurerait presque.', 'Dans les coulisses, l’éclat caché dans le chapeau de Pic a fondu en une flaque d’argent qui coule vers l’horizon, comme appelée.'],
    ['On stage, Pic returns the stolen shards to their owners, one by one, bowing. The audience, ten fairies in pyjamas, applauds sincerely. Pic almost cries.', 'Backstage, the shard hidden in Pic’s hat has melted into a puddle of silver that flows towards the horizon, as if called.']],
  sa_sssak: [['Sssak range ses fléchettes et mange un vrai poisson, avec bonheur. Les petits sauriens reviennent dans les roseaux, intrigués.', 'Sssak trace dans la vase la piste des reflets : des centaines de lignes brillantes, qui se rejoignent toutes bien au-delà de l’horizon.'],
    ['Sssak puts away his darts and eats a real fish, happily. The little Saurians return to the reeds, curious.', 'Sssak traces the trail of reflections in the mud: hundreds of shining lines, all meeting far beyond the horizon.']],
  sa_vieille_ecaille: [['Le rocher chaud est de nouveau ouvert à tous. Les petits sauriens s’y entassent en rang d’oignons, et Vieille Écaille ferme les yeux, enfin tranquille.', 'Au bord du marais, le soleil se couche pour de bon. La vieille gardienne sourit : elle avait oublié que la nuit pouvait être douce.'],
    ['The warm rock is open to all again. The little Saurians pile onto it in rows, and Old Scale closes her eyes, finally at peace.', 'At the edge of the marsh, the sun sets for good. The old warden smiles: she had forgotten that night could be gentle.']],
  sa_ixa: [['Ixa mue enfin, au milieu du village : une peau immense et transparente, que les enfants s’amusent à porter comme un manteau de fantôme.', 'Dans la peau abandonnée, Ixa trouve un cordon d’argent qui monte vers le ciel, comme le fil d’un cerf-volant très, très lointain.'],
    ['Ixa finally molts, in the middle of the village: an immense, transparent skin, which the children play at wearing like a ghost’s cloak.', 'In the discarded skin, Ixa finds a silver cord rising to the sky, like the string of a very, very distant kite.']],
  pi_barbe_grise: [['Barbe-Grise jette l’éclat par-dessus bord, et la mer lui apparaît enfin pour ce qu’elle est : immense, belle et bleue. Il ramène son équipage au port en chantant.', 'Dans la cabine, la carte aux mille îles est dépliée sur la table. Une seule est dessinée en cadre vide, au milieu des flots.'],
    ['Graybeard throws the shard overboard, and the sea finally appears to him as it is: immense, beautiful and blue. He sails his crew back to port, singing.', 'In the cabin, the chart of a thousand islands is unfolded on the table. One alone is drawn as an empty frame, amid the waves.']],
  pi_anne: [['Anne la Rouge rend le butin aux marchands et aux mouettes, en grommelant. Sa pile d’or fond, mais ses amis reviennent, un à un.', 'Elle te donne son registre : « Cherche la même écriture sur l’île au cadre. Celui qui l’a tracée n’a jamais rien volé… il se contente d’attendre. »'],
    ['Red Anne returns the loot to merchants and seagulls, grumbling. Her pile of gold shrinks, but her friends come back, one by one.', 'She gives you her ledger: “Look for the same handwriting on the island with the frame. Whoever wrote it never stole a thing… he just waits.”']],
  pi_borgne: [['Le Borgne range ses canons et retourne à son passe-temps préféré : tirer sur des bouteilles vides. Il en rate neuf sur dix, et il adore ça.', 'Au bord de la falaise, il pointe sa longue-vue vers l’horizon : très loin, un éclat plus grand que les autres brille comme une étoile en plein jour.'],
    ['One-Eye puts away his cannons and returns to his favourite pastime: shooting at empty bottles. He misses nine out of ten, and loves it.', 'On the cliff edge, he points his spyglass at the horizon: very far away, a shard bigger than the others shines like a star in broad daylight.']],
  dr_cendrine: [['Le petit dragon, tout rose, sort de sa coquille en éternuant une volute de fumée. Cendrine rit aux éclats, pleure un peu, et rit encore.', 'Cendrine accroche l’éclat de verre au cou du dragonnet comme un petit pendentif : « Pour qu’il se souvienne que les reflets, ça ne se mange pas. »'],
    ['The little dragon, all pink, steps out of its shell sneezing a puff of smoke. Cendrine bursts out laughing, cries a little, and laughs again.', 'Cendrine hangs the piece of glass round the hatchling’s neck like a tiny pendant: “So he remembers that reflections can’t be eaten.”']],
  dr_gruk: [['Gruk ouvre ses coffres et distribue des pièces à ses sujets, qui n’en reviennent pas. Il se promet de les reprendre ensuite, mais il n’a pas l’air convaincu.', 'Sur la porte du trésor, Gruk accroche une pancarte griffonnée. Personne ne sait lire, mais les kobolds font poliment la queue.'],
    ['Gruk opens his chests and hands coins to his subjects, who can’t believe it. He promises himself he’ll take them back later, but he doesn’t sound convinced.', 'On the treasure door, Gruk hangs a scribbled sign. Nobody can read, but the kobolds politely queue up.']],
  dr_vorlag: [['Les dragons exilés reviennent au sommet, l’un après l’autre, la queue basse. Vorlag leur fait de la place sur son rocher : « Il y a assez de ciel pour tout le monde. »', 'Au loin, au-delà de douze pics, une lueur argentée palpite au sommet d’une tour que personne n’a jamais vue : le reflet se prépare.'],
    ['The exiled dragons return to the summit, one after the other, tails low. Vorlag makes room for them on his rock: “There’s enough sky for everyone.”', 'Far away, beyond twelve peaks, a silver glow pulses atop a tower no one has ever seen: the reflection is getting ready.']],
};

/** Rebondissement : les douze héros vaincus, le Reflet se dévoile. */
export const REVEAL2: Ln[] = [
  { img: 'histoire_reflet', text: L('Le douzième éclat se fend et s’élève, comme les onze autres, tous attirés vers le même point. Dans un grand cadre vide, au bout d’une salle sans fin, une silhouette de verre brisé se redresse et sourit sans bouche.', 'The twelfth shard cracks and rises, like the eleven others, all drawn towards the same point. In a great empty frame, at the end of an endless hall, a silhouette of broken glass stands up and smiles without a mouth.') },
  { img: '', boss: true, text: L('Douze désirs, douze éclats… Tu as fait mon travail mieux que moi : tu les as rassemblés, et tu les as même nettoyés.', 'Twelve desires, twelve shards… You did my work better than I could: you gathered them, and even cleaned them.') },
  { img: '', boss: true, text: L('Je suis ce que l’Éclipse a laissé derrière elle : son reflet. Sans corps ni nom, je me nourris de ce que chacun désire. Il me manquait seulement de quoi redevenir entière.', 'I am what the Eclipse left behind: her reflection. With no body and no name, I feed on what everyone desires. All I lacked was a way to become whole again.') },
  { img: 'histoire_salle', text: L('Le Reflet de l’Éclipse t’attend. Il mêle les cartes des quatre peuples lointains… et dans ses éclats, tu te vois, toi, en plus sombre.', 'The Eclipse’s Reflection awaits. It mixes the cards of the four distant peoples… and in its shards, you see yourself, only darker.') },
];
/** Après la victoire contre le Reflet. */
export const EPILOGUE2: Ln[] = [
  { img: 'histoire_verite', text: L('Le Reflet se brise en mille morceaux, et les douze éclats se rejoignent dans les airs. Ils forment un grand miroir sans une fissure, qui ne montre plus que la vérité.', 'The Reflection shatters into a thousand pieces, and the twelve shards join together in mid-air. They form a great mirror without a single crack, which now shows only the truth.') },
  { img: 'histoire_banquet', text: L('Chaque héros s’y regarde, un peu penaud : Morgane sans sa couronne, Anne sans son or, Vorlag sans son trône. Tous éclatent de rire. Les dix peuples se retrouvent pour une fête où Pic fait des tours, Gruk compte les couverts, et Zog propose des feux d’artifice. Personne n’est rassuré.', 'Each hero looks into it, a little sheepish: Morgan without her crown, Anne without her gold, Vorlag without his throne. They all burst out laughing. The ten peoples gather for a feast where Pic does tricks, Gruk counts the cutlery, and Zog suggests fireworks. Nobody feels reassured.') },
  { img: 'histoire_gloire', text: L('Les éclats sont rassemblés, le miroir est vrai, et ton nom brille dans toutes les chroniques. Bravo, champion des deux crépuscules !', 'The shards are gathered, the mirror is true, and your name shines in every chronicle. Well done, champion of both twilights!') },
];

/** Réveil d'un héros libéré : 1er et 2e (n < 3), 3e (le secret des éclats), puis les suivants. */
export const wake2 = (name: string, n: number): { text: string; extra?: { img: string; text: string } } =>
  n < 3 ? { text: L(`Le Cœur de ${name} est tombé. L’éclat à son cou se fend en étoile et le reflet doré s’y éteint. ${name} cligne des yeux, comme au sortir d’un long rêve.`, `${name}’s Heart has fallen. The shard at their neck cracks into a star and the golden reflection fades. ${name} blinks, as if waking from a long dream.`) }
    : n === 3 ? { text: L(`Le Cœur de ${name} est tombé, et pour la troisième fois, l’éclat se fendille. Cette fois, tu le vois enfin : un éclat de miroir au bout d’un cordon, qui renvoie à chacun l’image de ce qu’il désire.`, `${name}’s Heart has fallen, and for the third time, the shard cracks. This time, you finally see it: a mirror shard on a cord, giving back to everyone the image of what they desire.`),
      extra: { img: 'histoire_secret', text: L('Les héros ne sont pas tes ennemis. Ils sont aveuglés par leur éclat, qui leur montre sans cesse ce qu’ils désirent. Aucune lame ne le brise : il ne se fend que lorsque le héros tombe en duel. Chaque victoire en libère un… et rassemble un éclat de plus dans ta besace.', 'The heroes are not your enemies. They are blinded by their shard, which endlessly shows them what they desire. No blade can break it: it only cracks when the hero falls in a duel. Each victory frees one… and gathers one more shard in your satchel.') } }
      : { text: L(`Le Cœur de ${name} est tombé : l’éclat se fend en étoile et le reflet doré s’éteint. L’envoûtement du désir se dissipe, et tu ramasses l’éclat. ${name} est libre.`, `${name}’s Heart has fallen: the shard cracks into a star and the golden reflection fades. The spell of desire fades, and you pick up the shard. ${name} is free.`) };

/** Narration ajoutée avant un combat selon ce que le joueur a compris (1 : un reflet d'argent ; 2 : l'éclat). */
export const more2 = (name: string, k: number) => k === 1
  ? L(` Quand ${name} lève les yeux vers toi, un reflet d’argent y passe. Le même que chez ton dernier adversaire.`, ` When ${name} looks up at you, a silver glint crosses their eyes. The same as in your last opponent’s.`)
  : k === 2 ? L(` Un éclat de miroir pend au cou de ${name} et luit d’un reflet doré : l’envoûtement du désir. Seule une défaite en duel peut le briser.`, ` A mirror shard hangs from ${name}’s neck and gleams with a golden reflection: the spell of desire. Only a defeat in a duel can break it.`) : '';

/** Fin du chapitre d'un royaume : les trois héros sont libres (left = éclats encore brillants ailleurs). */
export const free2 = (kingdom: string, left: number) => left > 0
  ? L(`Les trois héros du royaume des ${kingdom} sont libres. Mais au loin, au-dessus des autres royaumes, ${left} éclat${left > 1 ? 's' : ''} scintille${left > 1 ? 'nt' : ''} encore.`, `The three heroes of the ${kingdom} kingdom are free. But far away, above the other kingdoms, ${left} shard${left > 1 ? 's' : ''} still glitter${left > 1 ? '' : 's'}.`)
  : L(`Les trois héros du royaume des ${kingdom} sont libres. Dans tout le pays, plus un seul éclat ne scintille… sauf un reflet, tout là-bas, plus grand que tous les autres.`, `The three heroes of the ${kingdom} kingdom are free. Across the land, not a single shard glitters any more… except one reflection, far away, bigger than all the others.`);
