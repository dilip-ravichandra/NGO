/**
 * What is on screen for every line of every awareness video.
 * A scene is either a picture / film of real or realistic people (moved slowly, zooming on the part being talked about),
 * or an animated drawing of what happens. To add a picture for a drawn line, put it in assets/ and change its entry here.
 */
(function () {
  const G = window.GIGF;
  /** picture: file, the point to look at (% across, % down), zoom at the start and at the end */
  const pic = (src, x, y, from, to) => ({ src, x, y, from: from || 1.05, to: to || 1.3 });
  const film = (src) => ({ src, film: true, x: 50, y: 40, from: 1, to: 1.08 });
  const draw = (name, part) => ({ draw: name, part: part || '' });

  const MEADOW = 'assets/hero_meadow.jpg', YOGA = 'assets/hero_yoga_banner.jpg', PRODUCE = 'assets/prog_lifestyle.jpg', HANDS = 'assets/prog_values.jpg';
  const PLANTING = 'assets/gallery/gallery1.jpg', TEAM = 'assets/gallery/gallery2.jpg', PAIR = 'assets/gallery/gallery3.jpg';
  const FILM1 = 'assets/gallery/gallery_video1.mp4', FILM2 = 'assets/gallery/gallery_video2.mp4';
  const WOMEN = 'assets/prog_women.jpg', PLATE = 'assets/balanced_plate.jpg';   // WOMEN is the programme's own picture

  G.awarenessScenes = {
    'only-one-earth': [pic(MEADOW, 70, 55, 1, 1.15), pic(MEADOW, 88, 30, 1.4, 2.1), draw('smog'), draw('cough'), draw('water'),
      pic(MEADOW, 82, 65, 1.3, 2), pic(PAIR, 50, 62, 1, 1.35), film(FILM1), pic(MEADOW, 60, 50, 1.3, 1)],
    'air-pollution-health': [draw('smog'), draw('body'), draw('body', 'head'), draw('cough'), draw('body', 'lungs'),
      draw('body', 'heart'), draw('body', 'liver'), pic(HANDS, 50, 50), draw('doctor')],
    'trees-and-clean-air': [draw('smog'), pic(HANDS, 52, 45), pic(MEADOW, 63, 40, 1.2, 1.8), pic(MEADOW, 63, 30, 1.8, 2.4),
      pic(PLANTING, 45, 60), film(FILM1), pic(PAIR, 48, 70, 1.1, 1.6), pic(TEAM, 50, 42), film(FILM2)],
    'five-ways-to-save-environment': [pic(MEADOW, 60, 50, 1, 1.2), pic(PLANTING, 45, 62), draw('water'), draw('bag'),
      draw('bins'), draw('bulb'), pic(TEAM, 50, 40), pic(MEADOW, 82, 55, 1.2, 1.8)],
    'yoga-for-beginners': [pic(YOGA, 55, 50, 1, 1.15), pic(YOGA, 11, 84, 1.5, 2.2), pic(YOGA, 20, 45, 1.2, 1.6), pic(YOGA, 38, 68, 1.5, 2),
      pic(YOGA, 58, 70, 1.4, 1.9), pic(YOGA, 56, 38, 1.5, 2), pic(YOGA, 56, 32, 2, 2.5), pic(YOGA, 72, 68, 1.4, 1.8), pic(YOGA, 55, 50, 1.4, 1)],
    'balanced-plate': [pic(PLATE, 50, 50, 1, 1.08), pic(PLATE, 50, 50, 1.1, 1.25), pic(PLATE, 40, 52, 1.2, 1.7), pic(PLATE, 60, 30, 1.2, 1.8), pic(PLATE, 58, 72, 1.2, 1.8),
      pic(PRODUCE, 30, 65, 1.4, 1.9), draw('water'), pic(PLATE, 50, 50, 1.3, 1), draw('doctor')],
    'women-shg-basics': [pic(WOMEN, 50, 40, 1, 1.1), pic(WOMEN, 50, 45, 1.1, 1.35), pic(WOMEN, 20, 55, 1.2, 1.6), pic(WOMEN, 48, 60, 1.2, 1.6),
      draw('bank'), draw('bank'), pic(WOMEN, 80, 45, 1.2, 1.5), draw('bank'), pic(WOMEN, 50, 45, 1.3, 1)],
    'our-mission-in-action': [film(FILM1), pic(TEAM, 50, 45), film(FILM2), pic(PLANTING, 40, 55),
      pic(HANDS, 52, 45), pic(PAIR, 45, 65), pic(PAIR, 40, 75, 1.4, 2), pic(PLANTING, 60, 40), film(FILM1)]
  };

  /* ---------- animated drawings (movement is in css/site.css) ---------- */
  const person = (x, y, shirt, extra, scale) => `<g transform="translate(${x} ${y}) scale(${scale || 1})">${extra || ''}
    <path d="M-24 118V62q0-26 24-26t24 26v56z" fill="${shirt}"/><path d="M-12 118v44M12 118v44" stroke="#1e3a5f" stroke-width="13" stroke-linecap="round"/>
    <circle cy="14" r="20" fill="#d99a6c"/><path d="M-20 10q2-24 20-24t20 24q-10-10-20-10T-20 10z" fill="#26150d"/>
    <circle cx="-7" cy="15" r="2.6" fill="#1c1917"/><circle cx="7" cy="15" r="2.6" fill="#1c1917"/></g>`;
  const arm = (d, cls) => `<path class="${cls || ''}" d="${d}" stroke="#d99a6c" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const puffs = (x, y, n, cls) => Array.from({ length: n }, (_, i) => `<circle class="${cls}" style="animation-delay:${(i * 0.55).toFixed(2)}s" cx="${x}" cy="${y}" r="${11 + (i % 3) * 4}"/>`).join('');

  const DRAWINGS = {
    smog: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#cbd5e1"/><rect x="-600" y="250" width="1840" height="600" fill="#78716c"/>
      <path d="M40 250V150l55 32v-32l55 32v-32l55 32v68z" fill="#7c2d12"/><rect x="215" y="80" width="26" height="170" fill="#9a3412"/><rect x="258" y="110" width="26" height="140" fill="#9a3412"/>
      <g fill="#57534e" opacity=".75">${puffs(228, 78, 7, 'd-smoke')}${puffs(271, 108, 6, 'd-smoke')}</g>
      <g class="d-car"><path d="M380 250v-24l26-6 18-22h56l22 22 30 6v24z" fill="#dc2626"/><circle cx="414" cy="252" r="13" fill="#1c1917"/><circle cx="500" cy="252" r="13" fill="#1c1917"/></g>
      <g fill="#78716c" opacity=".7">${puffs(372, 244, 4, 'd-exhaust')}</g>${person(335, 100, '#0369a1', '<rect x="-12" y="20" width="24" height="12" rx="5" fill="#fff" style="display:none"/>', 0.9)}`,
    cough: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#e2e8f0"/><rect x="-600" y="262" width="1840" height="600" fill="#a8a29e"/>
      <g fill="#78716c" opacity=".55">${puffs(90, 90, 5, 'd-drift')}${puffs(60, 170, 4, 'd-drift')}</g>
      <g class="d-cough">${person(300, 100, '#b45309', arm('M-18 56Q-38 70-12 36'), 1.15)}</g>
      <g fill="#94a3b8">${puffs(332, 134, 5, 'd-breath')}</g>
      <g class="d-pain" stroke="#dc2626" stroke-width="5" stroke-linecap="round"><path d="M268 80l-18-12M300 68v-22M332 80l18-12"/></g>
      ${person(480, 108, '#7c3aed', arm('M-18 56L-34 22L-14 18') + arm('M18 56L34 22L14 18'), 1.05)}`,
    body: (part) => {
      const hot = (name) => (part === name || !part ? 'd-organ d-hot' : 'd-organ');
      return `<rect x="-600" y="-600" width="1840" height="900" fill="#f1f5f9"/><g fill="#64748b" opacity=".45">${puffs(80, 80, 5, 'd-drift')}</g>
      <circle cx="320" cy="62" r="42" fill="#f0c9a4"/><path d="M238 300V158q0-52 82-52t82 52v142z" fill="#f0c9a4"/>
      <path class="${hot('head')}" d="M296 46q0-22 24-22t24 22q10 18-8 22H304q-18-4-8-22z" fill="#c084fc"/>
      <g class="${hot('lungs')}" fill="#fb7185"><path d="M308 132q-36 4-42 62q-2 24 20 18q24-6 24-30z"/><path d="M332 132q36 4 42 62q2 24-20 18q-24-6-24-30z"/></g>
      <path d="M320 104v54l-14 14M320 158l14 14" stroke="#e11d48" stroke-width="6" fill="none"/>
      <path class="${hot('heart')}" d="M322 214q-34-22-22-42q12-16 22 2q12-18 24-2q10 20-24 42z" fill="#dc2626"/>
      <path class="${hot('liver')}" d="M276 232q44-20 86-2q-6 36-40 34q-44-4-46-32z" fill="#9a3412"/>
      <g fill="#475569">${puffs(214, 66, 4, 'd-inhale')}</g>`;
    },
    water: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#e0f2fe"/><rect x="-600" y="262" width="1840" height="600" fill="#d6d3d1"/>
      <path d="M150 62h150q30 0 30 30v26h-32V96q0-6-6-6H150z" fill="#94a3b8"/><rect x="214" y="34" width="14" height="28" fill="#64748b"/><rect x="188" y="26" width="66" height="14" rx="7" fill="#475569"/>
      <g fill="#0ea5e9">${Array.from({ length: 5 }, (_, i) => `<path class="d-drop" style="animation-delay:${i * 0.3}s" d="M314 122q-9 14 0 19t0-19z"/>`).join('')}</g>
      <path d="M268 196h92l-12 66h-68z" fill="#f59e0b"/><path class="d-fill" d="M276 214h76l-8 44h-60z" fill="#38bdf8"/>
      ${person(470, 100, '#15803d', arm('M-18 56L-60 60L-96 22', 'd-turn'), 1.1)}`,
    bag: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#fef9c3"/><rect x="-600" y="262" width="1840" height="600" fill="#d6d3d1"/>
      <g class="d-no"><path d="M110 120h96l12 130H98z" fill="#cbd5e1" opacity=".9"/><path d="M132 124q0-50 26-50t26 50" stroke="#94a3b8" stroke-width="9" fill="none"/><path d="M98 100l128 140M226 100L98 240" stroke="#dc2626" stroke-width="14" stroke-linecap="round"/></g>
      ${person(320, 100, '#be185d', arm('M18 56L52 96L80 100') + arm('M-18 56L-34 96'), 1.1)}
      <g class="d-yes"><path d="M388 202h74l8 62h-90z" fill="#a16207"/><path d="M406 206q0-26 18-26t18 26" stroke="#713f12" stroke-width="7" fill="none"/><circle cx="412" cy="198" r="13" fill="#dc2626"/><circle cx="436" cy="194" r="13" fill="#16a34a"/></g>
      <g class="d-yes"><circle cx="540" cy="130" r="40" fill="#16a34a"/><path d="M520 132l15 16 28-32" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    bins: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#ecfdf5"/><rect x="-600" y="262" width="1840" height="600" fill="#d6d3d1"/>
      ${[['#16a34a', 'WET', 110, '🍌'], ['#2563eb', 'PAPER', 240, '📄'], ['#eab308', 'GLASS', 370, '🍾']].map(([c, label, x, item], i) => `<g><path d="M${x} 168h92l-10 94h-72z" fill="${c}"/><rect x="${x - 6}" y="154" width="104" height="16" rx="6" fill="${c}"/><text x="${x + 46}" y="230" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${label}</text><text class="d-into" style="animation-delay:${i * 0.7}s" x="${x + 46}" y="70" text-anchor="middle" font-size="46">${item}</text></g>`).join('')}
      ${person(512, 100, '#0f766e', arm('M-18 56L-52 40L-70 62', 'd-turn'), 1.05)}`,
    bulb: () => `<rect class="d-room" x="-600" y="-600" width="1840" height="900" fill="#fef3c7"/><rect x="-600" y="262" width="1840" height="600" fill="#a8a29e"/>
      <path d="M250 0v62" stroke="#44403c" stroke-width="5"/><g class="d-bulb"><circle cx="250" cy="104" r="42" fill="#fde047"/><rect x="232" y="62" width="36" height="16" fill="#78716c"/></g>
      <rect x="388" y="130" width="34" height="52" rx="6" fill="#fff" stroke="#57534e" stroke-width="4"/><rect class="d-switch" x="397" y="142" width="16" height="18" rx="3" fill="#16a34a"/>
      ${person(480, 100, '#4338ca', arm('M-18 56L-52 52L-70 56', 'd-turn'), 1.1)}`,
    plate: (part) => {
      const cls = (name) => (part === name ? 'd-seg d-hot' : 'd-seg');
      return `<rect x="-600" y="-600" width="1840" height="900" fill="#fff7ed"/><circle cx="300" cy="150" r="130" fill="#fff" stroke="#d6d3d1" stroke-width="8"/>
      <path class="${cls('greens')}" d="M300 150V34a116 116 0 0 0 0 232z" fill="#65a30d"/><path class="${cls('grain')}" d="M304 148V34a116 116 0 0 1 116 114z" fill="#d97706"/><path class="${cls('protein')}" d="M304 154h116a116 116 0 0 1-116 112z" fill="#b45309"/>
      <text x="236" y="156" text-anchor="middle" font-size="50">🥬</text><text x="352" y="112" text-anchor="middle" font-size="42">🌾</text><text x="352" y="214" text-anchor="middle" font-size="42">🫘</text>
      ${person(500, 100, '#c2410c', arm('M-18 56L-54 74L-80 66', 'd-turn'), 1.05)}`;
    },
    doctor: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#e0f2fe"/><rect x="-600" y="262" width="1840" height="600" fill="#cbd5e1"/>
      ${person(230, 100, '#ffffff', arm('M18 56L58 76L104 72', 'd-turn') + '<path d="M-10 44q10 34 20 0" stroke="#334155" stroke-width="4" fill="none"/>', 1.15)}
      ${person(400, 100, '#db2777', arm('M-18 56L-34 96') + arm('M18 56L34 96'), 1.1)}
      <g class="d-yes"><rect x="500" y="60" width="70" height="70" rx="14" fill="#fff"/><path d="M522 80h26v14h14v26h-14v14h-26v-14h-14V94h14z" transform="translate(0 -12)" fill="#dc2626"/></g>`,
    hospital: (part) => `<rect x="-600" y="-600" width="1840" height="900" fill="#dbeafe"/><rect x="-600" y="262" width="1840" height="600" fill="#a8a29e"/>
      <rect x="60" y="80" width="210" height="182" fill="#fff"/><rect x="60" y="66" width="210" height="18" fill="#94a3b8"/><path d="M152 98h26v22h22v26h-22v22h-26v-22h-22v-26h22z" fill="#dc2626"/>
      <g fill="#93c5fd"><rect x="82" y="186" width="34" height="30"/><rect x="214" y="186" width="34" height="30"/></g><rect x="144" y="206" width="42" height="56" fill="#475569"/>
      <g class="d-walk">${person(380, 104, '#0f766e', '', 1.05)}${person(438, 112, '#be185d', '', 1)}${person(488, 160, '#f59e0b', '', 0.68)}</g>
      ${part === 'card' ? '<g class="d-card"><rect x="330" y="22" width="190" height="66" rx="10" fill="#16a34a"/><rect x="344" y="38" width="34" height="26" rx="5" fill="#fde047"/><text x="390" y="50" font-size="17" font-weight="800" fill="#fff">HEALTH</text><text x="390" y="72" font-size="17" font-weight="800" fill="#fff">COVER</text></g>' : ''}`,
    bank: () => `<rect x="-600" y="-600" width="1840" height="900" fill="#fef9c3"/><rect x="-600" y="262" width="1840" height="600" fill="#a8a29e"/>
      <path d="M60 116l130-62 130 62z" fill="#92400e"/><rect x="70" y="116" width="240" height="146" fill="#fde68a"/>${[92, 142, 192, 242].map((x) => `<rect x="${x}" y="130" width="22" height="122" fill="#fff"/>`).join('')}<text x="190" y="108" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">BANK</text>
      ${person(450, 100, '#be185d', arm('M-18 56L-58 70L-92 66', 'd-turn'), 1.1)}${person(540, 108, '#7c3aed', '', 1.02)}
      <g>${Array.from({ length: 4 }, (_, i) => `<g class="d-coin" style="animation-delay:${i * 0.5}s"><circle cx="340" cy="166" r="15" fill="#facc15" stroke="#a16207" stroke-width="3"/><text x="340" y="173" text-anchor="middle" font-size="18" font-weight="800" fill="#713f12">₹</text></g>`).join('')}</g>`
  };

  /** the drawing for a scene, as SVG text built only from the fixed parts above */
  G.awarenessDrawing = (scene) => (DRAWINGS[scene.draw] ? `<svg viewBox="0 0 640 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${DRAWINGS[scene.draw](scene.part)}</svg>` : '');
})();
