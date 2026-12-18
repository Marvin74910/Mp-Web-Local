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
  // Adresse d'envoi du formulaire (Formspree, Web3Forms, Getform…).
  // Ex. : 'https://formspree.io/f/abcdwxyz'
  // Si vide : le formulaire ouvre la messagerie du visiteur, pré-remplie.
  formEndpoint: '',

  // --- Réalisations -------------------------------------------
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
