/**
 * Records the awareness videos with natural Indian voices (Microsoft Azure AI Speech), once, into audio files.
 *   Gowri: en-IN Neerja / kn-IN Sapna.   Arjun: en-IN Prabhat / kn-IN Gagan.
 *
 * 1. In Azure, create a "Speech service" resource (it has a free tier) and note its key and region.
 * 2. Put these two lines in .env.local (never commit that file):
 *      AZURE_SPEECH_KEY=...
 *      AZURE_SPEECH_REGION=centralindia
 * 3. node tools/make-voices.mjs
 * Only changed lines are recorded again. Then publish assets/awareness/ and js/awareness-audio.js with the site.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = process.env.GIGF_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  fs.readFileSync(path.join(SOURCE, '.env.local'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*(AZURE_SPEECH_[A-Z]+)\s*=\s*(.+?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch { /* no .env.local */ }

const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
const url = process.env.AZURE_SPEECH_URL || (region && /^[a-z0-9]+$/.test(region) ? `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1` : '');
if (!key || !url) { console.error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION first (see the top of this file).'); process.exit(1); }

const VOICES = { en: { g: 'en-IN-NeerjaNeural', a: 'en-IN-PrabhatNeural' }, kn: { g: 'kn-IN-SapnaNeural', a: 'kn-IN-GaganNeural' } };
globalThis.window = { GIGF: {} };
await import(pathToFileURL(path.join(SOURCE, 'js/awareness-scripts.js')).href);
const scripts = globalThis.window.GIGF.awarenessScripts;

const out = path.join(ROOT, 'assets/awareness');
fs.mkdirSync(out, { recursive: true });
const xml = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const manifest = {}, wanted = new Set();
let made = 0, kept = 0;
for (const [id, byLang] of Object.entries(scripts)) {
  for (const [lang, lines] of Object.entries(byLang)) {
    for (const [n, [who, , text]] of lines.entries()) {
      const voice = VOICES[lang][who];
      const name = `${id}-${lang}-${String(n + 1).padStart(2, '0')}-${crypto.createHash('sha1').update(voice + text).digest('hex').slice(0, 8)}.mp3`;
      const file = path.join(out, name);
      wanted.add(name);
      ((manifest[id] = manifest[id] || {})[lang] = manifest[id][lang] || []).push('assets/awareness/' + name);
      if (fs.existsSync(file)) { kept++; continue; }
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}-IN"><voice name="${voice}"><prosody rate="-4%">${xml(text)}</prosody></voice></speak>`;
      const r = await fetch(url, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'site-voices' }, body: ssml });
      if (!r.ok) { console.error(`Stopped: the speech service answered ${r.status} for ${name}. Run again to continue.`); process.exit(1); }
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      made++;
      await new Promise((done) => setTimeout(done, Number(process.env.AZURE_SPEECH_PAUSE ?? 3200)));   // stay inside the free tier's rate limit
    }
  }
}
fs.readdirSync(out).filter((f) => f.endsWith('.mp3') && !wanted.has(f)).forEach((f) => fs.unlinkSync(path.join(out, f)));   // lines that no longer exist
fs.mkdirSync(path.join(ROOT, 'js'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'js/awareness-audio.js'), '/** Recorded voices for the awareness videos. Written by tools/make-voices.mjs. */\n(function () { window.GIGF.awarenessAudio = ' + JSON.stringify(manifest) + '; })();\n');
console.log(`${made} lines recorded, ${kept} already there.`);
