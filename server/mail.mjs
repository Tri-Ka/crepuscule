// Envoi d'e-mails (codes de confirmation, mot de passe oublié) par SMTP, sans dépendance : TLS direct (port 465, Gmail par
// défaut) ou connexion en clair (tests en local).
//
// Réglages, au choix :
//   - variables d'environnement SMTP_USER (adresse Gmail), SMTP_PASSWORD (mot de passe d'application), et pour un autre
//     relais SMTP_HOST, SMTP_PORT, SMTP_TLS (on/off) ;
//   - ou le fichier <DATA>/mail.json : { "user": "...", "password": "...", "host"?, "port"?, "tls"? } (jamais envoyé par
//     deploy.sh, qui ne touche pas à data/).
// Sans réglage : mailEnabled() est faux, le jeu marche sans e-mails (codes non envoyés).

import net from 'node:net';
import tls from 'node:tls';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

let conf = null;
// bannière intégrée aux e-mails (copiée dans dist/art par build-web.mjs)
const BANNER = path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist/art/mail-banniere.jpg');
export function initMail(dataDir) {
    let f = {};
    try {
        f = JSON.parse(readFileSync(path.join(dataDir, 'mail.json'), 'utf8'));
    } catch {
        /* pas de fichier */
    }
    const env = process.env;
    const user = env.SMTP_USER || f.user || '';
    // Gmail affiche les mots de passe d'application par groupes de 4 : les espaces ne comptent pas
    const password = String(env.SMTP_PASSWORD || f.password || '').replace(/\s+/g, '');
    if (!user) {
        conf = null;
        return;
    }
    conf = {
        user,
        password,
        host: env.SMTP_HOST || f.host || 'smtp.gmail.com',
        port: Number(env.SMTP_PORT || f.port || 465),
        tls: String(env.SMTP_TLS ?? f.tls ?? 'on') !== 'off',
        from: env.SMTP_FROM || f.from || user,
    };
}
export const mailEnabled = () => !!conf;

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');
const header = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);

/** Envoie un e-mail (texte + HTML). Rejette en cas d'échec (à attraper par l'appelant). */
export function sendMail({ to, subject, text, html, inline = [] }) {
    if (!conf) return Promise.reject(new Error('e-mails non configurés'));
    const c = conf;
    const bound = `crep${randomBytes(8).toString('hex')}`;
    const domain = c.from.split('@')[1] || 'localhost';
    const msg = [
        `From: ${header('Crépuscule')} <${c.from}>`,
        `To: <${to}>`,
        `Subject: ${header(subject)}`,
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: <${randomBytes(12).toString('hex')}@${domain}>`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/related; boundary="${bound}r"`,
        '',
        `--${bound}r`,
        `Content-Type: multipart/alternative; boundary="${bound}"`,
        '',
        `--${bound}`,
        'Content-Type: text/plain; charset=utf-8',
        'Content-Transfer-Encoding: base64',
        '',
        b64(text),
        `--${bound}`,
        'Content-Type: text/html; charset=utf-8',
        'Content-Transfer-Encoding: base64',
        '',
        b64(html),
        `--${bound}--`,
        '',
        ...inline.flatMap((im) => {
            let data;
            try {
                data = readFileSync(im.path);
            } catch {
                return [];
            }
            return [
                `--${bound}r`,
                `Content-Type: ${im.type}; name="${im.name}"`,
                'Content-Transfer-Encoding: base64',
                `Content-ID: <${im.cid}>`,
                `Content-Disposition: inline; filename="${im.name}"`,
                '',
                data.toString('base64').replace(/.{76}/g, '$&\r\n'),
            ];
        }),
        `--${bound}r--`,
        '',
    ].join('\r\n');

    return new Promise((resolve, reject) => {
        const sock = c.tls
            ? tls.connect({ host: c.host, port: c.port, servername: c.host })
            : net.connect({ host: c.host, port: c.port });
        sock.setTimeout(20_000, () => {
            sock.destroy();
            reject(new Error('SMTP : délai dépassé'));
        });
        sock.on('error', reject);
        let buf = '';
        const waiters = [];
        sock.on('data', (d) => {
            buf += d.toString('utf8');
            // une réponse complète : dernière ligne « 250 texte » (pas « 250-texte »)
            let m;
            while ((m = /^(\d{3})([ -])(.*)\r?\n/m.exec(buf))) {
                const line = m[0];
                buf = buf.slice(buf.indexOf(line) + line.length);
                if (m[2] === ' ') waiters.shift()?.(Number(m[1]), m[3]);
            }
        });
        const reply = () => new Promise((r) => waiters.push((code, t) => r({ code, t })));
        const step = async (cmd, ok) => {
            const p = reply();
            if (cmd !== null) sock.write(`${cmd}\r\n`);
            const { code, t } = await p;
            if (!ok.includes(code))
                throw new Error(`SMTP ${code} ${t} (après ${cmd === null ? 'connexion' : cmd.split(' ')[0]})`);
        };
        (async () => {
            await step(null, [220]);
            await step(`EHLO ${domain}`, [250]);
            if (c.password)
                await step(`AUTH PLAIN ${Buffer.from(`\0${c.user}\0${c.password}`).toString('base64')}`, [235]);
            await step(`MAIL FROM:<${c.from}>`, [250]);
            await step(`RCPT TO:<${to}>`, [250, 251]);
            await step('DATA', [354]);
            await step(`${msg.replace(/^\./gm, '..')}\r\n.`, [250]);
            sock.write('QUIT\r\n');
            sock.end();
            resolve();
        })().catch((e) => {
            sock.destroy();
            reject(e);
        });
    });
}

