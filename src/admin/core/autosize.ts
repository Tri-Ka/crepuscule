// Zones de texte de l'admin à la hauteur de leur contenu (plus de barre de défilement dans un champ de récit).
//
// Chrome et Edge le font en CSS (field-sizing: content, style.css). Ailleurs, ce module mesure le texte : à chaque
// frappe, et pour chaque zone ajoutée à la page (les vues sont redessinées en innerHTML).

/** Le navigateur ajuste-t-il seul la hauteur (field-sizing) ? */
const NATIVE = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');

/**
 * Donne à une zone de texte la hauteur de son contenu (une zone cachée, qui ne se mesure pas, est laissée telle quelle).
 *
 * @param area  zone de texte
 */
function fitArea(area: HTMLTextAreaElement): void {
    if (!area.offsetParent) return;
    const border = area.offsetHeight - area.clientHeight;
    area.style.height = 'auto';
    area.style.height = `${area.scrollHeight + border}px`;
}

/** Ajuste toutes les zones de texte contenues dans un élément. */
function fitAll(root: ParentNode): void {
    root.querySelectorAll('textarea').forEach(fitArea);
}

/** Branche l'ajustement automatique sur toute la page de l'admin (à appeler une fois, au démarrage). */
export function autosizeTextareas(): void {
    if (NATIVE) return;

    document.addEventListener('input', (event) => {
        if (event.target instanceof HTMLTextAreaElement) fitArea(event.target);
    });
    // zone montrée plus tard (onglet, langue) : ajustée quand on y entre
    document.addEventListener('focusin', (event) => {
        if (event.target instanceof HTMLTextAreaElement) fitArea(event.target);
    });
    new MutationObserver(() => fitAll(document)).observe(document.body, { childList: true, subtree: true });
    fitAll(document);
}
