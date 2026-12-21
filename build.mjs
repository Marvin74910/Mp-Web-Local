#!/usr/bin/env node
/**
 * Build statique de MP Web Local — aucune dépendance.
 *  - injecte la configuration (site.config.mjs) dans les pages
 *  - inline CSS + JS (une seule requête pour afficher la page)
 *  - génère les pages, les données structurées Schema.org, sitemap.xml et robots.txt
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

Object.assign(icons, {
  icon_clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  icon_eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  icon_rocket: svg('<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15 6 12l2-5 6-3 6-2-2 6-3 6-5 2z"/><circle cx="14.5" cy="9.5" r="1.5"/>'),
  icon_lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  icon_star: svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
});

const c = { ...config, showRealisations: config.showRealisations !== false };
const url = c.siteUrl;
const L = c.legal;
const avis = Array.isArray(c.avisClients) ? c.avisClients : [];
const showAvis = avis.length >= 3;
const googleUrl = (c.googleBusinessUrl || '').trim();
const realProjects = c.showRealisations ? c.projects : [];
const sitesOffers = c.offers.site.filter((o) => o.amount);
const offer = (id) => [...c.offers.site, ...c.offers.suivi].find((o) => o.id === id);
const webpOf = async (p) => { const w = p.replace(/\.(jpe?g|png)$/i, '.webp'); return w !== p && (await exists(join(pub, w))) ? w : null; };

/* ---------- Images (WebP + repli JPEG, dimensions explicites) ---------- */
async function picture(srcPath, { alt = '', width, height, lazy = true, cls = '' } = {}) {
  const webp = await webpOf(srcPath);
  const img = `<img src="${esc(srcPath)}" alt="${esc(alt)}" width="${width}" height="${height}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"${cls ? ` class="${cls}"` : ''}>`;
  return webp ? `<picture><source srcset="${esc(webp)}" type="image/webp">${img}</picture>` : img;
}

