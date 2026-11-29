// Makes the pictures the site generates for itself. Needs Google Chrome and the local server (node dev-server.js).
//   assets/balanced_plate.jpg          drawn illustration: half vegetables, a quarter grains, a quarter pulses
//   assets/gallery/gallery_videoN.jpg  a still from each gallery video, shown before the video has loaded
// Run from the repository root:  node tools/make-pictures.mjs
import fs from 'node:fs';
import { launch } from '../web/tests/browser.mjs';

let seed = 11;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const f = (n) => n.toFixed(1);
/** a random point inside a slice of a circle (angles in degrees, 0 = right, clockwise) */
const inSlice = (cx, cy, r1, r2, a1, a2) => { const a = (rnd(a1, a2) * Math.PI) / 180, r = Math.sqrt(rnd(r1 * r1, r2 * r2)); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };

function plateSvg() {
  const W = 1600, H = 640, cx = 800, cy = 320, R = 298;
  const shadow = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#3b1d0a" opacity=".28" filter="url(#blur)"/>`;
  const leaf = (x, y, s, rot) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})"><path d="M-40 0C-26-28 14-30 40 0C14 30-26 28-40 0Z" fill="url(#leaf${Math.floor(rnd(0, 3))})"/><path d="M-36 0Q0 -4 34 0M-14-1L2-15M-14-1L2 14M8-2L22-11M8-2L22 10" stroke="#c7e59a" stroke-width="1.6" fill="none" opacity=".75"/></g>`;
  const carrot = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd(0, 360))})">${shadow(3, 5, r, r * 0.85)}<ellipse rx="${r}" ry="${r * 0.88}" fill="#e8650f"/><ellipse rx="${r * 0.84}" ry="${r * 0.73}" fill="#fb8a1e"/><ellipse rx="${r * 0.36}" ry="${r * 0.32}" fill="#fdba4d"/>${many(8, (i) => `<path d="M0 0L${f(Math.cos(i * 0.785) * r * 0.7)} ${f(Math.sin(i * 0.785) * r * 0.6)}" stroke="#fdc46a" stroke-width="1.5" opacity=".7"/>`)}</g>`;
  const cucumber = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)})">${shadow(3, 6, r, r * 0.9)}<circle r="${r}" fill="#2f7d32"/><circle r="${r * 0.86}" fill="#d9f2b4"/><circle r="${r * 0.55}" fill="#c3e693"/>${many(9, (i) => `<ellipse cx="${f(Math.cos(i * 0.698) * r * 0.34)}" cy="${f(Math.sin(i * 0.698) * r * 0.34)}" rx="2.6" ry="5" transform="rotate(${f(i * 40 + 90)} ${f(Math.cos(i * 0.698) * r * 0.34)} ${f(Math.sin(i * 0.698) * r * 0.34)})" fill="#f7fbe4"/>`)}</g>`;
  const tomato = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd(0, 360))})">${shadow(3, 6, r, r * 0.9)}<circle r="${r}" fill="#c8161d"/><circle r="${r * 0.86}" fill="#ee4137"/>${many(5, (i) => `<g transform="rotate(${i * 72})"><path d="M${r * 0.2}-${r * 0.2}Q${r * 0.8}-${r * 0.35} ${r * 0.72} ${r * 0.18}Q${r * 0.45} ${r * 0.32} ${r * 0.2}-${r * 0.2}Z" fill="#ff7a66"/><ellipse cx="${r * 0.52}" cy="-${r * 0.08}" rx="3" ry="2" fill="#ffe3a3"/><ellipse cx="${r * 0.57}" cy="${r * 0.08}" rx="3" ry="2" fill="#ffe3a3"/></g>`)}<circle r="${r * 0.14}" fill="#ff9c84"/></g>`;
  const beet = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)})">${shadow(3, 5, r, r * 0.9)}<circle r="${r}" fill="#7a1048"/><circle r="${r * 0.7}" fill="none" stroke="#b0286e" stroke-width="3"/><circle r="${r * 0.42}" fill="none" stroke="#b0286e" stroke-width="3"/></g>`;
  const bean = (x, y, rot) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M-48 4Q0-14 48 2" stroke="#2c6e1f" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M-44 1Q0-15 42-1" stroke="#7cb342" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/></g>`;

  // half the plate (left): vegetables and greens
  const greens = many(120, () => { const [x, y] = inSlice(cx, cy, 30, R - 70, 100, 260); return leaf(x, y, rnd(0.65, 1.05), rnd(0, 360)); });
  const veg = [[640, 150, 'c'], [690, 128, 'c'], [662, 195, 'c'], [716, 175, 'c'], [600, 196, 'c']].map(([x, y]) => carrot(x, y, 30)).join('')
    + [[570, 285], [610, 335], [565, 380]].map(([x, y]) => cucumber(x, y, 40)).join('')
    + [[700, 285], [715, 365], [662, 322]].map(([x, y]) => tomato(x, y, 37)).join('')
    + many(7, () => bean(rnd(640, 735), rnd(425, 505), rnd(-35, 35)))
    + [[610, 450], [640, 482], [590, 428]].map(([x, y]) => beet(x, y, 27)).join('');

  // top right quarter: grains (rice, ragi balls, a roti)
  const roti = `<g transform="translate(962 194)">${shadow(5, 9, 90, 84)}<circle r="88" fill="url(#roti)"/>${many(34, () => { const [x, y] = inSlice(0, 0, 0, 76, 0, 360); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rnd(3, 10))}" ry="${f(rnd(2, 7))}" fill="#9a5b1f" opacity="${f(rnd(0.3, 0.65))}" transform="rotate(${f(rnd(0, 180))} ${f(x)} ${f(y)})"/>`; })}</g>`;
  const rice = `${shadow(878, 140, 72, 48)}<ellipse cx="872" cy="130" rx="70" ry="50" fill="#efe9da"/>${many(420, () => { const [dx, dy] = inSlice(0, 0, 0, 1, 0, 360); const x = 872 + dx * 68, y = 128 + dy * 47; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="7" ry="2.7" fill="${['#ffffff', '#fbf7ec', '#f4eedd'][Math.floor(rnd(0, 3))]}" stroke="#d8d0bb" stroke-width=".5" transform="rotate(${f(rnd(0, 180))} ${f(x)} ${f(y)})"/>`; })}`;
  const ragi = [[868, 254, 40], [940, 276, 34]].map(([x, y, r]) => `${shadow(x + 5, y + r * 0.6, r, r * 0.6)}<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ragi)"/>${many(40, () => { const [px, py] = inSlice(x, y, 0, r - 4, 0, 360); return `<circle cx="${f(px)}" cy="${f(py)}" r="1.4" fill="#c99a7c" opacity=".55"/>`; })}`).join('');

  // bottom right quarter: pulses (dal in a bowl, chickpeas, sprouts)
  const dal = `<g transform="translate(900 430)">${shadow(6, 14, 86, 80)}<circle r="84" fill="url(#steel)"/><circle r="72" fill="#8f9499"/><circle r="68" fill="url(#dal)"/>${many(26, () => { const [x, y] = inSlice(0, 0, 0, 56, 0, 360); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(1.6, 3))}" fill="#4a2c0a"/>`; })}${leaf(-14, -10, 0.55, 30)}${leaf(18, 16, 0.5, -40)}<path d="M20-28q14-6 22 8" stroke="#c2260f" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;
  const chana = many(46, () => { const [x, y] = inSlice(cx, cy, 120, R - 66, 4, 44); return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd(0, 360))})">${shadow(2, 4, 14, 11)}<circle r="14" fill="url(#chana)"/><path d="M8-9q9 2 6 11" stroke="#a8702a" stroke-width="2" fill="none"/></g>`; });
  const sprouts = many(52, () => { const [x, y] = inSlice(cx, cy, 70, R - 62, 62, 88); return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd(0, 360))})"><path d="M7 0q12 2 16 12" stroke="#fbf8e8" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse rx="9" ry="6" fill="${rnd() > 0.5 ? '#7d9c2c' : '#93ad3c'}"/></g>`; });

  const glass = `<g transform="translate(318 330)">${shadow(14, 20, 108, 104)}<circle r="102" fill="url(#steel)"/><circle r="88" fill="#b9c2c9"/><circle r="82" fill="url(#water)"/><path d="M-52-34Q-20-70 30-60" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
  const curd = `<g transform="translate(1292 246)">${shadow(10, 18, 108, 100)}<circle r="104" fill="url(#steel)"/><circle r="90" fill="#9aa1a7"/><circle r="85" fill="url(#curd)"/><path d="M-40 10q20-30 46-6t-6 30" stroke="#e8e0ca" stroke-width="6" fill="none" stroke-linecap="round"/>${leaf(20, -26, 0.6, -20)}</g>`;
  const banana = `<g transform="translate(1262 480) rotate(-14)">${shadow(8, 30, 130, 34)}<path d="M-128-14Q-20 62 128-30Q136-24 130-14Q20 112-132 6Z" fill="url(#banana)"/><path d="M-122-4Q-14 66 122-18" stroke="#c99a12" stroke-width="3" fill="none"/><path d="M126-30l16-12" stroke="#5b3a10" stroke-width="10" stroke-linecap="round"/></g>`;
  const chilli = `<g transform="translate(362 508) rotate(18)"><path d="M-62 0Q0-26 66 10Q8 16-62 0Z" fill="#2f8f2f"/><path d="M-62 0l-20-8" stroke="#245c1c" stroke-width="7" stroke-linecap="round"/></g>`;
  const lemon = `<g transform="translate(220 505)">${shadow(6, 10, 46, 42)}<circle r="44" fill="#f2c511"/><circle r="38" fill="#fdf1a8"/>${many(8, (i) => `<path d="M0 0L${f(Math.cos(i * 0.785 - 0.28) * 32)} ${f(Math.sin(i * 0.785 - 0.28) * 32)}A32 32 0 0 1 ${f(Math.cos(i * 0.785 + 0.28) * 32)} ${f(Math.sin(i * 0.785 + 0.28) * 32)}Z" fill="#f9dc4a"/>`)}</g>`;

  const grad = (id, stops, type = 'radialGradient', attrs = 'cx=".38" cy=".34" r=".75"') => `<${type} id="${id}" ${attrs}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</${type}>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
  ${grad('wood', [[0, '#c98d52'], [0.5, '#b87a41'], [1, '#9c6232']], 'linearGradient', 'x1="0" y1="0" x2="1" y2="1"')}
  ${grad('steel', [[0, '#ffffff'], [0.45, '#dfe4e8'], [0.75, '#b3bbc2'], [1, '#8a939b']], 'linearGradient', 'x1="0" y1="0" x2="1" y2="1"')}
  ${grad('plate', [[0, '#fbfcfd'], [0.7, '#dde2e6'], [1, '#c3cad0']])}
  ${grad('leaf0', [[0, '#8bc34a'], [1, '#33691e']])}${grad('leaf1', [[0, '#7cb342'], [1, '#1b5e20']])}${grad('leaf2', [[0, '#aed581'], [1, '#558b2f']])}
  ${grad('roti', [[0, '#f6dcae'], [0.8, '#e5b878'], [1, '#c8924f']])}${grad('ragi', [[0, '#9a5f45'], [1, '#4e2418']])}
  ${grad('dal', [[0, '#ffd54a'], [1, '#e09a0b']])}${grad('chana', [[0, '#f3d08c'], [1, '#b9802f']])}
  ${grad('water', [[0, '#f2fbff'], [0.6, '#c4e7f5'], [1, '#8cc5de']])}${grad('curd', [[0, '#ffffff'], [1, '#eee6d2']])}
  ${grad('banana', [[0, '#ffe45c'], [1, '#eab308']])}
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wood)"/>
  ${many(6, (i) => `<rect y="${i * 108}" width="${W}" height="3" fill="#6e4220" opacity=".45"/>`)}
  ${many(150, () => { const x = rnd(-100, W), y = rnd(0, H); return `<path d="M${f(x)} ${f(y)}q${f(rnd(40, 110))} ${f(rnd(-5, 5))} ${f(rnd(150, 300))} 0" stroke="#7a4a24" stroke-width="${f(rnd(0.8, 2.2))}" fill="none" opacity="${f(rnd(0.12, 0.35))}"/>`; })}
  ${shadow(cx + 18, cy + 28, R + 8, R)}
  <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#steel)"/><circle cx="${cx}" cy="${cy}" r="${R - 18}" fill="#aab2b9"/><circle cx="${cx}" cy="${cy}" r="${R - 24}" fill="url(#plate)"/>
  <path d="M${cx} ${cy - R + 30}V${cy + R - 30}M${cx} ${cy + 24}H${cx + R - 30}" stroke="#b4bcc3" stroke-width="7" stroke-linecap="round"/>
  ${greens}${veg}${rice}${roti}${ragi}${chana}${sprouts}${dal}${glass}${curd}${banana}${chilli}${lemon}
  ${many(9, () => leaf(rnd(1420, 1560), rnd(420, 600), rnd(0.8, 1.3), rnd(0, 360)))}${many(7, () => leaf(rnd(40, 200), rnd(30, 180), rnd(0.8, 1.3), rnd(0, 360)))}
  </svg>`;
}

const t = await launch({ base: 'http://localhost:8081' });
const save = (file, dataUrl) => { fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64')); console.log(file, Math.round(fs.statSync(file).size / 1024) + ' KB'); };
try {
  await t.load('#home', 500);
  save('assets/balanced_plate.jpg', await t.run(async (svg) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.86);
  }, plateSvg()));
  for (const n of [1, 2]) {
    save(`assets/gallery/gallery_video${n}.jpg`, await t.run(async (src) => {
      const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = src;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video did not load')); });
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = 0.6; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
      return c.toDataURL('image/jpeg', 0.8);
    }, `/assets/gallery/gallery_video${n}.mp4`));
  }
} finally { await t.close(); }
