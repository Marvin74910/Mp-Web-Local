#!/usr/bin/env node
/**
 * Build statique de MP Web Local — aucune dépendance.
 *  - injecte la configuration (site.config.mjs) dans les pages
 *  - inline CSS + JS (une seule requête pour afficher la page)
 *  - génère les données structurées Schema.org, sitemap.xml et robots.txt
 *  - sortie dans /dist (servi par Vercel)
 */
import { readFile, writeFile, mkdir, rm, cp, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import config from './site.config.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const src = (p) => join(root, 'src', p);
const out = join(root, 'dist');
const pub = join(root, 'public');
const warnings = [];
const assetErrors = [];
const isCI = Boolean(process.env.VERCEL || process.env.CI);

const exists = (p) => access(p).then(() => true, () => false);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

/* ---------- Icônes (SVG inline, aucune requête) ---------- */
const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${d}</svg>`;
const icons = {
  icon_phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  icon_arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>').replace('class="ico"', 'class="ico ico-arrow"'),
  icon_check: svg('<path d="M20 6 9 17l-5-5"/>', ' stroke-width="2.6"'),
  icon_search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  icon_mobile: svg('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'),
  icon_pin: svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  icon_relax: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'),
  icon_hand: svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
  icon_mail: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>'),
  icon_external: svg('<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
};
/* Logo vectoriel (MP + montagne), défini une fois par page puis réutilisé */
const logoSrc = await readFile(join(root, 'src', 'partials', 'logo-mark.svg'), 'utf8');
const logoViewBox = logoSrc.match(/viewBox ([\d. ]+)/)[1].trim();
const logoDefs = logoSrc.match(/<defs>[\s\S]*?<\/defs>/)[0];
const logoShape = logoSrc.match(/<g id="mpwl-shape">([\s\S]*?)<\/g>/)[1];
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${logoDefs}<symbol id="mpwl-mark" viewBox="${logoViewBox}">${logoShape}</symbol></svg>`;
const logo = `<svg class="logo-mark" viewBox="${logoViewBox}" aria-hidden="true" focusable="false"><use href="#mpwl-mark"/></svg>`;
const playIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';

/* ---------- Réalisations ---------- */
async function renderProjects() {
  const items = [];
  for (const p of config.projects) {
    const v = p.video || {};
    // Fichiers référencés dans la config : en production (Vercel/CI), un fichier manquant fait échouer le build
    if (!v.youtubeId && v.src && !(await exists(join(pub, v.src)))) assetErrors.push(`Vidéo « ${p.name} » introuvable : public${v.src}`);
    if (v.poster && !(await exists(join(pub, v.poster)))) assetErrors.push(`Image d'aperçu « ${p.name} » introuvable : public${v.poster}`);
    const host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    items.push(`<li>
<article class="project reveal">
  <div class="video" data-video data-title="${esc('Présentation du site ' + p.name)}" data-url="${esc(p.url)}"${v.src ? ` data-src="${esc(v.src)}"` : ''}${v.youtubeId ? ` data-youtube="${esc(v.youtubeId)}"` : ''}${v.poster ? ` data-poster="${esc(v.poster)}"` : ''}>
    <button class="video-facade" type="button" aria-label="${esc('Lire la vidéo de présentation du site ' + p.name)}">
      ${v.poster ? `<img src="${esc(v.poster)}" alt="" loading="lazy" decoding="async" width="1280" height="720">` : ''}
      <span class="video-play">${playIcon}</span>
      <span class="video-title">${esc(p.name)}</span>
      <span class="video-hint">Voir la présentation du site en vidéo</span>
    </button>
  </div>
  <div class="project-body">
    <p class="project-sector">${esc(p.sector)}</p>
    <h3>${esc(p.name)}</h3>
    <p class="project-desc">${esc(p.description)}</p>
    <ul class="tags" role="list">${(p.highlights || []).map((h) => `<li>${icons.icon_check} ${esc(h)}</li>`).join('')}</ul>
    <a class="btn btn-outline project-link" href="${esc(p.url)}" target="_blank" rel="noopener">Voir le site ${esc(host)} ${icons.icon_external}</a>
  </div>
</article>
</li>`);
  }
  return items.join('\n');
}

/* ---------- Choix des offres dans le formulaire de devis ---------- */
function choiceCards(name, list) {
  return list.map((o) => `<label class="choice">
  <input type="radio" name="${name}" value="${esc(o.id)}" data-label="${esc(o.label)}" data-price="${esc(o.price)}"${o.requiresSuivi ? ' data-requires-suivi="true"' : ''}>
  <span class="choice-mark" aria-hidden="true"></span>
  <span class="choice-body">
    <span class="choice-head"><span class="choice-title">${esc(o.label)}</span>${o.badge ? `<span class="choice-badge">${esc(o.badge)}</span>` : ''}${o.price ? `<span class="choice-price">${esc(o.price)}</span>` : ''}</span>
    <span class="choice-desc">${esc(o.desc)}</span>
  </span>
</label>`).join('\n');
}
function renderOfferChoices() {
  const { site, suivi } = config.offers;
  return `<fieldset class="choice-group" id="fs-site">
  <legend class="choice-legend">Création de votre site <small>paiement unique</small></legend>
  <div class="choices">${choiceCards('site', site)}</div>
</fieldset>
<div class="suivi-wrap is-collapsed" id="suivi-wrap">
  <div class="suivi-inner">
    <fieldset class="choice-group" id="fs-suivi" aria-describedby="suivi-error">
      <legend class="choice-legend"><span data-title-required>Choisissez votre suivi mensuel <small>obligatoire avec la création de site</small></span><span data-title-optional hidden>Suivi mensuel <small>facultatif, sans engagement</small></span></legend>
      <div class="choices">${choiceCards('suivi', suivi)}</div>
      <p class="choice-error" id="suivi-error" role="alert"></p>
    </fieldset>
  </div>
</div>`;
}

/* ---------- Données structurées Schema.org ---------- */
function jsonLd() {
  const url = config.siteUrl;
  const a = config.address;
  const address = { '@type': 'PostalAddress', addressRegion: a.region, addressCountry: a.country };
  if (a.street) address.streetAddress = a.street;
  if (a.postalCode) address.postalCode = a.postalCode;
  if (a.locality) address.addressLocality = a.locality;

  const area = (name, code, wiki) => ({ '@type': 'AdministrativeArea', name: `${name} (${code})`, sameAs: `https://fr.wikipedia.org/wiki/${wiki}` });
  const offer = (name, description, price, monthly) => ({
    '@type': 'Offer',
    name,
    description,
    priceCurrency: 'EUR',
    price: String(price),
    priceSpecification: monthly
      ? { '@type': 'UnitPriceSpecification', price: String(price), priceCurrency: 'EUR', unitCode: 'MON', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } }
      : { '@type': 'PriceSpecification', minPrice: String(price), priceCurrency: 'EUR' },
    itemOffered: { '@type': 'Service', name, areaServed: ['Haute-Savoie', 'Savoie', 'Ain'] },
    seller: { '@id': `${url}/#entreprise` },
  });

  const business = {
    '@type': ['ProfessionalService', 'LocalBusiness'],
    '@id': `${url}/#entreprise`,
    name: config.brand,
    url: `${url}/`,
    logo: { '@type': 'ImageObject', url: `${url}/icon-512.png`, width: 512, height: 512 },
    image: `${url}/og-image.jpg`,
    description: 'Création de sites internet clé en main et visibilité sur Google pour artisans, commerçants et garagistes en Haute-Savoie, Savoie et Ain.',
    telephone: config.phone.e164,
    email: config.email,
    priceRange: '39 € – 890 €',
    currenciesAccepted: 'EUR',
    address,
    areaServed: [area('Haute-Savoie', '74', 'Haute-Savoie'), area('Savoie', '73', 'Savoie_(département)'), area('Ain', '01', 'Ain_(département)')],
    founder: { '@type': 'Person', name: config.ownerName },
    knowsLanguage: 'fr',
    slogan: 'Votre site internet clé en main pour attirer plus de clients locaux.',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Création de site internet et visibilité Google',
      itemListElement: [
        offer('Site Vitrine Clé en main', 'Création complète d’un site de 1 à 5 pages, adapté mobile et ordinateur, formulaire de contact, bouton d’appel, optimisation Google locale de base et mise en ligne.', 490, false),
        offer('Site Pro / Catalogue', 'Site vitrine complet avec pages services détaillées, catalogue de produits ou de véhicules, ou formulaire de devis avancé.', 890, false),
        offer('Maintenance Essentielle', 'Hébergement, sécurité HTTPS, renouvellement du nom de domaine et petites modifications sur demande.', 39, true),
        offer('Accompagnement Visibilité Google', 'Maintenance Essentielle + suivi et publications régulières sur la fiche Google Business.', 79, true),
      ],
    },
  };
  if (config.hours?.schema?.length) {
    business.openingHoursSpecification = config.hours.schema.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes }));
  }
  if (config.sameAs?.length) business.sameAs = config.sameAs;

  const graph = [
    business,
    { '@type': 'WebSite', '@id': `${url}/#site`, url: `${url}/`, name: config.brand, inLanguage: 'fr-FR', publisher: { '@id': `${url}/#entreprise` } },
    {
      '@type': 'WebPage',
      '@id': `${url}/#page`,
      url: `${url}/`,
      name: 'Création de site internet Haute-Savoie, Savoie, Ain | MP Web Local',
      isPartOf: { '@id': `${url}/#site` },
      about: { '@id': `${url}/#entreprise` },
      inLanguage: 'fr-FR',
      primaryImageOfPage: { '@type': 'ImageObject', url: `${url}/og-image.jpg`, width: 1200, height: 630 },
    },
  ];

  for (const p of config.showRealisations !== false ? config.projects : []) {
    const v = p.video || {};
    if (v.uploadDate && (v.youtubeId || v.src)) {
      const video = {
        '@type': 'VideoObject',
        name: `Présentation du site ${p.name}`,
        description: `${p.description} Réalisation ${config.brand}.`,
        thumbnailUrl: v.poster ? `${url}${v.poster}` : (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : `${url}/og-image.jpg`),
        uploadDate: v.uploadDate,
        publisher: { '@id': `${url}/#entreprise` },
      };
      if (v.youtubeId) video.embedUrl = `https://www.youtube-nocookie.com/embed/${v.youtubeId}`;
      else video.contentUrl = `${url}${v.src}`;
      if (v.duration) video.duration = v.duration;
      graph.push(video);
    }
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/* ---------- Minification légère (sans dépendance) ---------- */
const minCss = (css) =>
  css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').replace(/;}/g, '}').trim();