/* ---------- Navigation (en-tête, pied de page) ---------- */
const navItems = [
  { key: 'vitrine', href: '/site-vitrine', label: 'Site vitrine' },
  { key: 'pro', href: '/site-pro', label: 'Site pro' },
  c.showRealisations && { key: 'realisations', href: '/realisations', label: 'Réalisations' },
  { key: 'about', href: '/qui-suis-je', label: 'Qui suis-je' },
  { key: 'contact', href: '/#contact', label: 'Contact' },
].filter(Boolean);
const nav = (current) => navItems.map((n) => `<li><a href="${n.href}"${n.key === current ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('');

/* ---------- Cartes de tarifs (générées depuis site.config.mjs) ---------- */
function priceCard(o, { h = 'h4', kind = 'site', detail = true } = {}) {
  const featured = o.badge ? ' is-featured' : '';
  const amount = kind === 'site'
    ? `<p class="price"><small>À partir de</small> <strong>${o.amount} €</strong></p>`
    : `<p class="price"><strong>${o.amount} €</strong> <small>/ mois</small></p>`;
  const pick = kind === 'site' ? `data-pick-site="${o.id}"` : `data-pick-suivi="${o.id}"`;
  const href = kind === 'site' ? `/?site=${o.id}#contact` : `/?suivi=${o.id}#contact`;
  const btnCls = featured ? 'btn-accent' : 'btn-outline';
  return `<article class="price-card${featured} reveal">
  ${o.badge ? `<p class="badge">${esc(o.badge)}</p>` : ''}
  <${h}>${esc(o.label)}</${h}>
  ${amount}
  <p class="price-desc">${esc(o.tagline)}</p>
  <ul class="checklist">${o.features.map((f, i) => `<li>${icons.icon_check} ${i === 0 && /^Tout /.test(f) ? `<span><b>${esc(f)}</b></span>` : esc(f)}</li>`).join('')}</ul>
  <div class="price-actions">
    <a class="btn ${btnCls} btn-block" href="${href}" ${pick}>${kind === 'site' ? 'Demander un devis gratuit' : 'Choisir cette formule'}</a>
    ${detail && o.page ? `<a class="price-more" href="${o.page}">Voir le détail de l'offre ${icons.icon_arrow}</a>` : ''}
  </div>
</article>`;
}
const pricingSites = (h, detail = true) => `<div class="pricing">${sitesOffers.map((o) => priceCard(o, { h, detail })).join('')}</div>`;
const pricingSuivi = (h) => `<div class="pricing">${c.offers.suivi.map((o) => priceCard(o, { h, kind: 'suivi' })).join('')}</div>`;

/* ---------- Études de cas ---------- */
const playIconBlock = (p, v) => `<div class="video" data-video data-title="${esc('Présentation du site ' + p.name)}" data-url="${esc(p.url)}"${v.src ? ` data-src="${esc(v.src)}"` : ''}${v.youtubeId ? ` data-youtube="${esc(v.youtubeId)}"` : ''}${v.poster ? ` data-poster="${esc(v.poster)}"` : ''}>`;
async function caseStudies() {
  const items = [];
  for (const p of realProjects) {
    const v = p.video || {};
    if (!v.youtubeId && v.src && !(await exists(join(pub, v.src)))) assetErrors.push(`Vidéo « ${p.name} » introuvable : public${v.src}`);
    if (v.poster && !(await exists(join(pub, v.poster)))) assetErrors.push(`Image d'aperçu « ${p.name} » introuvable : public${v.poster}`);
    const host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const demo = p.kind === 'demo';
    items.push(`<article class="project reveal">
  ${playIconBlock(p, v)}
    <button class="video-facade" type="button" aria-label="${esc('Lire la vidéo de présentation du site ' + p.name)}">
      ${v.poster ? await picture(v.poster, { width: 1280, height: 720 }) : ''}
      <span class="video-play">${playIcon}</span>
      <span class="video-title">${esc(p.name)}</span>
      <span class="video-hint">Voir la présentation du site en vidéo (33 s)</span>
    </button>
  </div>
  <div class="project-body">
    <p class="project-sector">${demo ? 'Concept / Démo · ' : ''}${esc(p.sector)}</p>
    <h2>${esc(p.name)} <span class="project-host">${esc(host)}</span></h2>
    <p class="project-desc">${esc(p.description)}</p>
    ${p.relation ? `<p class="project-relation">${esc(p.relation)}</p>` : ''}
    <h3 class="project-sub">Ce qui a été travaillé</h3>
    <ul class="tags" role="list">${(p.highlights || []).map((h) => `<li>${icons.icon_check} ${esc(h)}</li>`).join('')}</ul>
    <div class="project-actions">
      <a class="btn btn-outline project-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Voir le site ${esc(host)} ${icons.icon_external}<span class="sr-only"> (nouvel onglet)</span></a>
      <a class="price-more" href="/site-vitrine">Le même type de site pour vous : l'offre Site vitrine ${icons.icon_arrow}</a>
    </div>
  </div>
</article>`);
  }
  return items.join('\n');
}
async function casePreview() {
  const p = realProjects[0];
  if (!p) return '';
  const host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return `<article class="case-preview reveal">
  <a class="case-media" href="/realisations" tabindex="-1" aria-hidden="true">${p.video?.poster ? await picture(p.video.poster, { width: 1280, height: 720 }) : ''}</a>
  <div class="case-body">
    <p class="project-sector">Étude de cas réelle · ${esc(p.sector)}</p>
    <h3>${esc(p.name)} <span class="project-host">${esc(host)}</span></h3>
    <p>${esc(p.description)} ${esc(p.relation || '')}</p>
    <ul class="tags" role="list">${(p.highlights || []).slice(0, 4).map((h) => `<li>${icons.icon_check} ${esc(h)}</li>`).join('')}</ul>
    <a class="btn btn-outline" href="/realisations">Lire l'étude de cas ${icons.icon_arrow}</a>
  </div>
</article>`;
}

