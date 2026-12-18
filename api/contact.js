/**
 * Fonction serveur Vercel : POST /api/contact
 * Reçoit le formulaire de contact et l'envoie par e-mail via Resend (https://resend.com).
 *
 * Variables d'environnement (Vercel > Settings > Environment Variables) :
 *   RESEND_API_KEY      (obligatoire)  clé API Resend, ex. re_xxxxxxxx
 *   CONTACT_TO_EMAIL    (conseillée)   adresse(s) qui reçoivent les demandes, séparées par des virgules
 *   CONTACT_FROM_EMAIL  (optionnelle)  expéditeur sur le domaine vérifié dans Resend
 *
 * Fonctionne avec ou sans JavaScript côté visiteur :
 *  - envoi JSON (fetch)            → réponse JSON { ok: true } / { ok: false, error }
 *  - envoi classique du formulaire → redirection vers /merci (ou /erreur-envoi)
 */

import config from '../site.config.mjs';

const DEFAULT_TO = 'mp.autoperfection74@gmail.com';
const DEFAULT_FROM = 'MP Web Local <contact@mpweblocal.fr>';
const ALLOWED_HOSTS = [/^(www\.)?mpweblocal\.fr$/, /^mp-web-local[a-z0-9-]*\.vercel\.app$/, /^localhost(:\d+)?$/];
const LIMITS = { nom: 100, entreprise: 120, telephone: 30, message: 3000 };

// Anti-abus simple : 5 envois / 10 min par adresse IP (par instance de la fonction)
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (v, max) => String(Array.isArray(v) ? v[0] : v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body; // déjà analysé par Vercel (JSON / urlencoded)
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  const type = String(req.headers['content-type'] || '');
  if (type.includes('application/json')) { try { return JSON.parse(raw || '{}'); } catch { return {}; } }
  return Object.fromEntries(new URLSearchParams(raw));
}

export default async function handler(req, res) {
  const wantsJson = String(req.headers.accept || '').includes('application/json') || String(req.headers['content-type'] || '').includes('application/json');
  const reply = (status, payload) => {
    if (wantsJson) return res.status(status).json(payload);
    res.statusCode = 303;
    res.setHeader('Location', payload.ok ? '/merci' : '/erreur-envoi');
    return res.end();
  };

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' });
  }

  // Refuse les envois venant d'autres sites
  const origin = req.headers.origin || req.headers.referer || '';
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch {}
    if (!ALLOWED_HOSTS.some((re) => re.test(host))) return reply(403, { ok: false, error: 'Origine non autorisée.' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'inconnue';
  if (rateLimited(ip)) return reply(429, { ok: false, error: 'Trop de demandes, merci de réessayer plus tard ou d’appeler directement.' });

  const body = await readBody(req);
  // Champ piège invisible : les robots le remplissent, on fait semblant d'accepter
  if (clean(body._gotcha, 200)) return reply(200, { ok: true });

  const data = {
    nom: clean(body.nom, LIMITS.nom),
    entreprise: clean(body.entreprise, LIMITS.entreprise),
    telephone: clean(body.telephone, LIMITS.telephone),
    message: clean(body.message, LIMITS.message),
  };
  if (!data.nom || !/^[0-9 +().\-]{10,}$/.test(data.telephone)) {
    return reply(400, { ok: false, error: 'Merci d’indiquer votre nom et un numéro de téléphone valide.' });
  }
  // Offres choisies (identifiants vérifiés contre la configuration du site)
  const site = config.offers.site.find((o) => o.id === clean(body.site, 40)) || null;
  const suivi = config.offers.suivi.find((o) => o.id === clean(body.suivi, 40)) || null;
  if (site && site.requiresSuivi && !suivi) {
    return reply(400, { ok: false, error: 'Veuillez choisir un suivi mensuel pour accompagner la création de votre site.' });
  }
  const offerTxt = (o) => (o ? `${o.label}${o.price ? ` (${o.price})` : ''}` : '—');
  const selection = [site && site.id !== 'aucun' ? offerTxt(site) : null, suivi ? offerTxt(suivi) : null].filter(Boolean).join(' + ');

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[contact] RESEND_API_KEY manquante');
    return reply(500, { ok: false, error: 'Service d’envoi non configuré.' });
  }
  const to = (process.env.CONTACT_TO_EMAIL || DEFAULT_TO).split(',').map((s) => s.trim()).filter(Boolean);
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;

  const telHref = data.telephone.replace(/[^\d+]/g, '');
  const subject = `Nouvelle demande de devis – ${data.entreprise || data.nom}${selection ? ` – ${selection}` : ''}`;
  const rows = [['Nom', esc(data.nom)], ['Entreprise', esc(data.entreprise || '—')], ['Téléphone', `<a href="tel:${esc(telHref)}">${esc(data.telephone)}</a>`], ['Création', esc(site ? offerTxt(site) : 'non précisé')], ['Suivi mensuel', esc(suivi ? offerTxt(suivi) : 'aucun')]];
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#0B111E;max-width:560px">
  <h2 style="margin:0 0 16px;color:#0B111E">Nouvelle demande depuis mpweblocal.fr</h2>
  <table style="border-collapse:collapse;width:100%">${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;color:#64748b;width:120px;vertical-align:top">${k}</td><td style="padding:8px 0;font-weight:bold">${v}</td></tr>`).join('')}</table>
  <h3 style="margin:20px 0 8px">Message</h3>
  <p style="white-space:pre-wrap;margin:0;padding:12px 14px;background:#F8F6F1;border-left:3px solid #E8B87D">${esc(data.message || '(aucun message)')}</p>
  <p style="margin-top:20px;font-size:12px;color:#94a3b8">Envoyé le ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} depuis le formulaire du site.</p>
</div>`;
  const text = `Nouvelle demande depuis mpweblocal.fr\n\nNom : ${data.nom}\nEntreprise : ${data.entreprise || '—'}\nTéléphone : ${data.telephone}\nCréation : ${site ? offerTxt(site) : 'non précisé'}\nSuivi mensuel : ${suivi ? offerTxt(suivi) : 'aucun'}\n\nMessage :\n${data.message || '(aucun message)'}\n`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html, text, tags: [{ name: 'source', value: 'formulaire-site' }] }),
    });
    if (!r.ok) {
      console.error('[contact] Resend a refusé l’envoi', r.status, await r.text());
      return reply(502, { ok: false, error: 'L’envoi a échoué.' });
    }
    return reply(200, { ok: true });
  } catch (e) {
    console.error('[contact] Erreur réseau vers Resend', e);
    return reply(502, { ok: false, error: 'L’envoi a échoué.' });
  }
}