const minJs = (js) =>
  js.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
/* Ajoute ?v=<empreinte> aux fichiers de public/ référencés dans les pages :
   chaque nouvelle version d'un fichier a une URL neuve (aucun cache ni redirection mémorisée ne peut la bloquer). */
const hashCache = new Map();
async function fileHash(rel) {
  if (!hashCache.has(rel)) {
    const full = join(pub, rel);
    hashCache.set(rel, (await exists(full)) ? createHash('sha1').update(await readFile(full)).digest('hex').slice(0, 8) : null);
  }
  return hashCache.get(rel);
}
async function versionAssets(html) {
  const re = /(\s(?:href|src|content|data-src|data-poster)=")((?:https?:\/\/[^"\/]+)?)(\/[^"?#]+\.(?:svg|png|jpe?g|webp|avif|mp4|webm|webmanifest|ico))"/g;
  const jobs = [];
  html.replace(re, (m, a, host, rel) => { jobs.push(fileHash(rel)); return m; });
  await Promise.all(jobs);
  return html.replace(re, (m, a, host, rel) => {
    const h = hashCache.get(rel);
    return h ? `${a}${host}${rel}?v=${h}"` : m;
  });
}

function minHtml(html) {
  const keep = [];
  html = html.replace(/<(script|style|textarea|pre)\b[\s\S]*?<\/\1>/gi, (m) => `\u0000${keep.push(m) - 1}\u0000`);
  html = html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s*\n\s*</g, '><').replace(/\s{2,}/g, ' ');
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]).trim();
}