const escHtml = (s) =>
    String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** E-mail contenant un code à 6 chiffres, aux couleurs du jeu : bannière du jeu, code en tuiles dorées, bouton « Jouer »,
 *  emblèmes des six peuples. Mise en page en tableaux et styles en ligne (ce que les messageries lisent toutes). */
export function codeMail({ to, pseudo, code, kind, en, site }) {
    const T =
        kind === 'reset'
            ? en
                ? {
                      s: `Your Crépuscule password reset code: ${code}`,
                      h: 'Forgot your password?',
                      p: 'Enter this code in the game to choose a new password:',
                      n: 'If you didn’t ask for this, ignore this email: your password stays the same.',
                  }
                : {
                      s: `Ton code pour changer de mot de passe Crépuscule : ${code}`,
                      h: 'Mot de passe oublié ?',
                      p: 'Saisis ce code dans le jeu pour choisir un nouveau mot de passe :',
                      n: 'Si tu n’as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.',
                  }
            : en
              ? {
                    s: `Your Crépuscule confirmation code: ${code}`,
                    h: `Welcome, ${pseudo}!`,
                    p: 'One last step: enter this code in the game to confirm your email address.',
                    n: 'If you didn’t create a Crépuscule account, ignore this email.',
                }
              : {
                    s: `Ton code de confirmation Crépuscule : ${code}`,
                    h: `Bienvenue, ${pseudo} !`,
                    p: 'Dernière étape : saisis ce code dans le jeu pour confirmer ton adresse e-mail.',
                    n: 'Si tu n’as pas créé de compte Crépuscule, ignore cet e-mail.',
                };
    const valid = en ? 'Valid for 30 minutes.' : 'Valable 30 minutes.';
    const motto = en ? 'Six peoples. One duel. One Heart to bring down.' : 'Six peuples. Un duel. Un Cœur à abattre.';
    const sign = en ? '— The Crépuscule team' : '— L’équipe Crépuscule';
    const text = `${T.h}\n\n${T.p}\n\n    ${code}\n\n${valid}\n\n${T.n}\n\n${sign}\n`;
    const F = "'Trebuchet MS',Verdana,Arial,sans-serif";
    // chiffres du code : tuiles dorées, comme les boutons du jeu
    const tiles = [...code]
        .map(
            (d) =>
                `<td style="padding:0 3px"><div style="width:44px;height:58px;line-height:58px;border-radius:10px;background:#f5c94e;background-image:linear-gradient(#ffe08a,#e9a21f);border:2px solid #6b3f08;border-bottom-width:5px;font:bold 32px ${F};color:#2a1a05;text-align:center">${d}</div></td>`,
        )
        .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>
<body style="margin:0;padding:0;background:#0b0d14">
<div style="display:none;max-height:0;overflow:hidden">${escHtml(T.p)} ${code}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0d14"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;background:#141822;border:4px solid #8a5a22;border-radius:18px;overflow:hidden">
<tr><td style="padding:0;line-height:0;border-bottom:4px solid #f0c24b"><img src="cid:banniere" width="500" alt="Crépuscule" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td align="center" style="padding:26px 26px 6px;font-family:${F}">
  <div style="font-size:26px;font-weight:bold;color:#f0c24b">${escHtml(T.h)}</div>
  <div style="font-size:16px;line-height:1.55;color:#e6dcc6;margin-top:10px">${escHtml(T.p)}</div>
</td></tr>
<tr><td align="center" style="padding:16px 14px 4px">
  <table role="presentation" cellspacing="0" cellpadding="0" style="background:#0b0d14;border:2px solid #3b2a14;border-radius:16px"><tr><td style="padding:16px 14px">
    <table role="presentation" cellspacing="0" cellpadding="0"><tr>${tiles}</tr></table>
  </td></tr></table>
</td></tr>
<tr><td align="center" style="padding:10px 26px 0;font:14px ${F};color:#9a927f">${escHtml(valid)}</td></tr>
<tr><td align="center" style="padding:22px 26px 20px;font:italic 15px ${F};color:#d8b0ff">${escHtml(motto)}</td></tr>
<tr><td style="background:#0f121a;border-top:1px solid #2e2a20;padding:14px 24px 16px;font:12px/1.5 ${F};color:#7d7663;text-align:center">${escHtml(T.n)}<br>${escHtml(sign)}</td></tr>
</table>
</td></tr></table></body></html>`;
    const inline = [{ cid: 'banniere', name: 'crepuscule.jpg', type: 'image/jpeg', path: BANNER }];
    return { to, subject: T.s, text, html, inline };
}
