// Appels à l'API de l'espace admin (/api/admin/…), avec le jeton de session du jeu (même localStorage).

const TOKEN_KEY = 'crepuscule.token';

export type Json = Record<string, any>;

/** Erreur d'API : message lisible et statut HTTP (401 : pas connecté, 403 : pas admin). */
export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

/**
 * Appelle une route de l'admin : GET sans corps, POST avec un corps JSON.
 *
 * @param path  chemin après /api/admin/ (avec sa requête éventuelle)
 * @param body  corps envoyé en POST
 */
export async function api<T = Json>(path: string, body?: Json): Promise<T> {
    const token = localStorage.getItem(TOKEN_KEY);
    const response = await fetch(`api/admin/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new ApiError(data.error ?? `Erreur ${response.status}`, response.status);
    }

    return data as T;
}

/** Pseudo du compte connecté (route du jeu /api/account), pour l'en-tête ; vide en cas d'échec. */
export async function currentPseudo(): Promise<string> {
    const token = localStorage.getItem(TOKEN_KEY);

    try {
        const response = await fetch('api/account', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
        const data = await response.json();

        return String(data.pseudo ?? '');
    } catch {
        return '';
    }
}
