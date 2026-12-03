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
import { randomBytes } from 'node:crypto';

let conf = null;
export function initMail(dataDir) {
  let f = {};
  try { f = JSON.parse(readFileSync(path.join(dataDir, 'mail.json'), 'utf8')); } catch { /* pas de fichier */ }
  const env = process.env;
  const user = env.SMTP_USER || f.user || '';
  // Gmail affiche les mots de passe d'application par groupes de 4 : les espaces ne comptent pas
  const password = String(env.SMTP_PASSWORD || f.password || '').replace(/\s+/g, '');
  if (!user) { conf = null; return; }
  conf = {
    user, password,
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
export function sendMail({ to, subject, text, html }) {
  if (!conf) return Promise.reject(new Error('e-mails non configurés'));
  const c = conf;
  const bound = `crep${randomBytes(8).toString('hex')}`;
  const domain = c.from.split('@')[1] || 'localhost';
  const msg = [
    `From: ${header('Crépuscule')} <${c.from}>`, `To: <${to}>`, `Subject: ${header(subject)}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${randomBytes(12).toString('hex')}@${domain}>`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${bound}"`, '',
    `--${bound}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(text),
    `--${bound}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(html),
    `--${bound}--`, '',
  ].join('\r\n');

  return new Promise((resolve, reject) => {
    const sock = c.tls ? tls.connect({ host: c.host, port: c.port, servername: c.host }) : net.connect({ host: c.host, port: c.port });
    sock.setTimeout(20_000, () => { sock.destroy(); reject(new Error('SMTP : délai dépassé')); });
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
      if (!ok.includes(code)) throw new Error(`SMTP ${code} ${t} (après ${cmd === null ? 'connexion' : cmd.split(' ')[0]})`);
    };
    (async () => {
      await step(null, [220]);
      await step(`EHLO ${domain}`, [250]);
      if (c.password) await step(`AUTH PLAIN ${Buffer.from(`\0${c.user}\0${c.password}`).toString('base64')}`, [235]);
      await step(`MAIL FROM:<${c.from}>`, [250]);
      await step(`RCPT TO:<${to}>`, [250, 251]);
      await step('DATA', [354]);
      await step(`${msg.replace(/^\./gm, '..')}\r\n.`, [250]);
      sock.write('QUIT\r\n'); sock.end();
      resolve();
    })().catch((e) => { sock.destroy(); reject(e); });
  });
}

const escHtml = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** E-mail contenant un code à 6 chiffres, aux couleurs du jeu. */
export function codeMail({ to, pseudo, code, kind, en, site }) {
  const T = kind === 'reset'
    ? (en ? { s: `Your Crépuscule password reset code: ${code}`, h: 'Forgot your password?', p: 'Enter this code in the game to choose a new password:', n: 'If you didn’t ask for this, ignore this email: your password stays the same.' }
          : { s: `Ton code pour changer de mot de passe Crépuscule : ${code}`, h: 'Mot de passe oublié ?', p: 'Saisis ce code dans le jeu pour choisir un nouveau mot de passe :', n: 'Si tu n’as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.' })
    : (en ? { s: `Your Crépuscule confirmation code: ${code}`, h: `Welcome, ${pseudo}!`, p: 'Enter this code in the game to confirm your email address:', n: 'If you didn’t create a Crépuscule account, ignore this email.' }
          : { s: `Ton code de confirmation Crépuscule : ${code}`, h: `Bienvenue, ${pseudo} !`, p: 'Saisis ce code dans le jeu pour confirmer ton adresse e-mail :', n: 'Si tu n’as pas créé de compte Crépuscule, ignore cet e-mail.' });
  const valid = en ? 'The code is valid for 30 minutes.' : 'Le code est valable 30 minutes.';
  const text = `${T.h}\n\n${T.p}\n\n    ${code}\n\n${valid}\n\n${T.n}\n\n— Crépuscule · ${site}\n`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#0b0d14;font-family:Verdana,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:460px;background:#141822;border:4px solid #b98a4a;border-radius:18px" cellspacing="0" cellpadding="0"><tr><td style="padding:26px 24px;text-align:center;color:#efe8d8">
<img src="${site}/art/favicon-512.png" width="84" height="84" alt="" style="display:block;margin:0 auto 10px">
<div style="font-size:24px;font-weight:bold;color:#f0c24b;margin-bottom:12px">${escHtml(T.h)}</div>
<div style="font-size:15px;line-height:1.5;color:#d8cfbd">${escHtml(T.p)}</div>
<div style="margin:18px auto;padding:14px 0;width:220px;border-radius:14px;background:#0b0d14;border:2px solid #f0c24b;font:bold 34px/1 'Courier New',monospace;letter-spacing:8px;color:#f0c24b">${code}</div>
<div style="font-size:13px;color:#9a927f">${escHtml(valid)}</div>
<div style="font-size:13px;color:#9a927f;margin-top:14px">${escHtml(T.n)}</div>
</td></tr></table>
<div style="font-size:12px;color:#6d6656;margin-top:12px"><a href="${site}" style="color:#d8b0ff">Crépuscule</a></div>
</td></tr></table></body></html>`;
  return { to, subject: T.s, text, html };
}
