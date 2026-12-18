# MP Web Local — site vitrine (mpweblocal.fr)

Site one-page ultra léger (HTML/CSS/JS pur, **aucune dépendance**), pensé mobile d'abord et optimisé pour le référencement local en Haute-Savoie (74), Savoie (73) et Ain (01).

- Page d'accueil ≈ 14 Ko compressée, CSS et JS intégrés : **une seule requête** pour l'affichage.
- Aucune police externe, aucun traceur, aucun cookie.
- Données structurées Schema.org (`ProfessionalService` / `LocalBusiness`, zones desservies, offres et prix, horaires, `WebSite`, `WebPage`, `VideoObject` automatique dès que la vidéo est renseignée).
- `sitemap.xml`, `robots.txt`, balises Open Graph, page 404, mentions légales.

## 1. Compléter vos informations

Tout se règle dans **`site.config.mjs`** :

Coordonnées déjà renseignées : Marvin Pretotto, EI (micro-entreprise), SIRET 989 685 102 00018, Saint-Germain-sur-Rhône (74910), 06 43 40 02 12, contact@mpweblocal.fr.

Reste éventuellement à régler :

| Champ | À faire |
|---|---|
| `hours` | Vos horaires de disponibilité |
| `sameAs` | Lien de votre fiche Google Business, réseaux sociaux |
| `formEndpoint` | Adresse d'envoi du formulaire (voir ci-dessous) |

Chaque build affiche la liste de ce qui reste à compléter.

## 2. Vidéo de MP Auto Perfection

1. Déposez la vidéo dans `public/videos/mp-auto-perfection.mp4` (MP4 H.264, 720p, idéalement < 15 Mo).
2. (Optionnel) Déposez une image d'aperçu dans `public/images/` et indiquez-la dans `video.poster`.
3. Renseignez `video.uploadDate` (ex. `2026-12-18`) pour que Google puisse l'afficher dans ses résultats vidéo.

Vidéo sur YouTube ? Remplissez seulement `video.youtubeId`.
La vidéo n'est chargée qu'au clic sur « Play », donc la page reste rapide. Tant qu'elle n'est pas déposée, le lecteur affiche « La vidéo arrive très bientôt » avec un lien vers le site.

La vidéo actuelle (33 s, 1920x1080, H.264, 4,6 Mo) et son aperçu ont été générés automatiquement à partir du vrai site par `tools/video/make-video.cjs` (capture image par image, titres noir & or, encodage ffmpeg). Pour une nouvelle réalisation : copiez `tools/video/mp-auto-perfection.plan.json`, adaptez l'adresse, les positions de défilement (`node tools/video/discover.cjs <url>`) et les titres, puis lancez `node tools/video/make-video.cjs <plan>` (nécessite Playwright et ffmpeg).

**Ajouter une réalisation** : copiez le bloc `{ name: 'MP Auto Perfection', … }` dans `projects` et adaptez-le.

## 3. Formulaire de contact (Resend)

Les demandes sont envoyées par e-mail via [Resend](https://resend.com) par la fonction serveur `api/contact.js` (route `POST /api/contact`, déployée automatiquement par Vercel). Elle fonctionne aussi pour les visiteurs sans JavaScript (redirection vers `/merci` ou `/erreur-envoi`) et inclut un champ piège anti-robots, une limite d'envois par adresse IP et un contrôle de l'origine.

Variables d'environnement à définir dans **Vercel → Settings → Environment Variables** (environnement *Production*, et *Preview* si vous testez les aperçus), puis **redéployer** :

| Variable | Obligatoire | Valeur |
|---|---|---|
| `RESEND_API_KEY` | oui | Clé API Resend (`re_…`), permission *Sending access* sur le domaine `mpweblocal.fr` |
| `CONTACT_TO_EMAIL` | conseillée | Adresse qui reçoit les demandes (plusieurs possibles, séparées par des virgules). Par défaut : `mp.autoperfection74@gmail.com` |
| `CONTACT_FROM_EMAIL` | non | Expéditeur. Par défaut : `MP Web Local <contact@mpweblocal.fr>` (doit être sur le domaine vérifié dans Resend) |

En cas de problème : Vercel → Deployments → *Functions* / *Logs* (messages `[contact]`) et Resend → *Emails*.

## 4. Tester en local

```bash
npm run build        # génère dist/
npm run dev          # build + aperçu sur http://localhost:3000
```

## 5. Mise en ligne sur Vercel

1. Importez le dépôt GitHub dans Vercel : la configuration (`vercel.json`) est déjà prête (build `node build.mjs`, dossier `dist`).
2. Dans *Settings → Domains*, ajoutez `mpweblocal.fr` **et** `www.mpweblocal.fr`. Le domaine principal est `www.mpweblocal.fr` (l'apex y redirige). La redirection se règle **uniquement** dans Vercel : si vous changez de domaine principal, mettez à jour `siteUrl` dans `site.config.mjs` (ne pas ajouter de redirection dans `vercel.json`, cela créerait une boucle).
3. Après la mise en ligne :
   - [Google Search Console](https://search.google.com/search-console) : ajoutez le domaine et envoyez `https://www.mpweblocal.fr/sitemap.xml`.
   - Créez/complétez votre **fiche Google Business** (catégorie « Concepteur de sites Web »), avec le lien vers le site, puis ajoutez ce lien dans `sameAs`.
   - Vérifiez les données structurées avec le [test des résultats enrichis](https://search.google.com/test/rich-results).

## Identité visuelle

- Logo vectoriel (MP + montagne, argent et or) : `src/partials/logo-mark.svg` (utilisé dans l'en-tête et le pied de page) et `public/logo-mark.svg`.
- Icônes : `public/favicon.svg`, `favicon-32/48.png`, `apple-touch-icon.png`, `icon-192/512.png` ; image de partage `public/og-image.jpg`.
- Palette (variables en tête de `src/styles.css`) : noir bleuté `#080C14` / `#0B111E`, or champagne `#F5D6A1` → `#E8B87D` → `#D4A366`, argent `#CBD5E1`.

## Structure

```
site.config.mjs     ← vos informations (seul fichier à modifier)
src/index.html      ← page d'accueil (gabarit)
src/mentions-legales.html, src/404.html
src/partials/footer.html
src/styles.css, src/main.js
public/             ← images, icônes, vidéos (copiés tels quels)
build.mjs           ← génère dist/
```