/* ---------- Gabarits ---------- */
// Blocs conditionnels : <!--if:option--> … <!--else--> … <!--endif:option--> (option = clé booléenne de site.config.mjs)
function conditionals(tpl, data) {
  return tpl.replace(/<!--\s*if:(!?)(\w+)\s*-->([\s\S]*?)<!--\s*endif:\2\s*-->/g, (_, not, k, body) => {
    if (typeof data[k] !== 'boolean') throw new Error(`Option inconnue ou non booléenne : ${k}`);
    const [yes, no = ''] = body.split(/<!--\s*else\s*-->/);
    return (Boolean(not) !== data[k]) ? yes : no;
  });
}

function render(tpl, blocks, data) {
  return conditionals(tpl, data)
    .replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => {
      if (!(k in blocks)) throw new Error(`Bloc inconnu : ${k}`);
      return blocks[k];
    })
    .replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
      const v = get(data, k);
      if (v === undefined) throw new Error(`Variable inconnue : ${k}`);
      return esc(v);
    });
}

/* ---------- Build ---------- */
const c = { ...config, showRealisations: config.showRealisations !== false };
if (/Prénom NOM/i.test(c.ownerName)) warnings.push('ownerName : indiquez votre nom (mentions légales).');
if (/X/i.test(c.siret)) warnings.push('siret : numéro SIRET à compléter.');
if (/^\+33600000000$/.test(c.phone.e164)) warnings.push('phone : numéro de téléphone à compléter.');
if (!c.address.locality) warnings.push('address.locality : ajouter votre ville renforce le référencement local.');

