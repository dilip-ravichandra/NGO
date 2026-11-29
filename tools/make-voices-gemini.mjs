/**
 * Records the awareness videos with Google's Gemini speech models, once, into small MP3 files.
 *   Gowri: voice "Leda".  Arjun: voice "Puck".  English and Kannada.
 *
 * Needs GEMINI_API_KEY in .env.local, and the MP3 encoder:  npm install --no-save @breezystack/lamejs
 * (or set LAMEJS to the path of its lamejs.js).   Run from anywhere:  node tools/make-voices-gemini.mjs [kn|en]
 *
 * One request records all of one speaker's lines in a video, with long pauses, which are then cut apart.
 * Finished lines are never recorded again, so after a daily limit just run it again later.
 * js/awareness-audio.js lists a video's language only when every one of its lines exists.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lame = await import(process.env.LAMEJS ? pathToFileURL(process.env.LAMEJS).href : '@breezystack/lamejs');
const env = fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/).find((l) => /^\s*GEMINI_API_KEY=/.test(l)) || '';
const key = process.env.GEMINI_API_KEY || env.slice(env.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
if (!key) { console.error('Set GEMINI_API_KEY in .env.local first.'); process.exit(1); }

const VOICES = { g: 'Leda', a: 'Puck' };
let models = (process.env.TTS_MODELS || 'gemini-3.8-flash-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts,gemini-3.8-flash-lite-tts').split(',');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

globalThis.window = { GIGF: {} };
await import(pathToFileURL(path.join(ROOT, 'js/awareness-scripts.js')).href);
const scripts = globalThis.window.GIGF.awarenessScripts;
const out = path.join(ROOT, 'assets/awareness');
fs.mkdirSync(out, { recursive: true });
const fileName = (id, lang, n, who, text) => `${id}-${lang}-${String(n + 1).padStart(2, '0')}-${crypto.createHash('sha1').update(VOICES[who] + text).digest('hex').slice(0, 8)}.mp3`;

/** 16-bit mono samples and their rate, from either raw PCM or a WAV file */
function samples(buf, mime) {
  let rate = Number((/rate=(\d+)/.exec(mime) || [])[1]) || 24000, data = buf;
  if (buf.toString('latin1', 0, 4) === 'RIFF') {
    for (let p = 12; p + 8 <= buf.length;) {
      const id = buf.toString('latin1', p, p + 4), size = buf.readUInt32LE(p + 4);
      if (id === 'fmt ') rate = buf.readUInt32LE(p + 12);
      if (id === 'data') { data = buf.subarray(p + 8, Math.min(buf.length, p + 8 + size)); break; }
      p += 8 + size + (size % 2);
    }
  }
  const pcm = new Int16Array(data.length >> 1);
  for (let i = 0; i < pcm.length; i++) pcm[i] = data.readInt16LE(i * 2);
  return { pcm, rate };
}

/** cut a recording into `n` lines at its n-1 longest silences; null when the cut cannot be trusted */
function split({ pcm, rate }, texts) {
  const step = Math.round(rate * 0.02), loud = [];
  for (let i = 0; i + step <= pcm.length; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j++) sum += pcm[j] * pcm[j];
    loud.push(Math.sqrt(sum / step) > 260);
  }
  const first = loud.indexOf(true), last = loud.lastIndexOf(true);
  if (first < 0) return null;
  const gaps = [];
  for (let i = first, from = -1; i <= last; i++) {
    if (!loud[i] && from < 0) from = i;
    if (loud[i] && from >= 0) { gaps.push({ from, to: i, len: i - from }); from = -1; }
  }
  const n = texts.length, chosen = gaps.slice().sort((a, b) => b.len - a.len).slice(0, n - 1).sort((a, b) => a.from - b.from);
  if (chosen.length < n - 1 || chosen.some((g) => g.len < 30)) return null;   // under 0.6 s is a breath, not a line break
  const edges = [first, ...chosen.flatMap((g) => [g.from, g.to]), last + 1], parts = [];
  for (let i = 0; i < n; i++) parts.push([Math.max(0, edges[i * 2] - 5) * step, Math.min(loud.length, edges[i * 2 + 1] + 10) * step]);
  // each part should last about as long as its text is: a wrong cut shows up here
  const perChar = parts.map(([a, b], i) => (b - a) / rate / Array.from(texts[i]).length), mid = perChar.slice().sort((a, b) => a - b)[n >> 1];
  if (perChar.some((v) => v < mid * 0.5 || v > mid * 2.2)) return null;
  return parts.map(([a, b]) => pcm.subarray(a, b));
}

