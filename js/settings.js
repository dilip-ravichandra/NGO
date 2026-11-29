/**
 * The General Settings page (settings.html, and #settings in the React copy). Every option here does something.
 * Appearance, text size and readability are applied by js/fonts.js before a page is drawn, so they hold on every page.
 */
(function () {
  const G = window.GIGF;
  const say = (en, kn, hi) => G.tr({ en, kn, hi });
  const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const choice = (name, value, label, on) => `<button type="button" data-${name}="${value}" aria-pressed="${on}">${label}</button>`;
  const row = (title, buttons, hint) => `<div class="set-row"><div class="set-name"><b>${title}</b>${hint ? `<small>${hint}</small>` : ''}</div><div class="set-pick">${buttons}</div></div>`;
  const card = (title, body, id) => `<section class="card card-body set-card" id="${id}"><h3>${title}</h3>${body}</section>`;

  function markup() {
    const u = G.Auth.current(), admin = !!u && /ADMIN/.test(u.role), lang = G.lang();
    const font = read('gigf_font', ''), easy = read('gigf_readable', '') === 'on', motion = !document.documentElement.classList.contains('no-motion');
    const onOff = (name, on) => choice(name, 'on', say('On', 'ಆನ್', 'चालू'), on) + choice(name, 'off', say('Off', 'ಆಫ್', 'बंद'), !on);
    const appearance = card('🎨 ' + say('Appearance', 'ಗೋಚರತೆ', 'रूप-रंग'), row(say('Theme', 'ಬಣ್ಣ ವಿನ್ಯಾಸ', 'थीम'),
      `<span class="theme-pick"><button type="button" data-theme-set="light">☀️ ${say('Light', 'ತಿಳಿ', 'हल्का')}</button><button type="button" data-theme-set="dark">🌙 ${say('Dark', 'ಗಾಢ', 'गहरा')}</button><button type="button" data-theme-set="system">💻 ${say('System default', 'ಸಾಧನದಂತೆ', 'डिवाइस के अनुसार')}</button></span>`), 'setAppearance');
    const access = card('♿ ' + say('Accessibility', 'ಸುಲಭ ಬಳಕೆ', 'सुगमता'),
      row(say('Text size', 'ಅಕ್ಷರ ಗಾತ್ರ', 'अक्षर का आकार'), choice('font', '', say('Normal', 'ಸಾಮಾನ್ಯ', 'सामान्य'), !font) + choice('font', 'large', say('Large', 'ದೊಡ್ಡ', 'बड़ा'), font === 'large') + choice('font', 'larger', say('Larger', 'ಇನ್ನೂ ದೊಡ್ಡ', 'और बड़ा'), font === 'larger'))
      + row(say('Easier reading', 'ಸುಲಭ ಓದು', 'आसान पढ़ना'), onOff('readable', easy), say('More space between lines, plain lettering, underlined links.', 'ಸಾಲುಗಳ ನಡುವೆ ಹೆಚ್ಚು ಜಾಗ, ಸರಳ ಅಕ್ಷರ, ಅಡಿಗೆರೆ ಇರುವ ಕೊಂಡಿಗಳು.', 'पंक्तियों में अधिक जगह, सादे अक्षर, रेखांकित लिंक।'))
      + row(say('Animations', 'ಚಲನೆಗಳು', 'एनिमेशन'), onOff('motion', motion)), 'setAccess');
    const language = card('🌐 ' + say('Language', 'ಭಾಷೆ', 'भाषा'), row(say('Site language', 'ತಾಣದ ಭಾಷೆ', 'साइट की भाषा'), G.LANGS.map((l) => choice('set-lang', l.c, l.l, l.c === lang)).join('')), 'setLanguage');
    let notices = '';
    if (u) {
      const bell = read('gigf_bell', '') !== 'off';
      let body = row(say('Notification bell', 'ಸೂಚನೆ ಗಂಟೆ', 'सूचना घंटी'), onOff('bell', bell), say('Shows the bell at the top of the page.', 'ಪುಟದ ಮೇಲ್ಭಾಗದಲ್ಲಿ ಗಂಟೆ ತೋರಿಸುತ್ತದೆ.', 'पेज के ऊपर घंटी दिखाता है।'));
      if (admin && 'Notification' in window) {
        const on = Notification.permission === 'granted' && read('gigf_popups', '') !== 'off';
        body += row('Pop-up alerts', onOff('popups', on), Notification.permission === 'denied' ? 'Your browser is blocking alerts for this site.' : 'While the admin portal is open.');
      }
      notices = card('🔔 ' + say('Notifications', 'ಸೂಚನೆಗಳು', 'सूचनाएँ'), body, 'setNotices');
    }
    const account = card('👤 ' + say('Account', 'ಖಾತೆ', 'खाता'), u
      ? `<p class="set-who" data-notr><b>${G.esc(u.name)}</b><br>${G.esc(u.email)}${u.phone ? '<br>' + G.esc(u.phone) : ''}</p>
        <div class="set-pick"><a class="btn btn-ghost" href="${admin ? 'admin.html' : 'dashboard.html'}">${admin ? '🛠️ Admin portal' : '📊 ' + say('My account', 'ನನ್ನ ಖಾತೆ', 'मेरा खाता')}</a><button type="button" class="btn btn-orange" id="setLogout">🚪 ${say('Log out', 'ಲಾಗ್ ಔಟ್', 'लॉग आउट')}</button></div>`
      : `<p class="set-who">${say('You are not signed in.', 'ನೀವು ಲಾಗಿನ್ ಆಗಿಲ್ಲ.', 'आपने लॉग इन नहीं किया है।')}</p><div class="set-pick"><a class="btn btn-primary" href="login.html?next=settings.html">🔑 ${say('Log in', 'ಲಾಗಿನ್', 'लॉग इन')}</a></div>`, 'setAccount');
    return appearance + access + language + notices + account;
  }

  function mount(box) {
    if (!box) return;
    const draw = () => { box.innerHTML = markup(); };
    box.setAttribute('data-notr', '');
    box.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset, root = document.documentElement, save = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (x) { } };
      if (b.id === 'setLogout') { G.Auth.logout(); location.href = 'index.html'; return; }
      if (d.setLang) { G.setLang(d.setLang); return; }
      if (d.font !== undefined) { save('gigf_font', d.font); G.applyPrefs(); }
      else if (d.readable) { save('gigf_readable', d.readable === 'on' ? 'on' : ''); G.applyPrefs(); }
      else if (d.motion) {
        const off = d.motion === 'off'; root.classList.toggle('no-motion', off); save('gigf_motion', d.motion);
        const f = document.querySelector('#motionBtn b'); if (f) f.textContent = off ? 'Off' : 'On';
      } else if (d.bell) { save('gigf_bell', d.bell === 'off' ? 'off' : ''); G.applyPrefs(); }
      else if (d.popups) {
        save('gigf_popups', d.popups === 'off' ? 'off' : '');
        if (d.popups === 'on' && Notification.permission === 'default') { Notification.requestPermission().then(draw); return; }
      } else return;   // the theme buttons are handled by js/fonts.js
      draw();
    };
    draw();
  }

  G.settingsPage = { mount };
  G.boot(() => mount(document.getElementById('settingsBox')));
})();
