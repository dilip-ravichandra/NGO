/* Loads Google Fonts WITHOUT blocking the page and without an inline event handler (keeps the Content-Security-Policy strict). */
(function () {
  var l = document.createElement('link');
  l.rel = 'stylesheet'; l.media = 'print';
  l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&family=Playfair+Display:ital,wght@0,600;0,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
  l.onload = function () { l.media = 'all'; };
  document.head.appendChild(l);
})();

/* ---------- the visitor's settings (js/settings.js). Applied here, before the page is drawn, so nothing flashes. ---------- */
(function () {
  var root = document.documentElement, device = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var get = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var set = function (name, value) { if (value) root.setAttribute(name, value); else root.removeAttribute(name); };
  var apply = function () {
    var theme = get('gigf_theme') || 'light';
    set('data-theme', theme === 'dark' || (theme === 'system' && device && device.matches) ? 'dark' : '');
    set('data-theme-choice', theme);
    set('data-font', get('gigf_font'));
    set('data-readable', get('gigf_readable'));
    set('data-bell', get('gigf_bell'));
  };
  apply();
  if (window.GIGF) window.GIGF.applyPrefs = apply; else window.gigfApplyPrefs = apply;
  if (device && device.addEventListener) device.addEventListener('change', apply);
  if (!window.addEventListener) return;
  window.addEventListener('storage', apply);   // changed in another tab
  document.addEventListener('click', function (e) {
    var pick = e.target && e.target.closest ? e.target.closest('[data-theme-set]') : null; if (!pick) return;
    try { localStorage.setItem('gigf_theme', pick.getAttribute('data-theme-set')); } catch (x) { }
    apply();
  });
})();
