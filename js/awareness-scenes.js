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

  const OURS = 'assets/blog/responsibility.jpg', SMOG = 'assets/blog/pollution.jpg', COWS = 'assets/gau_cow_sunrise.jpg', CALF = 'assets/gau_cow_calf.jpg';
  const HABITS = 'assets/prog_habits.jpg', VALUES = 'assets/prog_human_values.jpg';

  G.awarenessScenes = {
    'environment-our-responsibility': [pic(OURS, 50, 45, 1, 1.15), pic(TEAM, 50, 42), pic(MEADOW, 88, 30, 1.4, 1.9), draw('smog'), draw('water'),
      pic(PLANTING, 45, 60), film(FILM1), draw('sapling')],
    'air-pollution-strategies': [pic(SMOG, 50, 50, 1.05, 1.3), draw('smog'), pic(SMOG, 70, 40, 1.4, 1.1), draw('cough'), draw('body', 'lungs'),
      draw('meeting'), draw('cycle'), pic(MEADOW, 60, 50, 1.2, 1)],
    'cow-protection-awareness': [pic(COWS, 50, 50, 1, 1.18), draw('stray'), draw('shelter'), pic(CALF, 50, 50, 1.1, 1.3), draw('bag'),
      draw('vet'), draw('shelter'), pic(COWS, 55, 55, 1.4, 1.05)],
    'community-development-awareness': [pic(TEAM, 50, 42), draw('meeting'), pic(PAIR, 48, 60, 1.05, 1.3), draw('clean'), draw('bins'),
      draw('elder'), draw('meeting'), pic(TEAM, 50, 42, 1.3, 1)],
    'healthy-lifestyle-awareness': [pic(HABITS, 50, 50, 1, 1.12), pic(HABITS, 14, 18, 1.9, 2.2), draw('run'), draw('sleep'), pic(HABITS, 74, 18, 1.8, 2.1),
      pic(HABITS, 66, 86, 2.2, 2.6), draw('talk'), draw('doctor')],
    'human-values-awareness': [pic(VALUES, 66, 45, 1, 1.2), draw('talk'), draw('elder'), draw('scale'), draw('tasks'),
      pic(VALUES, 66, 84, 1.8, 2.2), draw('child'), pic(VALUES, 60, 50, 1.4, 1)],
    'couples-stress-awareness': [draw('together'), draw('phoneoff'), draw('talk'), draw('talk'), draw('chores'),
      draw('together'), draw('meeting'), draw('doctor')],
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

  /* ---------- more drawings ---------- */
  const back = (sky, ground) => `<rect x="-600" y="-600" width="1840" height="900" fill="${sky}"/><rect x="-600" y="262" width="1840" height="600" fill="${ground}"/>`;
  const sun = '<circle cx="560" cy="52" r="30" fill="#fde047"/>';
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-60" width="16" height="60" fill="#7c4a1e"/><circle cy="-86" r="42" fill="#2f8f3a"/><circle cx="-28" cy="-68" r="26" fill="#3aa34a"/><circle cx="28" cy="-68" r="26" fill="#277a31"/></g>`;
  const cow = (x, y, s, graze) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="d-wag" d="M-62-52q-22 20-14 52" stroke="#8a5a34" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-40-8v44M-18-8v44M26-8v44M46-8v44" stroke="#c9a27a" stroke-width="13" stroke-linecap="round"/><ellipse cy="-34" rx="66" ry="36" fill="#e8cfae"/><path d="M-6-68q26-20 38 4z" fill="#d8b690"/>
    <g class="${graze ? 'd-graze' : ''}"><path d="M44-52l34-18 18 36-30 16z" fill="#e8cfae"/><ellipse cx="86" cy="-48" rx="28" ry="23" fill="#e8cfae"/><ellipse cx="102" cy="-38" rx="14" ry="11" fill="#b98f68"/>
    <path d="M72-68q-10-18 4-24M96-68q12-16 0-26" stroke="#6b4a2b" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="84" cy="-54" r="3.4" fill="#1c1917"/></g></g>`;
  const bubble = (x, y, text, cls) => `<g class="${cls || 'd-yes'}"><rect x="${x}" y="${y}" width="84" height="52" rx="18" fill="#fff"/><path d="M${x + 26} ${y + 50}l-6 18 24-18z" fill="#fff"/><text x="${x + 42}" y="${y + 36}" text-anchor="middle" font-size="26">${text}</text></g>`;
  Object.assign(DRAWINGS, {
    sapling: () => `${back('#dbeafe', '#8d6a45')}${sun}<g class="d-grow"><path d="M320 262v-96" stroke="#3f7d2a" stroke-width="9" stroke-linecap="round"/><path d="M320 196q-52-4-58-44q50-6 58 44zM320 180q52-6 58-48q-50-4-58 48zM320 168q-22-34 0-62q22 28 0 62z" fill="#4caf3d"/></g>
      ${person(190, 100, '#0f766e', arm('M18 56L58 90L96 112', 'd-turn'), 1.05)}${person(450, 100, '#be185d', arm('M-18 56L-58 84L-88 110', 'd-turn'), 1.05)}`,
    cycle: () => `${back('#e0f2fe', '#9ca3af')}${sun}<g class="d-scroll">${[80, 240, 400, 560, 720].map((x) => tree(x, 262, 0.9)).join('')}</g>
      <g class="d-run"><g fill="none" stroke="#1f2937" stroke-width="7"><circle cx="262" cy="238" r="30"/><circle cx="378" cy="238" r="30"/></g><path d="M262 238l40-50h52l24 50M302 188l22 50h-62M354 188l-6-18h18" stroke="#dc2626" stroke-width="7" fill="none" stroke-linejoin="round"/>
      <path d="M306 184l8-52 34 22 16 6M308 182l30 24-14 32" stroke="#0369a1" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="318" cy="112" r="19" fill="#d99a6c"/></g>`,
    stray: () => `${back('#e5e7eb', '#78716c')}<g class="d-walk">${cow(360, 226, 1.1)}</g><g fill="#cbd5e1" stroke="#94a3b8" stroke-width="3"><path d="M120 262q-6-34 24-34t24 34z"/><path d="M480 262q-4-26 20-26t20 26z"/></g>`,
    shelter: () => `${back('#fef3c7', '#a3825a')}${sun}<path d="M120 112l200-70 200 70v16H120z" fill="#a0522d"/><path d="M140 128v134M500 128v134M320 128v50" stroke="#7c4a1e" stroke-width="10"/>
      ${cow(250, 226, 0.92, true)}<path d="M360 262q8-52 34-34q10-34 34-6q26-18 30 40z" fill="#d9a521"/><path d="M468 232h68l-8 30h-52z" fill="#475569"/><ellipse cx="502" cy="234" rx="30" ry="6" fill="#38bdf8"/>
      ${person(560, 108, '#15803d', arm('M-18 56L-58 82L-90 96', 'd-turn'), 1)}`,
    vet: () => `${back('#dbeafe', '#a8a29e')}${cow(250, 224, 1.15)}<rect x="204" y="176" width="40" height="14" rx="4" fill="#fff" stroke="#cbd5e1"/>
      ${person(450, 100, '#ffffff', arm('M-18 56L-60 78L-100 76', 'd-turn') + '<path d="M-10 44q10 34 20 0" stroke="#334155" stroke-width="4" fill="none"/>', 1.15)}
      <g class="d-yes"><rect x="508" y="40" width="70" height="70" rx="14" fill="#fff"/><path d="M530 49h26v13h13v26h-13v13h-26V88h-13V62h13z" fill="#dc2626"/></g>`,
    meeting: () => `${back('#ecfdf5', '#c2a878')}${sun}${tree(80, 262, 1.15)}${tree(570, 262, 0.95)}${person(200, 108, '#0369a1', arm('M18 56L50 70L66 40', 'd-turn'), 1)}${person(280, 130, '#be185d', '', 0.92)}${person(370, 130, '#b45309', '', 0.92)}${person(450, 108, '#7c3aed', arm('M-18 56L-50 78L-78 70', 'd-turn'), 1)}
      ${bubble(214, 22, '💡')}${bubble(372, 40, '👍')}`,
    clean: () => `${back('#e0f2fe', '#a3825a')}${sun}<ellipse cx="330" cy="262" rx="190" ry="34" fill="#38bdf8"/><g class="d-drift" fill="#9ca3af"><rect x="250" y="248" width="18" height="12" rx="3"/><circle cx="330" cy="258" r="8"/></g>
      ${person(110, 100, '#15803d', arm('M18 56L60 78L100 100') + '<g class="d-sweep"><path d="M96 96l78 54" stroke="#7c4a1e" stroke-width="7"/><path d="M164 132q38 10 26 40q-30 2-40-20z" fill="none" stroke="#334155" stroke-width="4"/></g>', 1.05)}
      ${person(530, 100, '#b45309', arm('M-18 56L-52 90L-62 124', 'd-turn'), 1.05)}<path d="M446 232h40l-6 34h-28z" fill="#16a34a"/>`,
    elder: () => `${back('#fff1f2', '#cbb59a')}${sun}${person(250, 112, '#64748b', arm('M18 56L40 90L44 128') + '<path d="M44 128v30" stroke="#7c4a1e" stroke-width="7" stroke-linecap="round"/><path d="M-22 6q22-22 44 0q-22-10-44 0z" fill="#e5e7eb"/>', 1.02)}
      <g class="d-walk">${person(420, 100, '#0f766e', arm('M-18 56L-56 76L-92 84', 'd-turn') + arm('M18 56L34 100'), 1.08)}<path d="M444 208h40l6 46h-52z" fill="#f59e0b"/></g>${bubble(140, 36, '😊')}`,
    run: () => `${back('#dbeafe', '#86b36a')}${sun}<g class="d-scroll">${[60, 220, 380, 540, 700].map((x) => tree(x, 262, 0.8)).join('')}</g>
      <g class="d-run"><path d="M320 150l-10 50M310 200l-40 22-26 36M310 200l44 18 6 44" stroke="#1e3a5f" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M322 150l-12 48" stroke="#2563eb" stroke-width="34" stroke-linecap="round"/>
      ${arm('M322 158L286 176L270 150')}${arm('M322 158L356 180L384 160')}<circle cx="334" cy="122" r="22" fill="#d99a6c"/><path d="M312 118q4-26 26-24t20 22q-14-12-46 2z" fill="#26150d"/></g>`,
    sleep: () => `${back('#312e81', '#4c3b6e')}<circle cx="540" cy="60" r="30" fill="#fef9c3"/><circle cx="554" cy="52" r="26" fill="#312e81"/><rect x="150" y="206" width="340" height="46" rx="12" fill="#7c4a1e"/><rect x="160" y="190" width="322" height="30" rx="14" fill="#e5e7eb"/>
      <rect x="172" y="174" width="70" height="26" rx="13" fill="#fff"/><circle cx="222" cy="170" r="22" fill="#d99a6c"/><path d="M202 164q6-24 30-18t12 18q-18-12-42 0z" fill="#26150d"/><path d="M214 172q5 4 10 0M232 172q4 3 8 0" stroke="#1c1917" stroke-width="2.4" fill="none"/><path d="M244 168q90-34 232 10v26H244z" fill="#6366f1"/>
      ${[0, 1, 2].map((i) => `<text class="d-zzz" style="animation-delay:${i * 0.8}s" x="${250 + i * 8}" y="140" font-size="${24 + i * 8}" font-weight="800" fill="#e0e7ff">z</text>`).join('')}`,
    talk: () => `${back('#fef9c3', '#d6bf94')}<rect x="190" y="212" width="260" height="14" rx="6" fill="#92400e"/><path d="M214 226v36M426 226v36" stroke="#92400e" stroke-width="10"/>
      ${person(180, 100, '#0369a1', arm('M18 56L52 92L84 100', 'd-turn'), 1.05)}${person(460, 100, '#be185d', arm('M-18 56L-52 92L-84 100'), 1.05)}${bubble(206, 34, '💬')}${bubble(350, 52, '👂')}<path d="M300 190h40v22h-40z" fill="#fff"/>`,
    together: () => `${back('#ffe4e6', '#a7c58f')}${sun}${tree(90, 262, 1.1)}${tree(560, 262, 1)}<g class="d-walk">${person(300, 102, '#be185d', arm('M18 56L38 94L52 108'), 1.05)}${person(402, 100, '#0369a1', arm('M-18 56L-38 94L-50 108'), 1.08)}</g>
      <g class="d-yes"><path d="M328 76q-34-22-22-42q12-16 22 2q12-18 24-2q10 20-24 42z" fill="#e11d48"/></g>`,
    phoneoff: () => `${back('#f1f5f9', '#cbd5e1')}${person(150, 100, '#0369a1', arm('M18 56L56 84L96 90', 'd-turn'), 1.05)}${person(490, 100, '#be185d', arm('M-18 56L-56 84L-96 90', 'd-turn'), 1.05)}
      <g class="d-no"><rect x="284" y="104" width="72" height="130" rx="14" fill="#334155"/><rect x="292" y="118" width="56" height="96" rx="4" fill="#94a3b8"/></g><g class="d-yes"><circle cx="320" cy="168" r="62" fill="none" stroke="#dc2626" stroke-width="13"/><path d="M277 125l86 86" stroke="#dc2626" stroke-width="13"/></g>`,
    chores: () => `${back('#ecfeff', '#d6bf94')}${person(190, 100, '#0369a1', arm('M18 56L46 84L66 100') + '<g class="d-sweep"><path d="M62 92l24 66" stroke="#7c4a1e" stroke-width="7"/><path d="M72 152h34l8 18H66z" fill="#d9a521"/></g>', 1.08)}
      <rect x="380" y="196" width="150" height="66" fill="#94a3b8"/><rect x="396" y="186" width="118" height="14" rx="5" fill="#e2e8f0"/>${person(560, 100, '#be185d', arm('M-18 56L-56 76L-86 74', 'd-turn'), 1.05)}<circle class="d-yes" cx="452" cy="176" r="20" fill="#fff" stroke="#64748b" stroke-width="4"/>
      ${[0, 1, 2].map((i) => `<circle class="d-breath" style="animation-delay:${i * 0.4}s" cx="${430 + i * 14}" cy="${150 - i * 10}" r="${5 + i}" fill="#bae6fd"/>`).join('')}`,
    scale: () => `${back('#fefce8', '#d6bf94')}<path d="M320 90v168M270 262h100" stroke="#92400e" stroke-width="10" stroke-linecap="round"/><g class="d-tip"><path d="M200 90h240" stroke="#92400e" stroke-width="9" stroke-linecap="round"/>
      <path d="M200 90l-34 62M200 90l34 62M440 90l-34 62M440 90l34 62" stroke="#78716c" stroke-width="3"/><path d="M156 150q44 34 88 0zM396 150q44 34 88 0z" fill="#b45309"/><text x="200" y="146" text-anchor="middle" font-size="30">🗣️</text><text x="440" y="146" text-anchor="middle" font-size="30">✔️</text></g>
      ${person(96, 100, '#15803d', arm('M18 56L52 76L78 62', 'd-turn'), 1.05)}`,
    tasks: () => `${back('#ecfdf5', '#cbd5e1')}<rect x="236" y="34" width="190" height="220" rx="14" fill="#fff" stroke="#94a3b8" stroke-width="5"/><rect x="298" y="22" width="66" height="26" rx="8" fill="#64748b"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="256" y="${76 + i * 42}" width="26" height="26" rx="6" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/><path class="d-tick" style="animation-delay:${0.4 + i * 0.7}s" d="M261 ${89 + i * 42}l7 8 13-16" stroke="#15803d" stroke-width="5" fill="none"/><path d="M296 ${89 + i * 42}h106" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round"/>`).join('')}
      ${person(140, 100, '#0369a1', arm('M18 56L58 70L100 64', 'd-turn'), 1.1)}${person(520, 100, '#be185d', arm('M18 56L34 96') + arm('M-18 56L-46 40L-40 10', 'd-turn'), 1.05)}`,
    child: () => `${back('#fef3c7', '#b7c98f')}${sun}${tree(90, 262, 1.1)}${person(270, 90, '#15803d', arm('M18 56L56 80L92 92', 'd-turn'), 1.2)}${person(406, 158, '#f59e0b', arm('M-18 56L-46 40', 'd-turn'), 0.66)}<g class="d-yes"><rect x="352" y="150" width="30" height="22" rx="4" fill="#60a5fa"/></g>${bubble(430, 70, '👀')}`
  });

  /** the drawing for a scene, as SVG text built only from the fixed parts above */
  G.awarenessDrawing = (scene) => (DRAWINGS[scene.draw] ? `<svg viewBox="0 0 640 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${DRAWINGS[scene.draw](scene.part)}</svg>` : '');
})();
