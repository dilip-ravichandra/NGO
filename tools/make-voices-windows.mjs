/**
 * Records the ENGLISH awareness lines with the voices built into Windows (Gowri: Zira, Arjun: David), offline.
 * A stand-in until tools/make-voices-gemini.mjs has recorded a video: a video whose Gemini lines are all there uses those.
 * Windows only. Needs the MP3 encoder:  npm install --no-save @breezystack/lamejs  (or set LAMEJS).
 * Run:  node tools/make-voices-windows.mjs   then   NO_API=1 node tools/make-voices-gemini.mjs   (rebuilds the list)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lame = await import(process.env.LAMEJS ? pathToFileURL(process.env.LAMEJS).href : '@breezystack/lamejs');
globalThis.window = { GIGF: {} };
await import(pathToFileURL(path.join(ROOT, 'js/awareness-scripts.js')).href);
const out = path.join(ROOT, 'assets/awareness');
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gigf-voice-'));
const VOICES = { g: 'Microsoft Zira Desktop', a: 'Microsoft David Desktop' };

const jobs = [];
for (const [id, byLang] of Object.entries(globalThis.window.GIGF.awarenessScripts)) {
  byLang.en.forEach(([who, , text], n) => {
    const file = path.join(out, `${id}-en-${String(n + 1).padStart(2, '0')}-local-${crypto.createHash('sha1').update(who + text).digest('hex').slice(0, 8)}.mp3`);
    if (!fs.existsSync(file)) jobs.push({ voice: VOICES[who], text, file, wav: path.join(tmp, jobs.length + '.wav') });
  });
}
if (jobs.length) {
  fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs), 'utf8');
  fs.writeFileSync(path.join(tmp, 'speak.ps1'), `param($list)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($job in (Get-Content -Raw -Encoding UTF8 $list | ConvertFrom-Json)) { $s.SelectVoice($job.voice); $s.Rate = -1; $s.SetOutputToWaveFile($job.wav, $format); $s.Speak($job.text) }
$s.Dispose()
`);
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(tmp, 'speak.ps1'), path.join(tmp, 'jobs.json')], { stdio: 'inherit' });
  for (const job of jobs) {
    const wav = fs.readFileSync(job.wav);
    let data = null, rate = 22050;
    for (let p = 12; p + 8 <= wav.length;) {
      const tag = wav.toString('latin1', p, p + 4), size = wav.readUInt32LE(p + 4);
      if (tag === 'fmt ') rate = wav.readUInt32LE(p + 12);
      if (tag === 'data') data = wav.subarray(p + 8, p + 8 + size);
      p += 8 + size + (size % 2);
    }
    const pcm = new Int16Array(data.length >> 1);
    for (let i = 0; i < pcm.length; i++) pcm[i] = data.readInt16LE(i * 2);
    const enc = new lame.Mp3Encoder(1, rate, 40), chunks = [];
    for (let i = 0; i < pcm.length; i += 1152) chunks.push(Buffer.from(enc.encodeBuffer(pcm.subarray(i, i + 1152))));
    chunks.push(Buffer.from(enc.flush()));
    fs.writeFileSync(job.file, Buffer.concat(chunks));
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${jobs.length} English lines recorded with the Windows voices.`);
