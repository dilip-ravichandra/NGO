/** The donation mascot: a little calf who is happy, waiting or sad. Drawn in SVG; movement is in css/donate.css. */
(function () {
  const G = window.GIGF;

  const FACE = {
    happy: '<path d="M70 92q8-10 16 0M114 92q8-10 16 0" class="m-line"/><path d="M84 134q16 20 32 0z" fill="#7c2d12"/><path d="M91 142q9 8 18 0q-9-5-18 0z" fill="#fb7185"/><circle cx="62" cy="112" r="9" fill="#fda4af" opacity=".75"/><circle cx="138" cy="112" r="9" fill="#fda4af" opacity=".75"/>',
    waiting: '<g class="m-eyes"><circle cx="78" cy="92" r="7" fill="#27272a"/><circle cx="122" cy="92" r="7" fill="#27272a"/><circle cx="81" cy="89" r="2.4" fill="#fff"/><circle cx="125" cy="89" r="2.4" fill="#fff"/></g><path d="M90 140q10 5 20 0" class="m-line"/>',
    sad: '<path d="M66 82l20-8M134 82l-20-8" class="m-line"/><circle cx="78" cy="94" r="6" fill="#27272a"/><circle cx="122" cy="94" r="6" fill="#27272a"/><path d="M86 146q14-12 28 0" class="m-line"/><path class="m-tear" d="M70 104q-7 11 0 15t0-15z" fill="#38bdf8"/>'
  };

  function svg(mood) {
    const ears = mood === 'sad' ? [-38, 38] : mood === 'happy' ? [8, -8] : [-8, 8];
    return `<svg class="mascot mascot-${mood}" viewBox="0 0 200 180" role="img" aria-label="${mood === 'happy' ? 'A happy calf' : mood === 'sad' ? 'A sad calf' : 'A calf waiting'}">
      <g class="m-head">
        <path d="M66 46q-18-8-14-32q8 18 26 22zM134 46q18-8 14-32q-8 18-26 22z" fill="#e7c9a0"/>
        <g transform="rotate(${ears[0]} 52 66)"><ellipse cx="34" cy="68" rx="26" ry="14" fill="#fff" stroke="#d6bd9b" stroke-width="3"/><ellipse cx="34" cy="68" rx="14" ry="7" fill="#fbcfe8"/></g>
        <g transform="rotate(${ears[1]} 148 66)"><ellipse cx="166" cy="68" rx="26" ry="14" fill="#fff" stroke="#d6bd9b" stroke-width="3"/><ellipse cx="166" cy="68" rx="14" ry="7" fill="#fbcfe8"/></g>
        <ellipse cx="100" cy="98" rx="58" ry="62" fill="#fff" stroke="#d6bd9b" stroke-width="3"/>
        <path d="M122 42q30 8 30 40q-18 8-30-8t0-32z" fill="#c08457" opacity=".85"/>
        <ellipse cx="100" cy="134" rx="42" ry="28" fill="#fde2cf"/>
        <ellipse cx="87" cy="124" rx="4" ry="6" fill="#9a6a4f"/><ellipse cx="113" cy="124" rx="4" ry="6" fill="#9a6a4f"/>
        ${FACE[mood]}
      </g>
      ${mood === 'happy' ? '<g class="m-hearts"><path d="M22 36c-8-10 8-18 10-6c2-12 18-4 10 6l-10 11z" fill="#f43f5e"/><path d="M166 30c-6-8 6-14 8-5c2-9 14-3 8 5l-8 8z" fill="#fb923c"/></g>' : ''}
      ${mood === 'waiting' ? '<g class="m-clock" transform="translate(164 140)"><circle r="20" fill="#fef9c3" stroke="#ca8a04" stroke-width="3"/><path class="m-hand" d="M0 0V-12" stroke="#854d0e" stroke-width="3" stroke-linecap="round"/><path d="M0 0h8" stroke="#854d0e" stroke-width="3" stroke-linecap="round"/></g>' : ''}
    </svg>`;
  }

  const calm = () => document.documentElement.classList.contains('no-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** a short, gentle shower of confetti over one element */
  function confetti(box) {
    if (calm()) return;
    const layer = document.createElement('div'); layer.className = 'confetti'; layer.setAttribute('aria-hidden', 'true');
    const colours = ['#16a34a', '#f97316', '#facc15', '#38bdf8', '#f43f5e'];
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i');
      p.style.left = Math.round(Math.random() * 100) + '%';
      p.style.background = colours[i % colours.length];
      p.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      p.style.animationDuration = (2.2 + Math.random() * 1.4).toFixed(2) + 's';
      layer.appendChild(p);
    }
    box.appendChild(layer);
    setTimeout(() => layer.remove(), 4800);
  }

  G.mascot = { svg, confetti };
})();
