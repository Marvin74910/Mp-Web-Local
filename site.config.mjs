/**
 * ============================================================
 *  MP Web Local — configuration du site
 * ============================================================
 *  C'est le SEUL fichier à modifier pour mettre à jour vos
 *  coordonnées, votre SIRET ou ajouter une réalisation.
 *  Les valeurs marquées « À COMPLÉTER » sont signalées par un
 *  avertissement à chaque build (`npm run build`).
 * ============================================================
 */
export default {
  siteUrl: 'https://mpweblocal.fr',
  brand: 'MP Web Local',

  // --- Identité légale (mentions légales) ---------------------
  ownerName: 'Prénom NOM', // À COMPLÉTER : votre nom (entrepreneur individuel)
  legalStatus: 'Entrepreneur individuel (micro-entreprise)',
  siret: 'XXX XXX XXX XXXXX', // À COMPLÉTER : votre numéro SIRET (14 chiffres)

  // --- Coordonnées --------------------------------------------
  phone: {
    display: '06 00 00 00 00', // À COMPLÉTER : affichage du numéro
    e164: '+33600000000', // À COMPLÉTER : même numéro au format international (lien d'appel)
  },
  email: 'contact@mpweblocal.fr',

  // Adresse : laissez vide ce que vous ne voulez pas afficher.
  // La ville et le code postal aident beaucoup le référencement local.
  address: {
    street: '',
    postalCode: '', // ex. '74000'
    locality: '', // ex. 'Annecy'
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
        poster: '',
        // Infos pour Google (remplies = la vidéo peut apparaître dans les résultats vidéo)
        uploadDate: '', // ex. '2026-12-18'
        duration: '', // ex. 'PT1M30S' pour 1 min 30
      },
    },
  ],
};
