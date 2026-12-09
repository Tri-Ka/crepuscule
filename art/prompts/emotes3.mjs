// Une émote (re)dessinée pour les 10 factions sur une planche de 5 × 2 : « rire » (rire moqueur, remplace
// « Waouh ») ou « oups » (la boulette, redessinée : l'ancienne avait l'air timide).
// Chaque case reprend la mascotte de la planche d'émotes de sa faction (art/planches/emotes-<faction>.png).
// Usage : node art/prompts/emotes3.mjs rire|oups  → art/prompts/emotes3-<id>.txt et art/planches/emotes3-<id>.json
//         node art/generer-planches.mjs emotes3-<id>
import fs from 'node:fs';

/** Factions dans l'ordre des cases (de gauche à droite, rangée du haut puis du bas). */
const FACTIONS = ['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons', 'fees', 'sauriens', 'pirates', 'dragons'];

/** Libellé et pose de chaque émote. */
const EMOTES = {
    rire: {
        nom: '« Ha ha ! », rire moqueur',
        pose: "La mascotte se moque franchement de l'adversaire : elle pointe le spectateur du doigt d'une main et se tient le ventre de l'autre, pliée de rire, bouche grande ouverte, yeux plissés, petites larmes de rire au coin des yeux ; petites marques de rire (traits courts) autour de la tête.",
    },
    oups: {
        nom: '« Oups… », la boulette',
        pose: "La mascotte vient de faire une grosse bêtise : son arme ou son objet fétiche se brise ou lui échappe des mains et tombe à ses pieds ; elle se prend la tête à deux mains, yeux écarquillés, dents serrées en grimace « iiih », épaules remontées. Ni rougeur sur les joues, ni main devant les yeux, ni air timide : c'est la maladresse, pas la gêne.",
    },
};

const id = process.argv[2];
const emote = EMOTES[id];
if (!emote) throw new Error(`Émote inconnue : ${id} (rire ou oups)`);
const tag = `emotes3-${id}`;

const refs = FACTIONS.map((f) => `art/planches/emotes-${f}.png`).join(', ');

const txt = `Génère UNE SEULE image avec ton outil de génération d'images. Ouvre d'abord et regarde attentivement les images de référence ${refs} : ce sont les planches d'émotes déjà faites pour le jeu de cartes original « Crépuscule », une planche par faction, chacune avec sa mascotte. Tu dois dessiner UNE nouvelle émote pour chacune de ces dix mascottes, dans EXACTEMENT le même style, les mêmes couleurs et le même personnage que sur sa planche de référence. Enregistre l'image exactement à art/planches/${tag}.png (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 5 colonnes × 2 rangées, 10 cases carrées de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Le fond de CHAQUE case est un aplat uni MAGENTA PUR (#FF00FF), sans dégradé, sans ombre portée, sans décor. Un seul sujet par case, centré, occupant environ 80 % de la case, entièrement à l'intérieur. N'utilise aucune teinte rose ou magenta dans les sujets. Aucun texte, aucune lettre, aucun chiffre.

Cases (dans l'ordre, rangée du haut de gauche à droite, puis rangée du bas) : la mascotte de ${FACTIONS.map((f, i) => `${i + 1}. ${f}`).join(', ')} — chacune exactement comme sur sa planche de référence.

Émote : ${emote.nom}. ${emote.pose} Chaque mascotte a exactement deux bras (ou deux pattes avant pour le dragonnet).

Style : autocollant d'émote de jeu mobile casual, cartoon comique très expressif, grosse tête, contours sombres épais, aplats vifs, ombrage doux, reflets brillants. Cadrage buste (tête et bras bien visibles), expression exagérée et lisible même en petit.

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`;

fs.writeFileSync(`art/prompts/${tag}.txt`, txt);
fs.writeFileSync(
    `art/planches/${tag}.json`,
    JSON.stringify({
        cols: 5,
        rows: 2,
        dir: 'decor',
        key: '#ff00ff',
        square: false,
        inset: 0.02,
        trim: true,
        webSize: 384,
        cards: FACTIONS.map((f) => `emote_${f}_${id}`),
    }),
);
console.log(`art/prompts/${tag}.txt`);
