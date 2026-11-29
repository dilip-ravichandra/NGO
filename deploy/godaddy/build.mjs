/**
 * Puts exactly the public files of the live (plain HTML) site into deploy/godaddy/upload/, ready for public_html.
 *   node deploy/godaddy/build.mjs https://your-domain.org
 * The address is used for the sitemap and robots.txt in the copy; the files in the repository are not changed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const out = path.join(here, 'upload');
const site = String(process.argv[2] || '').replace(/\/+$/, '');
if (site && !/^https:\/\/[a-z0-9.-]+$/i.test(site)) { console.error('Give the address like https://your-domain.org'); process.exit(1); }

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(root).filter((f) => /^[\w-]+\.html$/.test(f)).concat('robots.txt', 'sitemap.xml');
files.forEach((f) => fs.copyFileSync(path.join(root, f), path.join(out, f)));
['css', 'js', 'assets'].forEach((d) => fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true, filter: (p) => !path.basename(p).startsWith('.') }));
fs.copyFileSync(path.join(here, '.htaccess'), path.join(out, '.htaccess'));

if (site) {
  const old = 'https://dilip-ravichandra.github.io/NGO';
  ['sitemap.xml', 'robots.txt', 'js/config.js'].forEach((f) => {
    const p = path.join(out, f);
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split(old).join(site));
  });
}
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`${count(out)} files written to ${out}${site ? ' for ' + site : ' (no address given: sitemap still points to GitHub Pages)'}`);
console.log('Upload the CONTENTS of that folder (including .htaccess) into public_html.');
