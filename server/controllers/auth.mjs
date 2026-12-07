// Contrôleur des accès aux comptes.
import { tr, send, readBody, ipOf, deviceOf } from '../http/respond.mjs';
import { BASE } from '../config.mjs';

/** Traduit le résultat du service de comptes en réponse HTTP. */
function sendAuthResult(req, res, result) {
  const errors = {
    pseudo_invalid: [400, "pseudo",
      "Pseudo : 3 à 20 lettres, chiffres, - ou _.", "Username: 3 to 20 letters, digits, - or _."],
    email_invalid: [400, "email",
      "Cette adresse e-mail n’est pas valide.", "That email address isn’t valid."],
    password_invalid_field: [400, "mdp",
      "Mot de passe : au moins 6 caractères.", "Password: at least 6 characters."],
    pseudo_taken: [409, "pseudo",
      "Ce pseudo est déjà pris.", "That username is already taken."],
    email_taken: [409, "email",
      "Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».",
      "That address already has an account: log in, or use “Forgot your password”."],
    login: [401, null,
      "Pseudo ou mot de passe incorrect.", "Wrong username or password."],
    banned: [403, null,
      "Ce compte est suspendu.", "This account is suspended."],
    code_bad_field: [401, "code",
      "Code incorrect.", "Wrong code."],
    code_expired_field: [410, "code",
      "Code périmé : demandes-en un nouveau.", "Code expired: ask for a new one."],
    code_bad: [401, null,
      "Code incorrect.", "Wrong code."],
    code_expired: [410, null,
      "Code périmé : demandes-en un nouveau.", "Code expired: ask for a new one."],
    no_question: [404, null,
      "Pas de question secrète pour ce compte : contacte un admin.",
      "No security question for this account: contact an admin."],
    password_invalid: [400, null,
      "Mot de passe : au moins 6 caractères.", "Password: at least 6 characters."],
    answer_wrong: [401, null,
      "Mauvaise réponse.", "Wrong answer."],
    recent: [429, null,
      "Code déjà envoyé : attends une minute avant d’en redemander un.",
      "Code already sent: wait a minute before asking again."],
    password_wrong_field: [401, "mdp",
      "Mot de passe incorrect.", "Wrong password."],
    email_used: [409, "email",
      "Cette adresse est déjà utilisée par un autre compte.", "That address is already used by another account."],
    old_wrong: [401, null,
      "Mot de passe actuel incorrect.", "Current password is wrong."],
    new_password_invalid: [400, null,
      "Nouveau mot de passe : au moins 6 caractères.", "New password: at least 6 characters."],
    password_wrong: [401, null,
      "Mot de passe incorrect.", "Wrong password."],
    question_short: [400, null,
      "Choisis une question.", "Pick a question."],
    answer_short: [400, null,
      "Réponse trop courte.", "Answer too short."],
  };
  if (!result.error) {
    return send(res, 200, result.data);
  }
  const [status, field, fr, en] = errors[result.error];
  const body = { error: tr(req, fr, en) };
  if (field) {
    body.field = field;
  }
  return send(res, status, body);
}


/** Crée les gestionnaires d'authentification. @param {object} services Services. @returns {object} Gestionnaires. */
export function createAuthController(services) {
  const auth = services.auth;
  async function context(req) {
    const site = process.env.SITE_URL ||
      `${req.headers['x-forwarded-proto'] ?? 'https'}://${req.headers.host}${BASE}`;
    return {
      ip: ipOf(req),
      device: deviceOf(req),
      mail: { en: String(req.headers['x-lang'] ?? '').toLowerCase() === 'en', site },
    };
  }
  async function publicAction(req, res, { route }) {
    const body = await readBody(req);
    return sendAuthResult(req, res, await auth[route](body, await context(req)));
  }
  async function available(req, res) {
    return send(res, 200, await auth.available(await readBody(req)));
  }
  async function accountAction(req, res, { route, auth: session }) {
    const ctx = await context(req);
    const actions = {
      resend: async () => auth.resend(session.u, ctx),
      logout: async () => auth.logout(session.u, session.secret, ctx),
      password: async () => auth.password(session.u, session.secret, await readBody(req), ctx),
      secret: async () => auth.secret(session.u, await readBody(req), ctx),
      email: async () => auth.email(session.u, await readBody(req), ctx),
      verify: async () => {
        const body = session.u.emailOk ? {} : await readBody(req);
        return auth.verify(session.u, body, ctx);
      },
    };
    return sendAuthResult(req, res, await actions[route]());
  }
  return { publicAction, available, accountAction };
}
