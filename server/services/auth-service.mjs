// Authentification, sessions et gestion des identifiants des comptes.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { codeMail, mailEnabled, sendMail } from '../mail.mjs';
import { MAX_TOKENS } from '../config.mjs';

const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const CODE_MS = 30 * 60_000;
const CODE_TRIES = 5;
const RESEND_MS = 60_000;

/** Crée le service des comptes. @param {object} deps Dépendances. @returns {object} Méthodes du service. */
export function createAuthService({ repos }) {
    const hashOf = async (mdp, salt) => scryptSync(mdp, Buffer.from(salt, 'hex'), 64).toString('hex');
    async function checkPassword(u, mdp) {
        const a = Buffer.from(await hashOf(mdp, u.salt), 'hex');
        const b = Buffer.from(u.hash, 'hex');
        return a.length === b.length && timingSafeEqual(a, b);
    }
    async function setPassword(u, mdp) {
        u.salt = randomBytes(16).toString('hex');
        u.hash = await hashOf(String(mdp), u.salt);
    }
    const validPassword = async (mdp) => String(mdp).length >= 6 && String(mdp).length <= 200;
    async function newToken(u) {
        const t = randomBytes(32).toString('hex');
        u.tokens = [{ t, at: Date.now() }, ...(u.tokens ?? [])].slice(0, MAX_TOKENS);
        return t;
    }
    const tokenFor = async (u, secret) => `${encodeURIComponent(u.pseudo)}.${secret}`;
    async function userFromAuth(authorization) {
        const m = /^Bearer (.+)\.([0-9a-f]{64})$/.exec(authorization ?? '');
        if (!m) {
            return null;
        }
        const u = await repos.users.get(decodeURIComponent(m[1]));
        if (!u || u.banned) {
            return null;
        }
        const ok = (u.tokens ?? []).some(
            (x) => x.t.length === m[2].length && timingSafeEqual(Buffer.from(x.t), Buffer.from(m[2])),
        );
        return ok ? { u, secret: m[2] } : null;
    }
    async function available({ pseudo, email }) {
        const out = {};
        if (pseudo !== undefined) {
            const value = String(pseudo).trim();
            if (!PSEUDO_RE.test(value)) {
                out.pseudo = 'invalid';
            } else {
                out.pseudo = (await repos.users.get(value)) ? 'taken' : 'free';
            }
        }
        if (email !== undefined) {
            const value = await normEmail(email);
            if (!value) {
                out.email = 'invalid';
            } else {
                out.email = (await repos.users.getByEmail(value)) ? 'taken' : 'free';
            }
        }
        return out;
    }
    async function loadSave(user, ip, device) {
        await touch(user, ip);
        await repos.users.save(user);
        await repos.events.log('session', user.pseudo, { ip, device });
        return { ...(await me(user)), trophies: user.trophies ?? 0, save: user.save, ver: user.saveVer ?? 0 };
    }
    async function normEmail(e) {
        const x = String(e ?? '')
            .trim()
            .toLowerCase();
        return x.length <= 120 && EMAIL_RE.test(x) ? x : '';
    }
    const normAnswer = async (a) =>
        String(a)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 100);
    async function userByLogin(login) {
        const l = String(login ?? '').trim();
        if (l.includes('@')) {
            const e = await normEmail(l);
            return e ? await repos.users.getByEmail(e) : null;
        }
        return PSEUDO_RE.test(l) ? await repos.users.get(l) : null;
    }
    async function newMailCode(u, kind) {
        const code = String(randomInt(1_000_000)).padStart(6, '0');
        const salt = randomBytes(16).toString('hex');
        u.codes = {
            ...(u.codes ?? {}),
            [kind]: { salt, h: await hashOf(code, salt), exp: Date.now() + CODE_MS, tries: 0, sent: Date.now() },
        };
        return code;
    }
    async function useCode(u, kind, code) {
        const c = u.codes?.[kind];
        if (!c || Date.now() > c.exp || c.tries >= CODE_TRIES) {
            return 'expired';
        }
        const a = Buffer.from(
            await hashOf(
                String(code ?? '')
                    .replace(/\D/g, '')
                    .slice(0, 6),
                c.salt,
            ),
            'hex',
        );
        const b = Buffer.from(c.h, 'hex');
        if (a.length === b.length && timingSafeEqual(a, b)) {
            delete u.codes[kind];
            return 'ok';
        }
        c.tries++;
        await repos.users.save(u);
        return c.tries >= CODE_TRIES ? 'expired' : 'bad';
    }
    const recentlySent = async (u, kind) => Date.now() - (u.codes?.[kind]?.sent ?? 0) < RESEND_MS;
    async function mailCode(u, kind, to, code, { en, site }) {
        if (!mailEnabled()) {
            console.log(`[mail] désactivé : code ${kind} pour ${u.pseudo} non envoyé`);
            return;
        }
        sendMail(codeMail({ to, pseudo: u.pseudo, code, kind, en, site }))
            .then(async () => await repos.events.log('mail', u.pseudo, { kind }))
            .catch(async (e) => {
                console.error('[mail]', e.message);
                await repos.events.log('mail_fail', u.pseudo, { kind, error: String(e.message).slice(0, 200) });
            });
    }
    const me = async (u) => ({
        pseudo: u.pseudo,
        role: u.role ?? 'joueur',
        secret: !!u.secretQ,
        email: u.email ?? null,
        emailOk: !!u.emailOk,
        mail: mailEnabled(),
    });
    const sessionPayload = async (u, secret) => ({
        token: await tokenFor(u, secret),
        ...(await me(u)),
        save: u.save,
        ver: u.saveVer ?? 0,
    });
    async function touch(u, ip) {
        u.lastSeen = new Date().toISOString();
        u.lastIp = ip;
    }
    async function createAccount(pseudo, email, password) {
        if (!PSEUDO_RE.test(pseudo)) {
            return { error: 'pseudo_invalid' };
        }
        const normalizedEmail = await normEmail(email);
        if (!normalizedEmail) {
            return { error: 'email_invalid' };
        }
        if (!(await validPassword(password))) {
            return { error: 'password_invalid_field' };
        }
        if (await repos.users.get(pseudo)) {
            return { error: 'pseudo_taken' };
        }
        if (await repos.users.getByEmail(normalizedEmail)) {
            return { error: 'email_taken' };
        }
        const user = { pseudo, email: normalizedEmail, emailOk: false };
        await setPassword(user, password);
        Object.assign(user, { created: new Date().toISOString(), tokens: [], save: null });
        const code = await newMailCode(user, 'verify');
        return { user, code };
    }

    async function findLoginAccount(pseudo, password, ip, device) {
        const user = await userByLogin(pseudo);
        if (!user || !(await checkPassword(user, password))) {
            if (user) {
                await repos.events.log('login_fail', user.pseudo, { ip, device });
            }
            return { error: 'login' };
        }
        return { user };
    }

    async function authenticate(route, { pseudo = '', mdp = '', email = '' }, context) {
        const { ip, device, mail } = context;
        const password = String(mdp);
        const account =
            route === 'register'
                ? await createAccount(String(pseudo).trim(), email, password)
                : await findLoginAccount(pseudo, password, ip, device);
        if (account.error) {
            return account;
        }
        const { user, code } = account;
        if (user.banned) {
            await repos.events.log('login_fail', user.pseudo, { ip, device, banned: true });
            return { error: 'banned' };
        }
        const secret = await newToken(user);
        await touch(user, ip);
        await repos.users.save(user);
        await repos.events.log(route, user.pseudo, { ip, device });
        if (code) {
            await mailCode(user, 'verify', user.email, code, mail);
        }
        return { data: await sessionPayload(user, secret) };
    }
    const register = async (body, context) => authenticate('register', body, context);
    const login = async (body, context) => authenticate('login', body, context);
    async function forgot({ login = '' }, { ip, mail }) {
        const u = await userByLogin(login);
        if (u && u.email && u.emailOk && !u.banned && !(await recentlySent(u, 'reset'))) {
            const code = await newMailCode(u, 'reset');
            await repos.users.save(u);
            await mailCode(u, 'reset', u.email, code, mail);
            await repos.events.log('forgot', u.pseudo, { ip });
        }
        return { data: { ok: true, mail: mailEnabled() } };
    }
    async function reset({ login = '', code = '', mdp = '' }, { ip, device }) {
        if (!(await validPassword(mdp))) {
            return { error: 'password_invalid_field' };
        }
        const u = await userByLogin(login);
        const r = u ? await useCode(u, 'reset', code) : 'bad';
        if (r !== 'ok') {
            return { error: `code_${r}_field` };
        }
        if (u.banned) {
            return { error: 'banned' };
        }
        await setPassword(u, mdp);
        u.tokens = [];
        const secret = await newToken(u);
        await touch(u, ip);
        await repos.users.save(u);
        await repos.events.log('recover', u.pseudo, { ip, device, by: 'email' });
        return { data: await sessionPayload(u, secret) };
    }
    async function question({ pseudo = '' }) {
        const p = String(pseudo).trim();
        const u = PSEUDO_RE.test(p) ? await repos.users.get(p) : null;
        if (!u || !u.secretQ) {
            return { error: 'no_question' };
        }
        return { data: { question: u.secretQ } };
    }
    async function recover({ pseudo = '', answer = '', mdp = '' }, { ip, device }) {
        const p = String(pseudo).trim();
        const u = PSEUDO_RE.test(p) ? await repos.users.get(p) : null;
        if (!u || !u.secretQ || !u.secretA) {
            return { error: 'no_question' };
        }
        if (!(await validPassword(mdp))) {
            return { error: 'password_invalid' };
        }
        const a = Buffer.from(await hashOf(await normAnswer(answer), u.secretSalt), 'hex');
        const b = Buffer.from(u.secretA, 'hex');
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
            await repos.events.log('recover_fail', u.pseudo, { ip });
            return { error: 'answer_wrong' };
        }
        if (u.banned) {
            return { error: 'banned' };
        }
        await setPassword(u, mdp);
        u.tokens = [];
        const secret = await newToken(u);
        await touch(u, ip);
        await repos.users.save(u);
        await repos.events.log('recover', u.pseudo, { ip, device });
        return { data: await sessionPayload(u, secret) };
    }
    async function verify(u, { code = '' }, { ip }) {
        if (u.emailOk) {
            return { data: await me(u) };
        }
        const r = await useCode(u, 'verify', code);
        if (r !== 'ok') {
            return { error: `code_${r}` };
        }
        u.emailOk = true;
        await repos.users.save(u);
        await repos.events.log('email_ok', u.pseudo, { ip });
        return { data: await me(u) };
    }
    async function resend(u, { mail }) {
        if (!u.email || u.emailOk) {
            return { data: await me(u) };
        }
        if (await recentlySent(u, 'verify')) {
            return { error: 'recent' };
        }
        const code = await newMailCode(u, 'verify');
        await repos.users.save(u);
        await mailCode(u, 'verify', u.email, code, mail);
        return { data: await me(u) };
    }
    async function email(u, { email = '', mdp }, { ip, mail }) {
        if (u.emailOk && !(await checkPassword(u, String(mdp ?? '')))) {
            return { error: 'password_wrong_field' };
        }
        const e = await normEmail(email);
        if (!e) {
            return { error: 'email_invalid' };
        }
        if (e === u.email && u.emailOk) {
            return { data: await me(u) };
        }
        const other = await repos.users.getByEmail(e);
        if (other && other.pseudo !== u.pseudo) {
            return { error: 'email_used' };
        }
        if (e === u.email && (await recentlySent(u, 'verify'))) {
            return { data: await me(u) };
        }
        u.email = e;
        u.emailOk = false;
        const code = await newMailCode(u, 'verify');
        await repos.users.save(u);
        await repos.events.log('email', u.pseudo, { ip });
        await mailCode(u, 'verify', e, code, mail);
        return { data: await me(u) };
    }
    async function password(u, secret, { old = '', mdp = '' }, { ip, device }) {
        if (!(await checkPassword(u, String(old)))) {
            return { error: 'old_wrong' };
        }
        if (!(await validPassword(mdp))) {
            return { error: 'new_password_invalid' };
        }
        await setPassword(u, mdp);
        u.tokens = (u.tokens ?? []).filter((x) => x.t === secret);
        await repos.users.save(u);
        await repos.events.log('password', u.pseudo, { ip, device });
        return { data: { ok: true } };
    }
    async function secret(u, { mdp = '', question = '', answer = '' }, { ip }) {
        if (!(await checkPassword(u, String(mdp)))) {
            return { error: 'password_wrong' };
        }
        const q = String(question).trim().slice(0, 120);
        const a = await normAnswer(answer);
        if (q.length < 5) {
            return { error: 'question_short' };
        }
        if (a.length < 2) {
            return { error: 'answer_short' };
        }
        u.secretQ = q;
        u.secretSalt = randomBytes(16).toString('hex');
        u.secretA = await hashOf(a, u.secretSalt);
        await repos.users.save(u);
        await repos.events.log('secret', u.pseudo, { ip });
        return { data: { ok: true } };
    }
    async function logout(u, secret, { ip }) {
        u.tokens = (u.tokens ?? []).filter((x) => x.t !== secret);
        await repos.users.save(u);
        await repos.events.log('logout', u.pseudo, { ip });
        return { data: { ok: true } };
    }
    return {
        available,
        loadSave,
        hashOf,
        checkPassword,
        setPassword,
        validPassword,
        newToken,
        tokenFor,
        userFromAuth,
        normEmail,
        normAnswer,
        newMailCode,
        useCode,
        recentlySent,
        me,
        touch,
        mailCode,
        sessionPayload,
        register,
        login,
        forgot,
        reset,
        question,
        recover,
        verify,
        resend,
        email,
        password,
        secret,
        logout,
    };
}
