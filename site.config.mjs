/**
 * ============================================================
 *  MP Web Local — configuration du site
 * ============================================================
 *  SOURCE UNIQUE des informations affichées sur tout le site
 *  (pages, pied de page, mentions légales, formulaire de devis,
 *  e-mail envoyé, données structurées Google, sitemap).
 *  Ce qui reste à compléter est signalé à chaque build
 *  (`npm run build`).
 * ============================================================
 */
export default {
  // Doit correspondre au domaine PRINCIPAL choisi dans Vercel > Settings > Domains.
  // Actuellement : www.mpweblocal.fr (http:// et mpweblocal.fr y redirigent en 308).
  // Pour passer à https://mpweblocal.fr, changez d'abord le domaine principal dans Vercel,
  // puis cette ligne : les URL canoniques, le sitemap et les données Google suivront.
  siteUrl: 'https://www.mpweblocal.fr',
  brand: 'MP Web Local',

  // --- Identité légale (mentions légales, pied de page) --------
  legal: {
    ownerName: 'Marvin Pretotto',
    status: 'Entrepreneur individuel (EI)',
    regime: 'micro-entreprise',
    creationDate: '1er août 2025',
    siren: '989 685 102',
    siret: '989 685 102 00018',
    vatMention: 'TVA non applicable, art. 293 B du CGI',
    publicationDirector: 'Marvin Pretotto',
    // Numéro et rue : affichés UNIQUEMENT dans les mentions légales (jamais sur l'accueil ni dans les données Google).
    // Laisser vide tant qu'ils ne sont pas renseignés (rien de visible ne s'affiche).
    street: '550 route des prés de Roget',
    host: {
      name: 'Vercel Inc.',
      address: '440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
      url: 'https://vercel.com',
    },
    // Médiateur de la consommation : obligatoire uniquement si vous signez des contrats avec des particuliers.
    // mediator: { name: '', url: '' },
    mediator: null,
  },

  // --- Coordonnées --------------------------------------------
  phone: {
    display: '06 43 40 02 12',
    e164: '+33643400212', // même numéro au format international (liens d'appel)
  },
  email: 'contact@mpweblocal.fr',

  // Ville de base (affichée + transmise à Google, sans la rue)
  address: {
    postalCode: '74910',
    locality: 'Saint-Germain-sur-Rhône',
    region: 'Auvergne-Rhône-Alpes',
    country: 'FR',
  },

  // --- Disponibilité ------------------------------------------
  hours: {
    label: 'Du lundi au samedi, de 8h00 à 20h00 (fermé le dimanche)',
    short: 'lun-sam, 8h-20h',
    schema: 'Mo-Sa 08:00-20:00', // format Schema.org (openingHours)
  },
  // Délai de réponse engagé (remplace toute mention vague du type « réponse rapide »)
  response: {
    label: 'réponse sous 2 h (lundi au samedi, 8h–20h)',
    short: 'Réponse sous 2 h',
  },

  // --- Zone d'intervention (rayon autour de la ville de base) --
  zones: {
    radiusKm: 50,
    // Bassin proche, toujours cité en premier
    priority: ['Saint-Germain-sur-Rhône', 'Seyssel', 'Valserhône / Bellegarde', 'Frangy', 'Rumilly', 'Clermont', 'Chindrieux'],
    // Également couverts dans le rayon
    secondary: ['Annecy', 'Gex', 'Aix-les-Bains'],
  },

  // --- Google Business & avis ---------------------------------
  // À renseigner dès validation de la fiche par Google (lien public de la fiche).
  // Vide = aucun lien ni bouton Google affiché, rien dans les données structurées.
  googleBusinessUrl: '',
  // Ajouter au moins 3 vrais avis MP Web Local mot pour mot — auteur, note, mois/année, sans inventer de commune.
  // Format : { author: 'Prénom N.', rating: 5, date: 'janvier 2027', text: '…' }
  // Le bloc d'avis ne s'affiche qu'à partir de 3 avis.
  avisClients: [],
  // Autres profils publics (LinkedIn, Facebook…), optionnel
  sameAs: [],

  // --- Formulaire de contact ----------------------------------
  // Envoi par e-mail via Resend : fonction serveur api/contact.js (voir README).
  formEndpoint: '/api/contact',

  // --- Offres -------------------------------------------------
  // Utilisées par : cartes de tarifs (accueil + pages offres), formulaire de devis,
  // e-mail envoyé (api/contact.js) et données structurées Google.
  // `requiresSuivi: true` : un suivi mensuel est obligatoire avec cette création.
  offers: {
    site: [
      { id: 'vitrine', label: 'Site Vitrine Clé en main', amount: 490, price: 'dès 490 €', requiresSuivi: true, page: '/site-vitrine',
        tagline: 'L’essentiel pour être présent et rassurant en ligne.',
        desc: '1 à 5 pages, design mobile & ordinateur, formulaire de devis et bouton d’appel, SEO local, mentions légales, mise en ligne',
        features: ['Création complète (1 à 5 pages)', 'Design adapté au téléphone et à l’ordinateur', 'Formulaire de devis & bouton d’appel', 'Optimisation Google locale (SEO local)', 'Mentions légales & page confidentialité', 'Mise en ligne'] },
      { id: 'pro', label: 'Site Pro sur mesure', amount: 890, price: 'dès 890 €', requiresSuivi: true, page: '/site-pro',
        tagline: 'Pour les restaurants et les pros qui veulent aller plus loin.',
        desc: 'Tout de la Vitrine + réservation / commande en ligne, carte centralisée, espace pro sécurisé (comptes client et admin), SEO local multi-pages',
        features: ['Tout ce qu’il y a dans la Vitrine', 'Réservation ou commande en ligne', 'Carte / catalogue centralisé', 'Espace pro sécurisé : comptes client et admin distincts', 'SEO local multi-pages'] },
      { id: 'aucun', label: 'Aucun site / Autre demande', price: '', requiresSuivi: false,
        desc: 'Uniquement un suivi mensuel, ou une simple question' },
    ],
    suivi: [
      { id: 'essentielle', label: 'Maintenance Essentielle', amount: 39, price: '39 €/mois',
        tagline: 'Votre site reste en ligne, sécurisé et à jour.',
        desc: 'Hébergement, sécurité HTTPS, nom de domaine, petites modifications (horaires, textes, photos)',
        features: ['Hébergement', 'Sécurité (HTTPS, le petit cadenas)', 'Renouvellement du nom de domaine', 'Petites modifications sur demande (horaires, textes, photos)'] },
      { id: 'visibilite', label: 'Accompagnement Visibilité Google', amount: 79, price: '79 €/mois', badge: 'Conseillé',
        tagline: 'Pour travailler votre présence dans les résultats locaux.',
        desc: 'Tout de l’Essentielle + suivi de votre fiche Google Business et publications régulières',
        features: ['Tout ce qu’il y a dans l’Essentielle', 'Suivi de votre fiche Google Business', 'Publications régulières sur votre fiche', 'Pour gagner en visibilité face aux concurrents de votre secteur'] },
    ],
    // Modalités communes (affichées sur les cartes, la FAQ et le formulaire)
    terms: 'Prix de départ nets. Suivi mensuel obligatoire avec une création, sans engagement de durée. Devis gratuit.',
  },

  // --- Réalisations -------------------------------------------
  // false → page /realisations, aperçu sur l'accueil et liens « Réalisations » retirés partout
  showRealisations: true,

  // Études de cas : uniquement des projets réels et vérifiables.
  // Une maquette doit porter kind: 'demo' (affichée « Concept / Démo », jamais comme un client).
  projects: [
    {
      kind: 'real',
      name: 'MP Auto Perfection',
      url: 'https://mp-autoperfection.fr',
      sector: 'Nettoyage auto et textile à domicile',
      relation: 'Ma propre entreprise : j’y applique et teste la méthode que je propose à mes clients.',
      description: 'Refonte orientée SEO local pour un service mobile de nettoyage auto et textile, sur le bassin 74 / 01 / 73.',
      highlights: ['Tarifs transparents', 'Fiches chantiers uniques', 'Maillage interne', 'Conformité légale', 'Page dédiée canapé', 'Optimisation mobile'],
      video: {
        // Option A : fichier vidéo déposé dans /public/videos/
        src: '/videos/mp-auto-perfection.mp4',
        // Option B : vidéo YouTube → mettez seulement l'identifiant (ex. 'dQw4w9WgXcQ')
        youtubeId: '',
        // Image d'aperçu déposée dans /public/images/ (une version .webp du même nom est utilisée si elle existe)
        poster: '/images/mp-auto-perfection.jpg',
        // Infos pour Google
        uploadDate: '2026-12-18',
        duration: 'PT33S', // 33 secondes
      },
    },
  ],
};
