/**
 * ============================================================
 *  MP Web Local — configuration du site
 * ============================================================
 *  C'est le SEUL fichier à modifier pour mettre à jour vos
 *  coordonnées, votre SIRET ou ajouter une réalisation.
 *  Ce qui reste à compléter est signalé par un avertissement
 *  à chaque build (`npm run build`).
 * ============================================================
 */
export default {
  // Doit correspondre au domaine principal choisi dans Vercel > Settings > Domains
  // (actuellement www.mpweblocal.fr, l'apex mpweblocal.fr y redirige).
  siteUrl: 'https://www.mpweblocal.fr',
  brand: 'MP Web Local',

  // --- Identité légale (mentions légales) ---------------------
  vatMention: 'TVA non applicable, art. 293 B du CGI',
  ownerName: 'Marvin Pretotto',
  legalStatus: 'Entrepreneur individuel (micro-entreprise)',
  siret: '989 685 102 00018',

  // --- Coordonnées --------------------------------------------
  phone: {
    display: '06 43 40 02 12',
    e164: '+33643400212', // même numéro au format international (liens d'appel)
  },
  email: 'contact@mpweblocal.fr',

  // Adresse : laissez vide ce que vous ne voulez pas afficher.
  // La ville et le code postal aident beaucoup le référencement local.
  address: {
    street: '',
    postalCode: '74910',
    locality: 'Saint-Germain-sur-Rhône',
    region: 'Auvergne-Rhône-Alpes',
    country: 'FR',
  },

  // Horaires où vous êtes joignable (affichés + transmis à Google)
  hours: {
    label: 'Du lundi au samedi, 8h – 19h',
    schema: [{ days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '19:00' }],
  },

  // Lien de votre fiche Google Business, Facebook, LinkedIn… (optionnel)
  sameAs: [],

  // --- Formulaire de contact ----------------------------------
  // Envoi par e-mail via Resend : fonction serveur api/contact.js (voir README).
  formEndpoint: '/api/contact',

  // --- Offres proposées dans le formulaire de devis --------------
  // Utilisées par le formulaire (cartes à cocher) ET par l'e-mail envoyé (api/contact.js).
  // `requiresSuivi: true` : un suivi mensuel est obligatoire avec cette création.
  offers: {
    site: [
      { id: 'vitrine', label: 'Site Vitrine Clé en main', price: 'dès 490 €', requiresSuivi: true,
        desc: '1 à 5 pages, design mobile & ordinateur, formulaire et bouton d’appel, optimisation Google locale, mise en ligne' },
      { id: 'pro', label: 'Site Pro / Catalogue', price: 'dès 890 €', requiresSuivi: true,
        desc: 'Tout de la Vitrine + pages services détaillées, catalogue produits / véhicules ou devis avancé' },
      { id: 'aucun', label: 'Aucun site / Autre demande', price: '', requiresSuivi: false,
        desc: 'Uniquement un suivi mensuel, ou une simple question' },
    ],
    suivi: [
      { id: 'essentielle', label: 'Maintenance Essentielle', price: '39 €/mois',
        desc: 'Hébergement, sécurité HTTPS, nom de domaine, petites modifications (horaires, textes, photos)' },
      { id: 'visibilite', label: 'Accompagnement Visibilité Google', price: '79 €/mois', badge: 'Conseillé',
        desc: 'Tout de l’Essentielle + suivi de votre fiche Google Business et publications régulières' },
    ],
  },

  // --- Réalisations -------------------------------------------
  // Afficher la section « Mes réalisations » sur la page d'accueil ?
  //   false → section masquée, liens « Réalisations » retirés du menu et du pied de page
  //   true  → section, liens et données vidéo pour Google réaffichés automatiquement
  showRealisations: false,

  // Pour ajouter une réalisation, copiez un bloc { ... } et adaptez-le.
  projects: [
    {
      name: 'MP Auto Perfection',
      url: 'https://mp-autoperfection.fr',
      sector: 'Professionnel de l’automobile',
      description: 'Site rapide, présentation claire des prestations et optimisation locale sur Google.',
      highlights: ['Rapide sur téléphone', 'Prestations claires', 'Visible sur Google en local'],
      video: {
        // Option A : fichier vidéo déposé dans /public/videos/
        src: '/videos/mp-auto-perfection.mp4',
        // Option B : vidéo YouTube → mettez seulement l'identifiant (ex. 'dQw4w9WgXcQ')
        youtubeId: '',
        // Image d'aperçu (optionnelle) déposée dans /public/images/ — ex. '/images/mp-auto-perfection.jpg'
        poster: '/images/mp-auto-perfection.jpg',
        // Infos pour Google (remplies = la vidéo peut apparaître dans les résultats vidéo)
        uploadDate: '2026-12-18',
        duration: 'PT33S', // 33 secondes
      },
    },
  ],
};