function mp3(pcm, rate) {
  const enc = new lame.Mp3Encoder(1, rate, 40), chunks = [];
  for (let i = 0; i < pcm.length; i += 1152) chunks.push(Buffer.from(enc.encodeBuffer(pcm.subarray(i, i + 1152))));
  chunks.push(Buffer.from(enc.flush()));
  return Buffer.concat(chunks);
}

/** one request; moves on to the next model when one has used up its allowance */
async function speak(text, voice) {
  while (models.length) {
    const model = models[0];
    for (let tries = 0; tries < 4; tries++) {
      let r, j;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }), signal: AbortSignal.timeout(120000) });
        j = await r.json();
      } catch { await wait(10000); continue; }
      const part = j.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (part) return { model, ...samples(Buffer.from(part.data, 'base64'), part.mimeType) };
      const message = String(j.error?.message || ''), details = JSON.stringify(j.error?.details || '');
      if (r.status === 429 && !/PerDay/i.test(message + details)) { const s = Number((/retry in ([\d.]+)s/i.exec(message) || [])[1]) || 30; await wait(Math.min(70, s + 2) * 1000); continue; }
      if (r.status === 429 || r.status === 404 || r.status === 403) break;   // daily allowance used up, or model not usable
      await wait(8000);
    }
    console.log(`  ${model}: no more requests for now`);
    models = models.slice(1);
  }
  return null;
}

let made = 0, failed = [];
const only = process.argv[2];
outer: for (const lang of ['kn', 'en'].filter((l) => !process.env.NO_API && (!only || l === only))) {   // NO_API=1: only rebuild the list
  for (const [id, byLang] of Object.entries(scripts)) {
    for (const who of ['g', 'a']) {
      const todo = byLang[lang].map(([w, , text], n) => ({ w, text, n, file: path.join(out, fileName(id, lang, n, w, text)) })).filter((l) => l.w === who && !fs.existsSync(l.file));
      if (!todo.length) continue;
      let parts = null, rate = 24000, model = '';
      for (let attempt = 0; attempt < 2 && !parts; attempt++) {
        const audio = await speak(todo.map((l) => l.text).join('\n\n[long pause]\n\n'), VOICES[who]);
        if (!audio) break outer;
        ({ rate, model } = audio);
        parts = todo.length === 1 ? [audio.pcm] : split(audio, todo.map((l) => l.text));
        await wait(7000);
      }
      if (!parts) {   // could not cut it reliably: record line by line
        parts = [];
        for (const l of todo) { const audio = await speak(l.text, VOICES[who]); if (!audio) break outer; rate = audio.rate; model = audio.model; parts.push(audio.pcm); await wait(7000); }
      }
      todo.forEach((l, i) => { fs.writeFileSync(l.file, mp3(parts[i], rate)); made++; });
      console.log(`${lang} ${id} ${who}: ${todo.length} lines (${model})`);
    }
  }
}

/* list what is complete */
const manifest = {}, wanted = new Set();
let complete = 0, total = 0;
for (const [id, byLang] of Object.entries(scripts)) {
  for (const [lang, lines] of Object.entries(byLang)) {
    total++;
    const names = lines.map(([who, , text], n) => fileName(id, lang, n, who, text));
    names.forEach((f) => wanted.add(f));
    const here = (f) => fs.existsSync(path.join(out, f));
    // the Windows stand-ins (tools/make-voices-windows.mjs), used only while a video's own lines are not all there
    const spare = lines.map(([who, , text], n) => `${id}-${lang}-${String(n + 1).padStart(2, '0')}-local-${crypto.createHash('sha1').update(who + text).digest('hex').slice(0, 8)}.mp3`);
    const use = names.every(here) ? names : spare.every(here) ? spare : null;
    if (use === spare) { spare.forEach((f) => wanted.add(f)); failed.push(`${lang}:${id} (Windows voice)`); }
    if (use) { (manifest[id] = manifest[id] || {})[lang] = use.map((f) => 'assets/awareness/' + f); complete++; } else failed.push(`${lang}:${id}`);
  }
}
fs.readdirSync(out).filter((f) => f.endsWith('.mp3') && !wanted.has(f)).forEach((f) => fs.unlinkSync(path.join(out, f)));   // lines that no longer exist
fs.writeFileSync(path.join(ROOT, 'js/awareness-audio.js'), '/** Recorded voices for the awareness videos. Written by tools/make-voices-gemini.mjs. */\n(function () { window.GIGF.awarenessAudio = ' + JSON.stringify(manifest) + '; })();\n');
console.log(`${made} lines recorded now. Complete: ${complete} of ${total} (video, language) pairs.${failed.length ? ' Missing: ' + failed.join(', ') : ''}`);
