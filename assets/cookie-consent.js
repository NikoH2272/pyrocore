/**
 * PROYECTN — Cookie Consent Manager
 * Controla la carga de Google Analytics según el consentimiento del usuario.
 * Se carga en lugar de los scripts gtag en el <head>.
 */
(function () {
  'use strict';

  var CONSENT_KEY = 'pn_cookie_consent';
  var GA_IDS = ['G-9HB0VRD5YF'];

  function getConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function setConsent(val) {
    try { localStorage.setItem(CONSENT_KEY, val); } catch (e) {}
  }

  function loadGA() {
    if (window._pnGALoaded) return;
    window._pnGALoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    GA_IDS.forEach(function (id) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(s);
      window.gtag('config', id);
    });
  }

  function removeBanner() {
    var b = document.getElementById('pn-cookie-banner');
    if (b) {
      b.dataset.closing = '1';
      b.style.transform = 'translateY(calc(100% + 20px))';
      b.style.opacity = '0';
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 350);
    }
  }

  // Corta o reanuda Analytics en la página abierta; al cortar borra también sus cookies.
  function allowGA(allowed) {
    GA_IDS.forEach(function (id) { window['ga-disable-' + id] = !allowed; });
    if (allowed) return;
    var host = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_g(a|id)(_|$)/.test(name)) return;
      var gone = name + '=;path=/;max-age=0';
      document.cookie = gone;
      document.cookie = gone + ';domain=.' + host;
    });
  }

  // Deja la página abierta según la elección: 'accepted', 'rejected' o ninguna
  function apply(consent) {
    allowGA(consent === 'accepted');
    if (consent === 'accepted') loadGA();
    if (consent) removeBanner();
    else showBanner();
    window.dispatchEvent(new CustomEvent('pn-consent', { detail: consent }));
  }

  function accept() {
    setConsent('accepted');
    apply('accepted');
  }

  function reject() {
    setConsent('rejected');
    apply('rejected');
  }

  // Cambios desde otra pestaña (también borrar los datos del sitio) y páginas recuperadas con "atrás"
  window.addEventListener('storage', function (e) {
    if (e.key === CONSENT_KEY || e.key === null) apply(getConsent());
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) apply(getConsent());
  });

  function showBanner() {
    if (!document.body) return document.addEventListener('DOMContentLoaded', showBanner);
    var old = document.getElementById('pn-cookie-banner');
    if (old) {
      // Uno que aún se está cerrando no cuenta: se quita ya y se crea otro
      if (!old.dataset.closing) return;
      old.remove();
    }

    var banner = document.createElement('div');
    banner.id = 'pn-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Preferencias de cookies');
    banner.innerHTML =
      '<div class="pn-cb-inner">' +
        '<div class="pn-cb-text">' +
          '<p class="pn-cb-title">Usamos cookies</p>' +
          '<p class="pn-cb-desc">Usamos Google Analytics para entender cómo se usa el sitio. ' +
          'Puedes aceptar o continuar solo con las cookies esenciales. ' +
          '<a href="https://proyectn.com/legal/cookies.html">Más info</a></p>' +
        '</div>' +
        '<div class="pn-cb-actions">' +
          '<button class="pn-cb-btn pn-cb-accept" onclick="window._pnConsent.accept()">Aceptar</button>' +
          '<button class="pn-cb-btn pn-cb-reject" onclick="window._pnConsent.reject()">Solo esenciales</button>' +
        '</div>' +
      '</div>';

    var style = document.createElement('style');
    style.textContent =
      '#pn-cookie-banner{' +
        'position:fixed;bottom:20px;left:50%;transform:translateX(-50%) translateY(0);' +
        'z-index:9999;width:calc(100% - 32px);max-width:680px;' +
        'background:#15181D;border:1px solid rgba(182,255,0,.22);' +
        'border-radius:14px;padding:18px 20px;' +
        'box-shadow:0 8px 32px rgba(0,0,0,.6);' +
        'transition:transform .35s cubic-bezier(.32,.72,0,1),opacity .35s ease;' +
        'font-family:"Inter",system-ui,sans-serif;' +
      '}' +
      '.pn-cb-inner{display:flex;align-items:center;gap:16px;flex-wrap:wrap;}' +
      '.pn-cb-text{flex:1;min-width:200px;}' +
      '.pn-cb-title{margin:0 0 4px;font-size:.88rem;font-weight:700;color:#F4F5F7;letter-spacing:.03em;}' +
      '.pn-cb-desc{margin:0;font-size:.78rem;color:#A8ADB6;line-height:1.5;}' +
      '.pn-cb-desc a{color:#B6FF00;text-underline-offset:2px;}' +
      '.pn-cb-actions{display:flex;gap:8px;flex-shrink:0;}' +
      '.pn-cb-btn{padding:9px 18px;border:none;border-radius:8px;font-size:.82rem;font-weight:600;cursor:pointer;letter-spacing:.04em;transition:opacity .15s;}' +
      '.pn-cb-btn:hover{opacity:.85;}' +
      '.pn-cb-accept{background:#B6FF00;color:#08090B;}' +
      '.pn-cb-reject{background:transparent;color:#A8ADB6;border:1px solid #30343B;}' +
      '.pn-cb-reject:hover{color:#F4F5F7;border-color:#50545C;}' +
      '@media(max-width:480px){' +
        '#pn-cookie-banner{bottom:0;left:0;transform:none;width:100%;max-width:none;border-radius:14px 14px 0 0;}' +
        '.pn-cb-inner{flex-direction:column;align-items:stretch;}' +
        '.pn-cb-actions{justify-content:stretch;}' +
        '.pn-cb-btn{flex:1;padding:11px;}' +
      '}';

    document.head.appendChild(style);

    // Empieza fuera de pantalla y anima entrada
    var mob = window.innerWidth <= 480;
    banner.style.opacity = '0';
    banner.style.transform = mob ? 'translateY(40px)' : 'translateX(-50%) translateY(20px)';
    document.body.appendChild(banner);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        banner.style.transition = 'transform .4s cubic-bezier(.32,.72,0,1), opacity .4s ease';
        banner.style.opacity = '1';
        banner.style.transform = mob ? 'translateY(0)' : 'translateX(-50%) translateY(0)';
      });
    });
  }

  // API pública
  window._pnConsent = { accept: accept, reject: reject };

  // Arranque
  var consent = getConsent();
  if (consent === 'accepted') {
    loadGA();
  } else if (!consent) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', showBanner);
    } else {
      showBanner();
    }
  }
  // Si consent === 'rejected', no hacemos nada (no cargamos GA, no mostramos banner)

})();
