/**
 * Animated awareness videos: two characters speak an article's script in English or Kannada (shared by both sites).
 * Voice, best first: 1) recorded files listed in js/awareness-audio.js (made by tools/make-voices.mjs);
 * 2) a voice installed on the visitor's device; 3) no voice for that language: the words are shown at reading pace.
 */
(function () {
  const G = window.GIGF;
  const NAMES = { g: { en: 'Gowri', kn: 'ಗೌರಿ' }, a: { en: 'Arjun', kn: 'ಅರ್ಜುನ್' } };
  const LABEL = {
    en: { watch: 'Watch the video', play: '▶ Play', pause: '⏸ Pause', again: '↺ Start again', device: 'Voices from your device.', files: 'Computer-generated voices.', silent: 'Your device has no English voice, so the words are shown on screen.' },
    kn: { watch: 'ವೀಡಿಯೊ ನೋಡಿ', play: '▶ ಪ್ಲೇ', pause: '⏸ ನಿಲ್ಲಿಸಿ', again: '↺ ಮತ್ತೆ ಆರಂಭಿಸಿ', device: 'ನಿಮ್ಮ ಸಾಧನದ ಧ್ವನಿ.', files: 'ಕಂಪ್ಯೂಟರ್ ರಚಿತ ಧ್ವನಿ.', silent: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ; ಮಾತುಗಳನ್ನು ಪರದೆಯಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ.' }
  };

  /* ---------- the two characters ---------- */
  // shoulder -> elbow -> hand, for the arm away from the middle ('out') and the arm towards it ('in'); drawn for the left-hand character
  const POSES = {
    rest: [[38, 166, 42, 198], [122, 166, 118, 198]],
    wave: [[38, 166, 42, 198], [142, 124, 142, 82]],
    namaste: [[44, 172, 75, 150], [116, 172, 85, 150]],
    point: [[38, 166, 42, 198], [136, 140, 164, 116]],
    think: [[66, 178, 104, 172], [120, 166, 96, 108]],
    cheer: [[20, 114, 14, 72], [140, 114, 146, 72]],
    open: [[34, 168, 12, 150], [126, 168, 150, 148]]
  };
  const limb = (side, [ex, ey, hx, hy], sleeve) => {
    const sx = side === 'out' ? 52 : 108;
    return `<path d="M${sx} 132L${ex} ${ey}" stroke="${sleeve}" stroke-width="19" stroke-linecap="round" fill="none"/><g class="av-fore av-fore-${side}" style="transform-origin:${ex}px ${ey}px"><path d="M${ex} ${ey}L${hx} ${hy}" stroke="#d89b6c" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="${hx}" cy="${hy}" r="8.5" fill="#e0a878"/></g>`;
  };
  const arms = (woman) => `<g ${woman ? '' : 'transform="translate(160 0) scale(-1 1)"'}>${Object.entries(POSES).map(([name, [o, i]]) => `<g class="av-pose av-pose-${name}">${limb('out', o, woman ? '#166534' : '#c2410c')}${limb('in', i, woman ? '#166534' : '#c2410c')}</g>`).join('')}</g>`;

  /** what each character does while a line is said: [speaker, listener] */
  function gestures(lines, n) {
    const [, icon, text] = lines[n], last = n === lines.length - 1;
    const starts = (list) => list.some((e) => icon.startsWith(e));
    if (n === 0 && /Namaste|ನಮಸ್ಕಾರ/.test(text)) return ['namaste', 'namaste'];
    if (n === 0 && starts(['👋'])) return ['wave', 'wave'];
    if (/[?？]\s*$/.test(text)) return ['think', 'rest'];
    if (last) return ['cheer', 'cheer'];
    if (starts(['🤝', '🌟', '🎉', '✅', '🙋', '🕊'])) return ['cheer', 'rest'];
    if (starts(['🌍', '🌳', '🌱', '💧', '🏭', '🏦', '🌾', '🛖', '🏘', '♻', '🥗', '🛍', '🔬', '🏙'])) return ['point', 'rest'];
    return [n % 2 ? 'open' : 'point', n % 3 ? 'rest' : 'think'];
  }

  /* ---------- moving effects laid over the scene ---------- */
  const FX = [['leaves', ['🌳', '🌱', '🌿']], ['haze', ['😷', '🏭', '🚗', '🔬', '🏙', '🚭', '🍟']], ['rain', ['💧', '🚿', '🌊']], ['coins', ['💰', '🏦', '📒']],
    ['hearts', ['❤', '🤗', '🤲', '💞', '🤝', '👂', '👵', '🧒']], ['sparkles', ['🌟', '✅', '🎉', '🙋', '⚖']], ['birds', ['🌍', '🐄', '🌾', '🛖', '🏘', '👋']], ['night', ['😴', '🌙']]];
  const COUNT = { leaves: 16, haze: 9, rain: 46, coins: 12, hearts: 11, sparkles: 22, birds: 5, night: 26, motes: 22 };
  const effectFor = (icon) => (FX.find(([, list]) => list.some((e) => icon.startsWith(e))) || ['motes'])[0];
  function effects(box, name) {
    if (box.dataset.fx === name) return;
    box.dataset.fx = name;
    box.className = 'av-fx fx-' + name;
    // spread by simple arithmetic, so every visit looks the same
    box.innerHTML = '<b class="fx-light"></b>' + Array.from({ length: COUNT[name] }, (_, i) => `<i style="--x:${(i * 61 + 7) % 100}%;--y:${(i * 37 + 11) % 100}%;--d:${-((i * 0.73) % 9).toFixed(2)}s;--t:${(5 + ((i * 7) % 50) / 10).toFixed(1)}s;--s:${(0.6 + ((i * 13) % 10) / 12).toFixed(2)}"></i>`).join('');
  }

  const person = (who) => {
    const woman = who === 'g';
    return `<svg class="av-person av-${who}" viewBox="0 0 160 220" aria-hidden="true">
      <g class="av-body">
        <path d="${woman ? 'M80 108C42 108 26 150 20 220h120c-6-70-22-112-60-112z' : 'M80 112c-34 0-50 30-52 108h104c-2-78-18-108-52-108z'}" fill="${woman ? '#15803d' : '#ea580c'}"/>
        ${woman ? '<path d="M52 122q40 34 62 98h-22q-12-56-52-84z" fill="#facc15"/>' : '<path d="M80 114v66" stroke="#fff" stroke-width="4" opacity=".7"/>'}
        <rect x="70" y="92" width="20" height="24" rx="8" fill="#d89b6c"/>
        <g class="av-head">
          ${woman ? '<circle cx="114" cy="62" r="20" fill="#26150d"/><circle cx="122" cy="50" r="7" fill="#f43f5e"/>' : ''}
          <ellipse cx="80" cy="62" rx="38" ry="42" fill="#e0a878"/>
          <path d="${woman ? 'M41 62c0-32 16-46 39-46s39 14 39 46c-8-18-20-28-39-30-19 2-31 12-39 30z' : 'M42 54c0-30 18-40 40-40 24 0 38 14 36 40-10-14-18-18-24-26-10 14-30 20-52 26z'}" fill="#26150d"/>
          ${woman ? '<circle cx="80" cy="42" r="3.4" fill="#b91c1c"/><circle cx="43" cy="76" r="3.4" fill="#fbbf24"/><circle cx="117" cy="76" r="3.4" fill="#fbbf24"/>' : ''}
          <g class="av-eyes"><ellipse cx="65" cy="63" rx="4.5" ry="5.5" fill="#1c1917"/><ellipse cx="95" cy="63" rx="4.5" ry="5.5" fill="#1c1917"/></g>
          <path d="M57 52q8-5 16 0M87 52q8-5 16 0" stroke="#3b2416" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path class="av-smile" d="M68 82q12 10 24 0" stroke="#7c2d12" stroke-width="3.4" fill="none" stroke-linecap="round"/>
          <ellipse class="av-mouth" cx="80" cy="85" rx="10" ry="7" fill="#7c2d12"/>
        </g>
        ${arms(woman)}
      </g></svg>`;
  };

  const files = (id, lang) => ((G.awarenessAudio || {})[id] || {})[lang] || null;
  const voiceList = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []);
  /** a device voice for the language: the Indian one first, and by preference a natural-sounding one */
  function voiceFor(lang, who) {
    const wanted = lang === 'kn' ? /^kn/i : /^en/i;
    // Edge writes the Kannada voices' names in Kannada: ಸಪ್ನಾ (Sapna), ಗಗನ್ (Gagan)
    const female = /female|neerja|heera|sapna|ಸಪ್ನಾ|zira|samantha|veena|aditi|swara/i, male = /\bmale|prabhat|gagan|ಗಗನ್|ravi|david|mark|rishi|daniel|hemant/i;
    const score = (v) => (/[-_]IN/i.test(v.lang) ? 8 : 0) + (/natural|neural|online|premium|enhanced|google/i.test(v.name) ? 4 : 0) + ((who === 'g' ? female : male).test(v.name) ? 2 : 0);
    return voiceList().filter((v) => wanted.test(v.lang)).sort((a, b) => score(b) - score(a))[0] || null;
  }
  const readingTime = (text) => Math.min(14000, 1600 + Array.from(text).length * 75);

  let stopOthers = null;   // only one video speaks at a time

  /** draws the player for one article into `box`; returns a function that stops it */
  function mount(box, id) {
    const script = (G.awarenessScripts || {})[id];
    if (!box || !script) return () => { };
    let lang = G.lang() === 'kn' ? 'kn' : 'en', at = 0, playing = false, timer = 0, audio = null, run = 0;
    let voice = null;   // one sound element for every line: a phone that allowed it on the tap keeps allowing it
    box.innerHTML = `<section class="av" data-notr aria-label="Awareness video">
      <div class="av-top"><b class="av-title"></b><span class="av-langs"><button type="button" data-lang="en">English</button><button type="button" data-lang="kn">ಕನ್ನಡ</button></span></div>
      <div class="av-stage" role="img" aria-label="Two characters talking about this topic">
        <div class="av-sun" aria-hidden="true"></div><div class="av-hill" aria-hidden="true"></div>
        <div class="av-scene" aria-hidden="true"></div>
        <div class="av-fx" aria-hidden="true"></div>
        <div class="av-icon" aria-hidden="true"></div>
        <div class="av-side">${person('g')}<span class="av-name"></span></div>
        <div class="av-side">${person('a')}<span class="av-name"></span></div>
        <button type="button" class="av-big" aria-label="Play">▶</button>
      </div>
      <p class="av-caption" aria-live="polite"></p>
      <div class="av-bar"><i></i></div>
      <div class="av-controls"><button type="button" class="btn btn-primary btn-sm" data-do="play"></button><button type="button" class="btn btn-ghost btn-sm" data-do="again"></button><span class="av-count"></span></div>
      <p class="av-note"></p></section>`;
    const $ = (s) => box.querySelector(s), all = (s) => Array.from(box.querySelectorAll(s)), root = $('.av');
    const lines = () => script[lang];
    const mode = () => (files(id, lang) ? 'files' : window.speechSynthesis && voiceFor(lang, 'g') ? 'device' : 'silent');

    /* ---- the picture, film or drawing behind the speakers: it changes with the line ---- */
    const scenes = (G.awarenessScenes || {})[id] || [];
    let shownAt = -1;
    function layerFor(scene, text) {
      const layer = document.createElement('div');
      layer.className = 'av-layer';
      layer.style.setProperty('--time', (readingTime(text) / 1000 + 1.5).toFixed(1) + 's');
      if (scene.draw) {
        layer.classList.add('drawn');
        layer.innerHTML = G.awarenessDrawing(scene);   // fixed drawings from js/awareness-scenes.js; nothing typed by anyone
        return layer;
      }
      const tall = scene.film || scene.src.includes('gallery/');   // upright phone pictures are shown whole
      const media = document.createElement(scene.film ? 'video' : 'img');
      if (scene.film) { media.muted = true; media.loop = true; media.playsInline = true; media.preload = 'auto'; media.src = scene.src + '#t=0.6'; }
      else { media.alt = ''; media.src = scene.src; }
      media.style.objectPosition = media.style.transformOrigin = scene.x + '% ' + scene.y + '%';
      media.style.setProperty('--from', scene.from);
      media.style.setProperty('--to', tall ? Math.min(scene.to, 1.18) : scene.to);
      media.className = 'av-media';
      media.style.setProperty('--dx', (at % 2 ? -1.4 : 1.4) + '%');   // the camera drifts as well as zooms
      media.style.setProperty('--dy', (at % 3 ? -0.8 : 0.8) + '%');
      if (tall) {
        layer.classList.add('tall');
        const back = document.createElement('img'); back.className = 'av-back'; back.alt = ''; back.src = scene.film ? 'assets/gallery/gallery3.jpg' : scene.src; layer.appendChild(back);   // a soft picture fills the sides
      }
      layer.appendChild(media);
      return layer;
    }
    function showScene() {
      const stage = $('.av-scene'), scene = scenes[at];
      root.classList.toggle('has-scene', !!scene);
      if (shownAt !== at) {
        shownAt = at;
        const old = Array.from(stage.children);
        if (scene) stage.appendChild(layerFor(scene, lines()[at][2]));
        setTimeout(() => old.forEach((el) => el.remove()), 650);   // after the cross-fade
      }
      const film = stage.lastElementChild && stage.lastElementChild.querySelector('video');
      if (film) { if (playing) film.play().catch(() => { }); else film.pause(); }
    }

    function paint() {
      const words = LABEL[lang], line = lines()[at] || lines()[0], who = line[0];
      showScene();
      $('.av-title').textContent = '🎬 ' + words.watch;
      all('.av-langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
      all('.av-name').forEach((n, i) => { n.textContent = NAMES[i ? 'a' : 'g'][lang]; });
      const [doing, other] = gestures(lines(), at);
      all('.av-side').forEach((s, i) => {
        const mine = who === (i ? 'a' : 'g');
        s.classList.toggle('talking', playing && mine);
        s.classList.toggle('listening', playing && !mine);
        s.classList.toggle('av-left', !i); s.classList.toggle('av-right', !!i);
        s.dataset.act = mine ? doing : other;
      });
      effects($('.av-fx'), effectFor(line[1]));
      $('.av-icon').textContent = line[1];
      $('.av-caption').textContent = NAMES[who][lang] + ': ' + line[2];
      $('.av-caption').lang = lang;
      $('.av-bar i').style.width = Math.round(((at + (playing ? 1 : 0)) / lines().length) * 100) + '%';
      $('[data-do=play]').textContent = playing ? words.pause : words.play;
      $('[data-do=again]').textContent = words.again;
      $('.av-count').textContent = (at + 1) + ' / ' + lines().length;
      $('.av-note').textContent = words[mode()];
      $('.av-big').hidden = playing;
      root.classList.toggle('playing', playing);
      root.dataset.line = at; root.dataset.lang = lang;
    }
    function hush() {
      run++; clearTimeout(timer);
      if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
    }
    function say() {
      hush();
      const mine = run, [who, , text] = lines()[at];
      paint();
      let done = false;
      const next = () => {
        if (done || mine !== run || !playing) return;
        done = true; clearTimeout(timer);
        timer = setTimeout(() => {
          if (mine !== run) return;
          if (at + 1 < lines().length) { at++; say(); } else { playing = false; root.dataset.done = '1'; paint(); }
        }, 350);
      };
      const how = mode();
      if (how === 'files') {
        voice = voice || new Audio();
        audio = voice;
        audio.src = files(id, lang)[at];
        audio.onended = next;
        audio.onerror = () => { timer = setTimeout(next, readingTime(text)); };
        audio.play().catch(() => { timer = setTimeout(next, readingTime(text)); });
      } else if (how === 'device') {
        const u = new SpeechSynthesisUtterance(text), v = voiceFor(lang, who);
        u.voice = v; u.lang = v.lang; u.rate = 0.95; u.pitch = who === 'g' ? 1.12 : 0.9;
        u.onend = next;
        u.onerror = () => { timer = setTimeout(next, readingTime(text)); };
        speechSynthesis.speak(u);
        timer = setTimeout(next, readingTime(text) * 2);   // some browsers never report the end
      } else timer = setTimeout(next, readingTime(text));
    }
    const pause = () => { playing = false; hush(); paint(); };
    function play() {
      if (stopOthers && stopOthers !== pause) stopOthers();
      stopOthers = pause;
      if (root.dataset.done) at = 0;   // it had finished: start from the beginning
      playing = true; delete root.dataset.done; say();
    }
    $('[data-do=play]').addEventListener('click', () => (playing ? pause() : play()));
    $('.av-big').addEventListener('click', play);
    $('[data-do=again]').addEventListener('click', () => { at = 0; play(); });
    all('.av-langs button').forEach((b) => b.addEventListener('click', () => { const was = playing; pause(); lang = b.dataset.lang; at = 0; paint(); if (was) play(); }));
    if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', paint);
    const leave = () => { playing = false; hush(); };
    addEventListener('pagehide', leave);
    paint();
    return () => {
      leave();
      removeEventListener('pagehide', leave);
      if (window.speechSynthesis) speechSynthesis.removeEventListener('voiceschanged', paint);
      box.innerHTML = '';
    };
  }

  G.video = { mount, has: (id) => !!(G.awarenessScripts || {})[id] };
})();