const data = {
  ...c,
  siteHost: c.siteUrl.replace(/^https?:\/\//, ''),
  year: new Date().getFullYear(),
  formAction: c.formEndpoint || '/api/contact',
};
const addr = [c.address.street, [c.address.postalCode, c.address.locality].filter(Boolean).join(' ')].filter(Boolean).join(', ');

const [css, js, footerTpl] = await Promise.all([readFile(src('styles.css'), 'utf8'), readFile(src('main.js'), 'utf8'), readFile(src('partials/footer.html'), 'utf8')]);
const common = { ...icons, logo, sprite, styles: minCss(css) };
const footer = render(footerTpl, common, data);
const blocks = {
  ...common,
  heroTopo: (await readFile(src('partials/hero-topo.svg'), 'utf8')).trim(),
  offerChoices: renderOfferChoices(),
  footer,
  script: minJs(js),
  jsonld: jsonLd(),
  projects: c.showRealisations ? await renderProjects() : '',
  addressLine: addr ? `Adresse : ${esc(addr)}<br>` : '',
};

if (assetErrors.length) {
  if (isCI) {
    console.error('\n✗ Build interrompu, fichiers manquants (vérifiez qu\'ils sont bien commités) :');
    for (const e of assetErrors) console.error('   - ' + e);
    process.exit(1);
  }
  for (const e of assetErrors) warnings.push(e + ' (le lecteur affichera un message en attendant)');
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(pub, out, { recursive: true, filter: (f) => !f.endsWith('LISEZMOI.txt') });
for (const p of c.showRealisations ? config.projects : []) {
  for (const f of [p.video?.youtubeId ? null : p.video?.src, p.video?.poster].filter(Boolean)) {
    if (await exists(join(pub, f))) {
      if (!(await exists(join(out, f)))) throw new Error(`Copie échouée vers dist${f}`);
      console.log(`✓ ${('dist' + f).padEnd(22)} copié`);
    }
  }
}

const pages = [
  ['index.html', 'index.html'],
  ['mentions-legales.html', 'mentions-legales.html'],
  ['404.html', '404.html'],
  ['merci.html', 'merci.html'],
  ['erreur-envoi.html', 'erreur-envoi.html'],
];
for (const [from, to] of pages) {
  const html = await versionAssets(minHtml(render(await readFile(src(from), 'utf8'), blocks, data)));
  await writeFile(join(out, to), html);
  console.log(`✓ ${to.padEnd(22)} ${(Buffer.byteLength(html) / 1024).toFixed(1)} Ko`);
}

console.log(`✓ Section « Mes réalisations » : ${c.showRealisations ? 'affichée' : 'masquée (showRealisations: false)'}`);
const today = new Date().toISOString().slice(0, 10);
await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${c.siteUrl}/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
</urlset>
`);
await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${c.siteUrl}/sitemap.xml\n`);
console.log('✓ sitemap.xml, robots.txt');

if (warnings.length) {
  console.log('\n⚠  À compléter :');
  for (const w of warnings) console.log('   - ' + w);
}
console.log('\nBuild terminé → dist/');
