(function () {
  'use strict';
  var d = document;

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
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });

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

  /* Bouton d'une offre → message pré-rempli */
  var msg = d.getElementById('f-message');
  d.querySelectorAll('[data-offer]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (msg && !msg.value.trim()) msg.value = 'Bonjour, je suis intéressé(e) par l’offre « ' + a.getAttribute('data-offer') + ' ». ';
    });
  });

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
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.checkValidity();
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad && !invalid) invalid = f;
      });
      if (invalid) {
        setStatus(invalid.type === 'tel' && invalid.value ? 'Merci d’indiquer un numéro de téléphone valide.' : 'Merci de remplir votre nom et votre téléphone.', false);
        invalid.focus();
        return;
      }
      if (form.elements._gotcha && form.elements._gotcha.value) return;

      var data = new FormData(form);
      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint) {
        var body = 'Nom : ' + data.get('nom') + '\nEntreprise : ' + (data.get('entreprise') || '-') + '\nTéléphone : ' + data.get('telephone') + '\n\n' + (data.get('message') || '');
        window.location.href = 'mailto:' + form.getAttribute('data-email') + '?subject=' + encodeURIComponent('Demande de devis – ' + (data.get('entreprise') || data.get('nom'))) + '&body=' + encodeURIComponent(body);
        setStatus('Votre messagerie s’ouvre pour envoyer la demande. Sinon, appelez-moi directement !', true);
        return;
      }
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
            setStatus('Merci ! Votre demande est bien partie, je vous rappelle très vite.', true);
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
