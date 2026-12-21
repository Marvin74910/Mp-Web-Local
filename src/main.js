(function () {
  'use strict';
  var d = document, w = window;

  /* Menu mobile */
  var toggle = d.querySelector('.menu-toggle');
  var nav = d.getElementById('menu');
  if (toggle && nav) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* Apparition douce des blocs + barre d'action mobile */
  var reveals = d.querySelectorAll('.reveal');
  var bar = d.querySelector('.mobile-bar');
  var hero = d.querySelector('.hero');
  var contact = d.getElementById('contact');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          el.classList.add('is-in');
          io.unobserve(el);
          /* Une fois apparu, l'élément retrouve ses transitions normales (survol des cartes…) */
          setTimeout(function () { el.classList.remove('reveal', 'is-in'); el.style.removeProperty('--reveal-delay'); }, 700 + (parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0) * 1000);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    /* Cascade : les blocs voisins (cartes, offres, étapes) apparaissent l'un après l'autre */
    reveals.forEach(function (el) {
      var i = 0, p = el.previousElementSibling;
      while (p) { if (p.classList.contains('reveal')) i++; p = p.previousElementSibling; }
      if (i) el.style.setProperty('--reveal-delay', Math.min(i, 4) * 0.09 + 's');
      io.observe(el);
    });

    if (bar && hero) {
      var heroVisible = true, contactVisible = false;
      var update = function () { bar.classList.toggle('is-visible', !heroVisible && !contactVisible); };
      new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; update(); }).observe(hero);
      if (contact) new IntersectionObserver(function (e) { contactVisible = e[0].isIntersecting; update(); }, { threshold: 0.15 }).observe(contact);
    }
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    if (bar) bar.classList.add('is-visible');
  }

  /* Lecteur vidéo : la vidéo n'est chargée qu'au clic (page ultra légère) */
  d.querySelectorAll('[data-video]').forEach(function (box) {
    var btn = box.querySelector('.video-facade');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var yt = box.getAttribute('data-youtube');
      var src = box.getAttribute('data-src');
      var title = box.getAttribute('data-title') || 'Vidéo';
      var showFallback = function () {
        box.innerHTML = '';
        var fb = d.createElement('div');
        fb.className = 'video-fallback';
        fb.innerHTML = '<p><strong>La vidéo arrive très bientôt.</strong></p><p>En attendant, découvrez le site en direct :</p>';
        var a = d.createElement('a');
        a.className = 'btn btn-accent';
        a.href = box.getAttribute('data-url') || '#';
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'Voir le site';
        fb.appendChild(a);
        box.appendChild(fb);
      };
      if (yt) {
        var f = d.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yt) + '?autoplay=1&rel=0&modestbranding=1';
        f.title = title;
        f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        box.innerHTML = '';
        box.appendChild(f);
        return;
      }
      if (!src) { showFallback(); return; }
      var v = d.createElement('video');
      v.controls = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('aria-label', title);
      var poster = box.getAttribute('data-poster');
      if (poster) v.poster = poster;
      v.addEventListener('error', showFallback, true);
      var s = d.createElement('source');
      s.src = src;
      s.type = 'video/mp4';
      s.addEventListener('error', showFallback);
      v.appendChild(s);
      box.innerHTML = '';
      box.appendChild(v);
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  });

  /* Choix des offres : suivi mensuel obligatoire avec une création, récapitulatif, pré-sélection */
  var offerForm = d.getElementById('contact-form');
  var suiviWrap = d.getElementById('suivi-wrap');
  var fsSuivi = d.getElementById('fs-suivi');
  var suiviError = d.getElementById('suivi-error');
  var recapText = d.getElementById('recap-text');
  var checkedIn = function (name) { return offerForm ? offerForm.querySelector('input[name="' + name + '"]:checked') : null; };
  var suiviRequired = function () { var s = checkedIn('site'); return !!(s && s.getAttribute('data-requires-suivi')); };
  var updateOffers = function () {
    if (!offerForm || !suiviWrap) return;
    var site = checkedIn('site'), suivi = checkedIn('suivi'), req = suiviRequired();
    // Bloc visible dès qu'un site est choisi (obligatoire) ou si un suivi seul est demandé (facultatif)
    var show = !!site || !!suivi;
    suiviWrap.classList.toggle('is-collapsed', !show);
    suiviWrap.setAttribute('aria-hidden', show ? 'false' : 'true');
    fsSuivi.querySelector('[data-title-required]').hidden = !req && !!site;
    fsSuivi.querySelector('[data-title-optional]').hidden = req || !site;
    fsSuivi.querySelectorAll('input').forEach(function (i) { i.required = req; });
    if (suivi || !req) {
      fsSuivi.classList.remove('is-invalid'); suiviError.textContent = '';
      var st = offerForm.querySelector('.form-status');
      if (st && st.classList.contains('is-error') && /suivi mensuel/.test(st.textContent)) { st.textContent = ''; st.className = 'form-status'; }
    }
    // Récapitulatif en temps réel
    var parts = [];
    if (site) {
      var sp = site.getAttribute('data-price');
      parts.push(site.value === 'aucun' ? 'Autre demande (sans création de site)' : site.getAttribute('data-label') + (sp ? ' (' + sp + ')' : ''));
    }
    if (suivi) parts.push(suivi.getAttribute('data-label') + ' (' + suivi.getAttribute('data-price') + ')');
    if (recapText) recapText.textContent = parts.length ? parts.join(' + ') : 'aucune offre choisie pour l’instant';
  };
  if (offerForm) {
    offerForm.addEventListener('change', function (e) { if (e.target.name === 'site' || e.target.name === 'suivi') updateOffers(); });
    offerForm.addEventListener('reset', function () { setTimeout(updateOffers, 0); });
    updateOffers();
  }
  // Boutons de la section Tarifs : défilement vers le formulaire (lien #contact) + offre pré-cochée
  d.querySelectorAll('[data-pick-site], [data-pick-suivi]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!offerForm) return; // autre page : le lien /?site=…#contact pré-sélectionne l'offre à l'arrivée
      var name = a.hasAttribute('data-pick-site') ? 'site' : 'suivi';
      var input = offerForm.querySelector('input[name="' + name + '"][value="' + a.getAttribute('data-pick-' + name) + '"]');
      if (input) { input.checked = true; updateOffers(); }
      var target = d.getElementById('contact');
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#contact');
      }
    });
  });
  /* Pré-sélection depuis les pages offres : /?site=pro#contact ou /?suivi=visibilite#contact */
  if (offerForm && w.URLSearchParams) {
    var params = new URLSearchParams(w.location.search);
    ['site', 'suivi'].forEach(function (name) {
      var v = params.get(name);
      var input = v && offerForm.querySelector('input[name="' + name + '"][value="' + v.replace(/[^a-z0-9-]/gi, '') + '"]');
      if (input) input.checked = true;
    });
    updateOffers();
  }

  /* Formulaire de contact */
  var form = d.getElementById('contact-form');
  if (form) {
    var status = form.querySelector('.form-status');
    var setStatus = function (txt, ok) {
      status.textContent = txt;
      status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error');
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = null;
      form.querySelectorAll('[required]:not([type="radio"])').forEach(function (f) {
        var bad = !f.checkValidity();
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad && !invalid) invalid = f;
      });
      if (invalid) {
        setStatus(invalid.type === 'tel' && invalid.value ? 'Merci d’indiquer un numéro de téléphone valide.' : 'Merci de remplir votre nom et votre téléphone.', false);
        invalid.focus();
        return;
      }
      if (suiviRequired() && !checkedIn('suivi')) {
        var msgSuivi = 'Veuillez choisir un suivi mensuel pour accompagner la création de votre site.';
        fsSuivi.classList.add('is-invalid');
        suiviError.textContent = msgSuivi;
        setStatus(msgSuivi, false);
        fsSuivi.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var firstSuivi = fsSuivi.querySelector('input');
        if (firstSuivi) firstSuivi.focus({ preventScroll: true });
        return;
      }
      if (form.elements._gotcha && form.elements._gotcha.value) return;

      var data = new FormData(form);
      // Envoi toujours vers la fonction serveur (Resend) : jamais de mailto
      var endpoint = form.getAttribute('action') || '/api/contact';
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      setStatus('Envoi en cours…', true);
      var payload = {};
      data.forEach(function (v, k) { payload[k] = v; });
      fetch(endpoint, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (!r.ok || !j.ok) throw new Error(j.error || r.status);
            form.reset();
            setStatus('Merci ! Votre demande est bien partie : je vous réponds sous 2 h (lundi au samedi, 8h–20h).', true);
          });
        })
        .catch(function (e) {
          var why = e && /[a-zé]/i.test(e.message) && !/fetch|network/i.test(e.message) ? e.message + ' ' : '';
          setStatus(why + 'Si besoin, appelez-moi directement au ' + form.getAttribute('data-phone') + ', c’est encore plus rapide !', false);
        })
        .then(function () { btn.disabled = false; });
    });
  }

  /* Année du pied de page */
  d.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