/* ---------- Avis clients (affichés seulement à partir de 3 vrais avis) ---------- */
function avisBlock() {
  if (!showAvis) return '';
  const cards = avis.map((a) => `<figure class="avis reveal">
  <p class="avis-note" aria-label="Note : ${Number(a.rating) || 5} sur 5">${'★'.repeat(Math.round(Number(a.rating) || 5))} <span>${Number(a.rating) || 5}/5</span></p>
  <blockquote><p>${esc(a.text)}</p></blockquote>
  <figcaption><strong>${esc(a.author)}</strong>${a.date ? ` · ${esc(a.date)}` : ''}</figcaption>
</figure>`).join('');
  return `<section class="section" id="avis" aria-labelledby="titre-avis">
  <div class="container">
    <header class="section-head reveal">
      <p class="kicker">Avis clients</p>
      <h2 id="titre-avis">Ce qu'en disent les pros accompagnés</h2>
    </header>
    <div class="avis-grid">${cards}</div>
    ${googleUrl ? `<p class="avis-more"><a class="btn btn-outline" href="${esc(googleUrl)}" target="_blank" rel="noopener noreferrer">Voir tous les avis sur Google ${icons.icon_external}</a></p>` : ''}
  </div>
</section>`;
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
  const { site, suivi } = c.offers;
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
const bizId = `${url}/#entreprise`;
function businessLd() {
  const offerLd = (o, monthly) => ({
    '@type': 'Offer',
    name: o.label,
    description: o.desc,
    priceCurrency: 'EUR',
    price: String(o.amount),
    priceSpecification: monthly
      ? { '@type': 'UnitPriceSpecification', price: String(o.amount), priceCurrency: 'EUR', unitCode: 'MON' }
      : { '@type': 'PriceSpecification', minPrice: String(o.amount), priceCurrency: 'EUR' },
    ...(o.page ? { url: `${url}${o.page}` } : {}),
  });
  const cities = [...c.zones.priority.map((z) => z.replace(/ \/.*$/, '')), ...c.zones.secondary];
  const business = {
    '@type': 'ProfessionalService',
    '@id': bizId,
    name: c.brand,
    url: `${url}/`,
    logo: `${url}/icon-512.png`,
    image: `${url}/og-image.jpg`,
    description: `Création de sites internet pour artisans, commerces et restaurants autour de ${c.address.locality} (74, 01, 73), dans un rayon de ${c.zones.radiusKm} km.`,
    telephone: c.phone.e164,
    email: c.email,
    founder: { '@type': 'Person', name: L.ownerName },
    address: { '@type': 'PostalAddress', addressLocality: c.address.locality, postalCode: c.address.postalCode, addressCountry: c.address.country },
    areaServed: cities.map((name) => ({ '@type': 'City', name })),
    openingHours: c.hours.schema,
    priceRange: `${Math.min(...sitesOffers.map((o) => o.amount))}€ - ${Math.max(...sitesOffers.map((o) => o.amount))}€+`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Création de site internet et suivi mensuel',
      itemListElement: [...sitesOffers.map((o) => offerLd(o, false)), ...c.offers.suivi.map((o) => offerLd(o, true))],
    },
  };
  const same = [googleUrl, ...(c.sameAs || [])].filter(Boolean);
  if (same.length) business.sameAs = same;
  return business;
}
function pageLd(pg) {
  const graph = [];
  if (pg.path === '/') {
    graph.push(businessLd(), { '@type': 'WebSite', '@id': `${url}/#site`, url: `${url}/`, name: c.brand, inLanguage: 'fr-FR', publisher: { '@id': bizId } });
  }
  graph.push({
    '@type': pg.type || 'WebPage',
    '@id': `${url}${pg.path}#page`,
    url: `${url}${pg.path}`,
    name: pg.title,
    description: pg.description,
    isPartOf: { '@id': `${url}/#site` },
    about: { '@id': bizId },
    inLanguage: 'fr-FR',
  });
  if (pg.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${url}/` },
        { '@type': 'ListItem', position: 2, name: pg.crumb, item: `${url}${pg.path}` },
      ],
    });
  }
  if (pg.path === '/realisations') {
    for (const p of realProjects) {
      const v = p.video || {};
      if (!v.uploadDate || !(v.youtubeId || v.src)) continue;
      const video = {
        '@type': 'VideoObject',
        name: `Présentation du site ${p.name}`,
        description: p.description,
        thumbnailUrl: v.poster ? `${url}${v.poster}` : `${url}/og-image.jpg`,
        uploadDate: v.uploadDate,
        publisher: { '@id': bizId },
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
if (!L.street) warnings.push('legal.street : numéro et rue non renseignés (mentions légales : seule la ville s\'affiche).');
if (!googleUrl) warnings.push('googleBusinessUrl : vide (fiche en cours de vérification) — aucun lien Google affiché.');
if (!showAvis) warnings.push(`avisClients : ${avis.length} avis (3 minimum) — bloc d'avis masqué.`);

const zonesPriority = c.zones.priority.join(', ');
const zonesSecondary = c.zones.secondary.join(', ').replace(/, ([^,]*)$/, ' et $1');
const data = {
  ...c,
  showAvis,
  hasGoogle: Boolean(googleUrl),
  hasStreet: Boolean(L.street),
  hasMediator: Boolean(L.mediator?.name),
  siteHost: url.replace(/^https?:\/\//, ''),
  year: new Date().getFullYear(),
  formAction: c.formEndpoint || '/api/contact',
  zonesPriority,
  zonesSecondary,
  priceVitrine: offer('vitrine').amount,
  pricePro: offer('pro').amount,
  priceEss: offer('essentielle').amount,
  priceVis: offer('visibilite').amount,
};

const [css, js, footerTpl, headTpl, headerTpl] = await Promise.all(
  ['styles.css', 'main.js', 'partials/footer.html', 'partials/head.html', 'partials/header.html'].map((f) => readFile(src(f), 'utf8')),
);
const common = { ...icons, logo, sprite, styles: minCss(css), script: minJs(js) };
const blocks = {
  ...common,
  heroTopo: (await readFile(src('partials/hero-topo.svg'), 'utf8')).trim(),
  offerChoices: renderOfferChoices(),
  pricingSitesHome: pricingSites('h4'),
  pricingSuiviHome: pricingSuivi('h4'),
  cardVitrine: `<div class="pricing pricing-single">${priceCard(offer('vitrine'), { h: 'h3', detail: false })}</div>`,
  cardPro: `<div class="pricing pricing-single">${priceCard(offer('pro'), { h: 'h3', detail: false })}</div>`,
  pricingSuiviPage: pricingSuivi('h3'),
  caseStudies: await caseStudies(),
  casePreview: await casePreview(),
  avis: avisBlock(),
  googleLink: googleUrl ? `<a href="${esc(googleUrl)}" target="_blank" rel="noopener noreferrer">${icons.icon_star} Ma fiche Google</a>` : '',
  mobileBar: `<div class="mobile-bar" aria-label="Actions rapides">
  <a class="btn btn-ghost-dark" href="tel:${esc(c.phone.e164)}">${icons.icon_phone} Appeler</a>
  <a class="btn btn-accent" href="/#contact">Devis gratuit</a>
</div>`,
};
blocks.footer = render(footerTpl, blocks, data);

if (assetErrors.length) {
  if (isCI) {
    console.error('\n✗ Build interrompu, fichiers manquants (vérifiez qu\'ils sont bien commités) :');
    for (const e of assetErrors) console.error('   - ' + e);
    process.exit(1);
  }
  for (const e of assetErrors) warnings.push(e + ' (le lecteur affichera un message en attendant)');
}

/* Pages : titre, description, H1 (dans le gabarit), sitemap */
const pages = [
  { file: 'index.html', path: '/', nav: '', sitemap: 1.0,
    title: 'Création site internet artisan 74, 01, 73 | MP Web Local',
    description: 'Sites vitrine dès 490 € et pro dès 890 € pour artisans, commerces et restaurants : Valserhône, Seyssel, Rumilly, Annecy. Réponse sous 2 h (lun-sam, 8h-20h).' },
  { file: 'site-vitrine.html', path: '/site-vitrine', nav: 'vitrine', sitemap: 0.9, crumb: 'Site vitrine', type: 'WebPage',
    title: 'Site vitrine artisan dès 490 € : Valserhône, Seyssel, 74',
    description: 'Site rapide, SEO local, mentions légales et fiche Google alignée pour artisans et commerces (74, 01, 73). Démo avant signature, réponse sous 2 h.' },
  { file: 'site-pro.html', path: '/site-pro', nav: 'pro', sitemap: 0.9, crumb: 'Site pro',
    title: 'Site pro dès 890 € avec réservation et espace pro (74, 01)',
    description: 'Site sur mesure pour restaurants et pros : commande, réservation, espace pro sécurisé et SEO local (Valserhône, Seyssel, Rumilly, Annecy).' },
  c.showRealisations && { file: 'realisations.html', path: '/realisations', nav: 'realisations', sitemap: 0.8, crumb: 'Réalisations', type: 'CollectionPage',
    title: 'Réalisations sites internet locaux : études de cas (74, 01)',
    description: 'Études de cas de sites locaux, dont mp-autoperfection.fr : architecture claire, mobile rapide, mentions légales, SEO local et conversion.' },
  { file: 'qui-suis-je.html', path: '/qui-suis-je', nav: 'about', sitemap: 0.7, crumb: 'Qui suis-je', type: 'AboutPage',
    title: 'Marvin Pretotto, création de sites locaux (74, 01, 73)',
    description: 'Basé à Saint-Germain-sur-Rhône : démo rapide puis mise en ligne complète, tarifs transparents et réponse sous 2 h du lundi au samedi.' },
  { file: 'mentions-legales.html', path: '/mentions-legales', nav: '', noindex: true, crumb: 'Mentions légales',
    title: 'Mentions légales et confidentialité | MP Web Local',
    description: 'Mentions légales et politique de confidentialité du site MP Web Local (Marvin Pretotto, EI), Saint-Germain-sur-Rhône.' },
  { file: '404.html', path: '/404', nav: '', noindex: true, nojsonld: true, title: 'Page introuvable | MP Web Local', description: 'Cette page n’existe pas ou plus.' },
  { file: 'merci.html', path: '/merci', nav: '', noindex: true, nojsonld: true, title: 'Demande envoyée | MP Web Local', description: 'Votre demande de devis a bien été envoyée.' },
  { file: 'erreur-envoi.html', path: '/erreur-envoi', nav: '', noindex: true, nojsonld: true, title: 'Envoi impossible | MP Web Local', description: 'Votre demande n’a pas pu être envoyée.' },
].filter(Boolean);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(pub, out, { recursive: true, filter: (f) => !f.endsWith('LISEZMOI.txt') });
for (const p of realProjects) {
  for (const f of [p.video?.youtubeId ? null : p.video?.src, p.video?.poster].filter(Boolean)) {
    if (await exists(join(pub, f))) {
      if (!(await exists(join(out, f)))) throw new Error(`Copie échouée vers dist${f}`);
      console.log(`✓ ${('dist' + f).padEnd(22)} copié`);
    }
  }
}

for (const pg of pages) {
  const pageData = {
    ...data,
    page: {
      ...pg,
      canonical: `${url}${pg.path === '/' ? '/' : pg.path}`,
      robots: pg.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    },
  };
  const pageBlocks = {
    ...blocks,
    jsonld: pg.nojsonld ? '' : `<script type="application/ld+json">${pageLd(pg)}</script>`,
    nav: nav(pg.nav),
    canonicalTag: pg.noindex && pg.nojsonld ? '' : `<link rel="canonical" href="${esc(pageData.page.canonical)}">`,
  };
  pageBlocks.header = render(headerTpl, pageBlocks, pageData);
  pageBlocks.head = render(headTpl, pageBlocks, pageData);
  const html = await versionAssets(minHtml(render(await readFile(src(pg.file), 'utf8'), pageBlocks, pageData)));
  const h1 = (html.match(/<h1\b/g) || []).length;
  if (h1 !== 1) throw new Error(`${pg.file} : ${h1} balise(s) <h1> (1 attendue)`);
  await writeFile(join(out, pg.file), html);
  console.log(`✓ ${pg.file.padEnd(22)} ${(Buffer.byteLength(html) / 1024).toFixed(1)} Ko`);
}

console.log(`✓ Réalisations : ${c.showRealisations ? 'affichées' : 'masquées (showRealisations: false)'} · Avis : ${showAvis ? 'affichés' : 'masqués (< 3 avis)'}`);
const today = new Date().toISOString().slice(0, 10);
await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter((p) => p.sitemap).map((p) => `  <url><loc>${url}${p.path === '/' ? '/' : p.path}</loc><lastmod>${today}</lastmod><priority>${p.sitemap.toFixed(1)}</priority></url>`).join('\n')}
</urlset>
`);
await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);
console.log('✓ sitemap.xml, robots.txt');

if (warnings.length) {
  console.log('\n⚠  À compléter :');
  for (const w of warnings) console.log('   - ' + w);
}
console.log('\nBuild terminé → dist/');
