// Browser journeys against the production build: node tests/e2e.mjs   (after "npm run build"; "npm run test:e2e" does both)
// Optional: a word to run only matching tests, e.g.  node tests/e2e.mjs donate
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { preview } from 'vite';
import { launch } from './browser.mjs';
import jsQR from 'jsqr';
import { serveOld } from './old-server.mjs';

const root = path.resolve(import.meta.dirname, '..');
const OLD = !!process.env.OLD_SITE;   // run the same journeys against the live plain HTML site
const server = OLD ? { httpServer: await serveOld(4189) } : await preview({ root, preview: { port: 4188, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' });
const BASE = OLD ? 'http://localhost:4189' : 'http://localhost:4188';
const files = fs.mkdtempSync(path.join(os.tmpdir(), 'gigf-files-'));
const PNG = path.join(files, 'id-card.png');
fs.writeFileSync(PNG, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGNk+M/wnwEImBigAAAfEgIDGM4ZlgAAAABJRU5ErkJggg==', 'base64'));
const TXT = path.join(files, 'notes.txt');
fs.writeFileSync(TXT, 'not an id');

const only = process.argv[2];
const results = [];
let t;
async function test(name, fn) {
  if (only && !name.toLowerCase().includes(only.toLowerCase())) return;
  t.errors.length = 0; t.downloads.length = 0; t.dialogs.accept = true; t.dialogs.prompt = ''; t.dialogs.seen.length = 0;
  try {
    await fn();
    const real = t.errors.filter((e) => !/accounts\.google|frame-ancestors|ERR_BLOCKED_BY_CLIENT/.test(e));
    assert.deepEqual(real, [], 'errors in the browser console');
    results.push([true, name]); console.log('  ✔ ' + name);
  } catch (e) {
    results.push([false, name]); console.log('  ✖ ' + name + '\n      ' + String(e.message).split('\n').slice(0, 6).join('\n      '));
  }
}

/* ---------- helpers ---------- */
const text = (sel = 'body') => t.run((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const has = (words, sel = 'body') => t.until((w, s) => { const e = document.querySelector(s); return !!e && e.innerText.includes(w); }, [words, sel]);
const gone = (sel) => t.until((s) => !document.querySelector(s), [sel]);
const toastSays = (words) => t.until((w) => [...document.querySelectorAll('.toast')].some((e) => e.textContent.includes(w)), [words]);
const val = (sel) => t.run((s) => document.querySelector(s).value, sel);
const db = (collection) => t.run((c) => window.GIGF.DB.all(c), collection);
const reset = async () => { await t.load('#home'); await t.run(() => { localStorage.clear(); sessionStorage.clear(); }); await t.load('#home'); };
const PASSWORD = 'Test@12345';
async function fillSignup(email, name = 'Test Donor', phone = '9876543210') {
  await t.click('[data-t=signup]');
  await t.fill({ '#signupForm [name=name]': name, '#signupForm [name=email]': email, '#signupForm [name=phone]': phone, '#signupForm [name=password]': PASSWORD, '#signupForm [name=confirm]': PASSWORD, '#signupForm [name=terms]': true });
  await t.click('#signupForm button[type=submit]');
  await t.until(() => !!window.GIGF.Auth.current());
  await t.wait(900);   // the welcome toast, then it moves on
}
async function newDonor(email = 'donor@example.com') { await t.load('#signup'); await fillSignup(email); }
async function login(email, password = PASSWORD) {
  await t.load('#login');
  await t.fill({ '#loginPw [name=email]': email, '#loginPw [name=password]': password });
  await t.click('#loginPw button[type=submit]');
}
const logout = () => t.run(() => window.GIGF.Auth.logout());
async function asAdmin(section) {
  await logout();
  await login('admin@gigf.demo', 'Admin@12345');
  await t.until(() => location.pathname.endsWith('admin.html'));
  await t.wait(500);
  if (section) await openSection(section);
}
const openSection = async (key) => { await t.click(`[data-sec="${key}"]`); await t.wait(150); };
const rowButton = (rowText, label) => t.until((r, l) => { const row = [...document.querySelectorAll('.admin-main tr, .modal-body tr')].find((x) => x.textContent.includes(r)); const b = row && [...row.querySelectorAll('button')].find((x) => x.textContent.includes(l)); if (!b) return false; b.click(); return true; }, [rowText, label]);

/** donor (already signed in): fill the form and open the payment step */
async function toPayment(amount = 500) {
  await t.load('#donate');
  if ([100, 250, 500, 1000, 2500].includes(amount)) await t.click(`.amt[data-a="${amount}"]`); else await t.fill({ '#dAmount': String(amount) });
  await t.fill({ '#dPhone': '9876543210' });
  await t.click('#dSubmit');
  await t.until(() => !document.querySelector('#upiCard').hidden);
}
async function donate(utr, amount = 500) {
  await toPayment(amount);
  await t.fill({ '#upiUtr': utr });
  await t.click('#upiDone');
  await has('awaiting verification', '#donStatus');
}
/** admin: open the bank check for a UTR and approve (amount as seen in the bank) or reject */
async function bankCheck(utr, bankAmount) {
  await rowButton(utr, 'Check');
  await has('bank statement', '.gd');
  if (bankAmount == null) { await t.click('#vReject'); return; }
  await t.fill({ '#vAmount': String(bankAmount), '#vSeen': true });
  await t.click('#vApprove');
}

/* ---------- the tests ---------- */
t = await launch({ base: BASE });
await t.size(1366, 800);
console.log('\nPages and addresses');

const PAGES = ['home', 'programs', 'program?p=cow-protection', 'program?p=couples-wellbeing', 'events', 'gallery', 'awareness', 'article?a=only-one-earth', 'settings', 'article?a=air-pollution-health', 'article?a=human-values-awareness', 'contact', 'volunteer', 'donate', 'login', 'signup', 'reports', 'terms', 'privacy'];
for (const [label, w, h, mobile] of [['desktop', 1366, 800, false], ['phone', 390, 844, true]]) {
  await test(`every public page draws, without sideways scrolling or broken pictures (${label})`, async () => {
    await t.size(w, h, mobile);
    await reset();
    const problems = [];
    for (const p of PAGES) {
      await t.load('#' + p);
      const info = await t.run(() => ({ chars: document.querySelector('#main').innerText.length, over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src').slice(0, 60)) }));
      if (info.chars < (OLD && p === 'reports' ? 30 : 50) || info.over > 1 || info.broken.length) problems.push(p + ' ' + JSON.stringify(info));
    }
    assert.deepEqual(problems, []);
    await t.size(1366, 800);
  });
}

await test('old addresses (donate.html, programs.html#...) still open the right page', async () => {
  await reset();
  await t.load('donate.html?program=cow', 1200);
  await t.until(() => location.hash === '#donate?program=cow');
  await has('You Are Donating to a Cause', '#donForm');
  await t.load('programs.html#cow-protection', 1200);
  await t.until(() => location.hash === '#program?p=cow-protection');
  await has('Cow Protection & Goshala', '.page-hero');
  await t.load('index.html', 1200);
  await t.until(() => !!document.querySelector('#heroCarousel'));
});

await test('old page files keep their own title for search engines', async () => {
  const html = await (await fetch(BASE + '/donate.html')).text();
  assert.ok(html.includes('<title>Donate | Green India Gokul Foundation</title>'), 'own title');
  assert.match(html, /Content-Security-Policy/);
  await t.load('article.html?a=only-one-earth', 1500);
  await t.until(() => location.hash === '#article?a=only-one-earth');
  await has('There is only one Earth', '#detail');
});

if (!OLD) await test('menu links move between pages without reloading, and the back button works', async () => {
  await reset();
  await t.run(() => { window.stayed = true; });
  await t.click('.nav-menu a', 'Events');
  await has('Events & Registration', '#main');
  await t.click('.nav-menu a', 'Gallery');
  await has('All media', '#main');
  await t.run(() => history.back());
  await has('Events & Registration', '#main');
  assert.equal(await t.run(() => window.stayed), true);
  assert.equal(await t.run(() => document.body.dataset.page), 'events');
});

await test('guest cannot open the admin portal or the dashboard', async () => {
  await reset();
  await t.load('admin.html', 1500);
  await t.until(() => !location.pathname.endsWith('admin.html'));
  await t.load('#dashboard');
  await t.until(() => location.hash.startsWith('#login'));
});

console.log('\nDonating');

if (!OLD) await test('guest tapping Donate is asked to log in first', async () => {
  await reset();
  await t.click('.nav-menu a.donate-btn-header');
  await has('Please log in to donate', '.modal-box');
  assert.equal(await t.run(() => location.hash), '#home');
  await t.click('.gate-later');
  await gone('.modal-box');
});

await test('donate page: one cause, no programme dropdown, the suggested amounts and a custom one', async () => {
  await reset(); await newDonor();
  await t.load('#donate');
  await has('You Are Donating to a Cause', '#donForm');
  await has('supports the initiatives, programmes and charitable activities', '#donForm');
  assert.equal(await t.run(() => document.querySelectorAll('#donForm select').length), 0);
  assert.deepEqual(await t.run(() => [...document.querySelectorAll('.amt')].map((b) => b.textContent)), ['₹100', '₹250', '₹500', '₹1,000', '₹2,500', 'Custom amount']);
  await t.click('.amt[data-a="250"]');
  await has('₹250', '#dSubmit');
  await t.click('.amt[data-a="custom"]');
  await t.fill({ '#dAmount': '751' });
  await has('₹751', '#dSubmit');
  assert.ok(await t.run(() => document.querySelector('.amt[data-a="custom"]').classList.contains('on')));
  await t.click('[data-m=Card]');
  await toastSays('Card payments need');
  assert.ok(await t.run(() => document.querySelector('[data-m=UPI]').classList.contains('on')));
});

await test('every donation choice survives signing up, and the PAN is not stored', async () => {
  await reset();
  await t.load('#donate');
  await t.click('.amt[data-a="2500"]');
  await t.fill({ '#dName': 'Test Donor', '#dPhone': '9876543210', '#dEmail': 'a@example.com', '#dPan': 'ABCDE1234F', '#dMessage': 'For the cows' });
  await t.click('#dSubmit');
  await has('Please log in to donate', '.modal-box');
  assert.ok(!(await t.run(() => sessionStorage.getItem('gigf_draft_donate'))).includes('ABCDE1234F'));
  assert.equal(await t.run(() => document.querySelector('#upiCard').hidden), true, 'no payment details before signing in');
  await t.click('.gate-signup');
  await fillSignup('a@example.com');
  await t.until(() => location.hash.startsWith('#donate'));
  await t.wait(300);
  assert.deepEqual(await t.run(() => [dAmount.value, dName.value, dPhone.value, dEmail.value, dMessage.value, dPan.value]), ['2500', 'Test Donor', '9876543210', 'a@example.com', 'For the cows', '']);
  assert.equal(await t.run(() => dEmail.readOnly), true);
});

await test('donate: mistakes are highlighted and nothing is recorded', async () => {
  await reset(); await newDonor();
  await t.load('#donate');
  await t.fill({ '#dAmount': '5', '#dName': '', '#dPhone': '123', '#dPan': 'WRONG' });
  await t.click('#dSubmit');
  await toastSays('highlighted');
  assert.equal(await t.run(() => document.querySelectorAll('#donForm .field.bad').length), 4);
  await t.fill({ '#dAmount': '100.5', '#dName': 'A B', '#dPhone': '9876543210', '#dPan': '' });
  await t.click('#dSubmit');
  assert.equal(await t.run(() => document.querySelectorAll('#donForm .field.bad').length), 1, 'only the amount');
  assert.equal(await t.run(() => document.querySelector('#upiCard').hidden), true);
  assert.equal((await db('donations')).length, 0);
});

await test('paying: showing the QR records nothing; sending the UTR only makes it PENDING', async () => {
  await reset(); await newDonor();
  await toPayment(2500);
  await has('₹2,500', '#upiCard');
  await has('Green India Gokul Foundation', '#upiName');
  assert.match(await text('#upiRef'), /^GIGF[A-HJ-NP-Z2-9]{10}$/);
  assert.equal((await db('donations')).length, 0, 'a QR on screen is not a donation');
  const ref = await text('#upiRef');
  await t.fill({ '#upiUtr': '123' });
  await t.click('#upiDone');
  await has('exactly 12 digits', '#utrForm');
  await t.fill({ '#upiUtr': '123456789012' });
  await t.click('#upiDone');
  await has('Your payment is awaiting verification. Please wait while we confirm your contribution.', '#donStatus');
  const [d] = await db('donations');
  assert.equal(d.status, 'PENDING'); assert.equal(d.receiptNo, ''); assert.equal(d.amount, 2500); assert.equal(d.reference, ref);
  assert.ok(await t.run(() => !!document.querySelector('#donStatus .mascot-waiting')));
  assert.equal(await t.run(() => document.querySelectorAll('.confetti, [data-do]').length), 0, 'no celebration, no receipt');
  assert.equal(await t.run(() => sessionStorage.getItem('gigf_draft_donate')), null);
  // coming back later still shows it waiting
  await t.load('#donate');
  await has('awaiting verification', '#donStatus');
});

await test('the same UTR cannot be sent twice', async () => {
  await reset(); await newDonor();
  await donate('999988887777');
  await t.click('#donStatus [data-act=check]');
  await toastSays('Still waiting');
  await t.load('#dashboard/donations');
  await toPayment(100);
  await t.fill({ '#upiUtr': '999988887777' });
  await t.click('#upiDone');
  await toastSays('already been submitted');
  assert.equal((await db('donations')).length, 1);
});

await test('admin checks the bank amount and approves: receipt, happy mascot, confetti, sharing', async () => {
  await reset(); await newDonor('u@example.com');
  await donate('222233334444', 1000);
  await asAdmin('donations');
  await t.click('.admin-main button', 'To verify (1)');
  await rowButton('222233334444', 'Check');
  await t.click('#vApprove');                        // nothing typed yet
  assert.equal((await db('donations'))[0].status, 'PENDING');
  await t.fill({ '#vAmount': '900' });
  await t.click('#vApprove');                        // box not ticked
  await toastSays('Tick the box');
  await t.fill({ '#vSeen': true });
  await t.click('#vApprove');                        // amount differs: warns first
  await has('The receipt will be for ₹900', '.gd');
  assert.equal((await db('donations'))[0].status, 'PENDING');
  await t.click('#vApprove');
  await toastSays('Verified');
  const [d] = await db('donations');
  assert.equal(d.status, 'CAPTURED'); assert.match(d.receiptNo, /^GIGF\//); assert.equal(d.amount, 900); assert.equal(d.claimedAmount, 1000);
  await logout(); await login('u@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
  await t.load('#donate');
  await has('Thank you for your kindness! Your contribution makes a difference.', '#donStatus');
  const party = await t.run(() => ({ happy: !!document.querySelector('#donStatus .mascot-happy'), confetti: !!document.querySelector('#donStatus .confetti'), noMotion: document.documentElement.classList.contains('no-motion'), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, seen: localStorage.getItem('gigf_celebrated'), motion: localStorage.getItem('gigf_motion') }));
  assert.ok(party.happy && party.confetti, 'happy mascot and confetti ' + JSON.stringify(party));
  await t.motion('reduce');   // a computer set to reduce animations: the message, without confetti
  await t.run(() => localStorage.removeItem('gigf_celebrated'));
  await t.load('#donate');
  await has('Thank you for your kindness!', '#donStatus');
  assert.equal(await t.run(() => document.querySelectorAll('.confetti').length), 0);
  await t.motion('no-preference');
  await t.click('#donStatus [data-do=download]');
  await t.until(() => true); await t.wait(1500);
  const name = t.downloads.find((f) => /^Receipt-.*\.pdf$/.test(f));
  assert.ok(name, 'PDF downloaded: ' + t.downloads.join());
  const pdf = fs.readFileSync(path.join(t.downloadDir, name));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  if (process.env.SHOTS) {
    const at = pdf.indexOf(Buffer.from([0xff, 0xd8, 0xff])), end = pdf.lastIndexOf(Buffer.from([0xff, 0xd9]));
    fs.writeFileSync(path.join(process.env.SHOTS, 'receipt.jpg'), pdf.subarray(at, end + 2));
    await t.screenshot(path.join(process.env.SHOTS, 'success.jpg'));
  }
  const links = await t.run(() => [...document.querySelectorAll('#donStatus a[data-do]')].map((a) => decodeURIComponent(a.href)));
  assert.ok(links[0].startsWith('https://wa.me/?text=') && links[0].includes(d.receiptNo));
  assert.ok(links[1].startsWith('mailto:?subject=') && links[1].includes(d.receiptNo));
  assert.ok(!links.join().includes('u@example.com') && !links.join().includes('222233334444'), 'no private details in share links');
  await t.run(() => { window.copied = []; navigator.clipboard.writeText = (v) => { copied.push(v); return Promise.resolve(); }; });
  await t.click('#donStatus [data-do=copy]');
  await toastSays('Copied successfully!');
  assert.deepEqual(await t.run(() => copied), [d.receiptNo]);
  await t.load('#dashboard/donations');
  await has(d.receiptNo, '#dashBody');
  await t.click('#dashBody button', 'View status');
  await has('Thank you for your kindness', '.modal-box');
});

await test('admin rejects: sad mascot, reason, retry, and no receipt', async () => {
  await reset(); await newDonor('n@example.com');
  await donate('555566667777');
  await asAdmin('donations');
  await t.click('.admin-main button', 'To verify (1)');
  await bankCheck('555566667777', null);
  await toastSays('Rejected');
  const [d] = await db('donations');
  assert.equal(d.status, 'FAILED'); assert.equal(d.receiptNo, '');
  await logout(); await login('n@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
  await t.load('#donate');
  await has("Oops! We couldn't verify your payment. Please try again or contact us for assistance.", '#donStatus');
  await has('not found in our bank account', '#donStatus');
  assert.ok(await t.run(() => !!document.querySelector('#donStatus .mascot-sad')));
  assert.equal(await t.run(() => document.querySelectorAll('.confetti, [data-do]').length), 0);
  if (process.env.SHOTS) await t.screenshot(path.join(process.env.SHOTS, 'failed.jpg'));
  await t.click('#donStatus [data-act=retry]');
  assert.equal(await t.run(() => document.querySelector('#donStatus').hidden || document.querySelector('#donForm').hidden), true);
  assert.equal(await t.run(() => document.querySelector('#donForm').hidden), false);
});

await test('report a payment problem from the dashboard', async () => {
  await reset(); await newDonor();
  await donate('111122223333');
  await t.load('#dashboard/donations');
  await t.click('#dashBody button', 'Report issue');
  await t.fill({ '#issForm [name=d]': 'Money left my account' });
  await t.click('#issForm button:not([type=button])');
  await has('TKT-', '#dashBody');
  assert.equal((await db('tickets'))[0].category, 'PAYMENT_ISSUE');
});

await test('QR code decodes to the UPI ID, the chosen amount and the reference', async () => {
  await reset(); await newDonor();
  await t.run(() => window.GIGF.DB.saveSettings({ upi: { id: 'foundation@testbank', name: 'Test Foundation & Trust', qr: '' } }));
  await toPayment(2500);
  const ref = await text('#upiRef');
  const picture = await t.run(async () => {
    const img = document.querySelector('#upiQr'); await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return { w: c.width, h: c.height, data: Array.from(g.getImageData(0, 0, c.width, c.height).data) };
  });
  const read = jsQR(Uint8ClampedArray.from(picture.data), picture.w, picture.h);
  assert.ok(read, 'the QR could be read');
  assert.match(read.data, /^upi:\/\/pay\?/);
  const q = new URL(read.data).searchParams;
  assert.deepEqual([q.get('pa'), q.get('pn'), q.get('am'), q.get('cu'), q.get('tr')], ['foundation@testbank', 'Test Foundation & Trust', '2500.00', 'INR', ref]);
  assert.equal(await t.run(() => document.querySelector('#upiOpen').getAttribute('href')), read.data);
  if (process.env.SHOTS) await t.screenshot(path.join(process.env.SHOTS, 'pay.jpg'), true);
  await t.size(390, 844, true);
  assert.ok(await t.run(() => document.documentElement.scrollWidth - innerWidth <= 1), 'no sideways scrolling on a phone');
  await t.size(1366, 800);
});

console.log('\nAccounts, events, volunteering, contact');

await test('signup rules, duplicate email, wrong password, log out and in again', async () => {
  await reset();
  await t.load('#signup');
  await t.click('#signupForm button[type=submit]');
  await has('Please fix the highlighted fields', '#signupMsg');
  assert.ok(await t.run(() => document.querySelectorAll('#signupForm .a-field.bad').length >= 4));
  await t.fill({ '#signupForm [name=password]': 'weak' });
  await has('meet all 4 rules', '#pwLabel');
  await fillSignup('c@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
  await t.click('#profileBtn');
  await t.click('.profile-menu a', 'Logout');
  await t.until(() => !window.GIGF || !window.GIGF.Auth.current());
  await t.wait(800);
  await t.load('#signup');
  await t.click('[data-t=signup]');
  await t.fill({ '#signupForm [name=name]': 'Again', '#signupForm [name=email]': 'c@example.com', '#signupForm [name=phone]': '9876500000', '#signupForm [name=password]': PASSWORD, '#signupForm [name=confirm]': PASSWORD, '#signupForm [name=terms]': true });
  await t.click('#signupForm button[type=submit]');
  await has('already registered', '#signupMsg');
  await login('c@example.com', 'Wrong@12345');
  await has('Incorrect email or password', '#loginMsg');
  await login('c@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
});

await test('Terms and Privacy open from the signup form', async () => {
  await reset();
  await t.load('#signup');
  assert.deepEqual(await t.run(() => [...document.querySelectorAll('#signupForm label a')].map((a) => a.getAttribute('href').replace(/^\//, '') + ' ' + a.target)), ['#terms _blank', '#privacy _blank']);
});

await test('event: register once, see it on the dashboard, cancel it', async () => {
  await reset();
  await t.load('#events');
  await t.click('[data-reg]');
  await has('Please log in', '.modal-box');
  await t.click('.gate-signup');
  await fillSignup('e@example.com');
  await has('Guests (incl. you)', '.modal-box');   // comes straight back to the registration
  await t.click('#regForm button:not([type=button])');
  await toastSays('Registered!');
  await t.click('[data-reg]');
  await t.click('#regForm button:not([type=button])');
  await toastSays('already registered');
  await t.load('#dashboard/events');
  await has('1 guest(s)', '#dashBody');
  await t.click('#dashBody button', 'Cancel registration');
  await has('You have not registered', '#dashBody');
});

await test('events: programme filter, calendar view, event page', async () => {
  await reset();
  await t.load('#events');
  const all = await t.run(() => document.querySelectorAll('#evBody .ev-card').length);
  await t.click('#evFilters .pill', 'Cow');
  assert.ok(await t.run((n) => document.querySelectorAll('#evBody .ev-card').length < n, all));
  await t.click('#evFilters .pill', 'All');
  await t.click('[data-v=cal]');
  await t.until(() => document.querySelectorAll('.cal-ev').length > 0);
  await t.click('#calNext');
  await has('2027', '.cal-head');
  await t.click('[data-v=list]');
  await t.click('.ev-card h4 a');
  await has('Open in Google Maps', '#detail');
});

await test('volunteer: ID file is checked, application gets a badge and cannot be repeated', async () => {
  await reset(); await newDonor('v@example.com');
  await t.load('#volunteer');
  await t.click('#volForm button[type=submit]');
  await toastSays('highlighted');
  await t.setFile('#vFile', [TXT]);
  await has('Only JPG, PNG or PDF', '#volForm');
  await t.fill({ '#volForm [name=city]': 'Bengaluru' });
  await t.setFile('#vFile', [PNG]);
  await has('id-card.png', '#vFileName');
  await t.click('#volForm button[type=submit]');
  await has('GIGF-VOL-', '#volStatus');
  await t.load('#volunteer');
  await has('PENDING', '#volStatus');
  assert.equal(await t.run(() => { const f = document.querySelector('#volForm'); return !!f && !!f.offsetParent; }), false, 'the form is gone');
  assert.equal((await db('volunteers')).length, 1);
});

await test('contact form logs a ticket; short messages are refused', async () => {
  await reset();
  await t.load('#contact');
  await t.fill({ '#contactForm [name=name]': 'Visitor', '#contactForm [name=email]': 'x@example.com', '#contactForm [name=message]': 'short' });
  await t.click('#contactForm button[type=submit]');
  await toastSays('highlighted');
  await t.fill({ '#contactForm [name=message]': 'When is the next plantation drive?' });
  await t.click('#contactForm button[type=submit]');
  await has('TKT-', '#contactResult');
});

await test('text typed by visitors is shown as text, never run as code', async () => {
  await reset();
  const evil = '<img src=x onerror="window.hacked=1">';
  await t.load('#contact');
  await t.fill({ '#contactForm [name=name]': evil, '#contactForm [name=email]': 'x@example.com', '#contactForm [name=message]': evil + ' please help me now' });
  await t.click('#contactForm button[type=submit]');
  await has('TKT-', '#contactResult');
  await asAdmin('issues');
  await has('onerror', '.admin-main');
  await rowButton('onerror', 'Open');
  await has('onerror', '.modal-box');
  assert.equal(await t.run(() => window.hacked || 0), 0);
  assert.equal(await t.run(() => document.querySelectorAll('.admin-main img[src=x], .modal-box img[src=x]').length), 0);
});

console.log('\nContact details, banner and programmes');

await test('contact numbers and banking name copy exactly, on desktop and phone', async () => {
  for (const [w, h, mobile] of [[1366, 800, false], [390, 844, true]]) {
    await t.size(w, h, mobile);
    await reset();
    await t.load('#contact');
    await t.run(() => { window.copied = []; navigator.clipboard.writeText = (v) => { copied.push(v); return Promise.resolve(); }; });
    for (const v of ['9483563847', 'Green India at SBI']) {
      await t.click(`#main [data-copy="${v}"]`);
      await toastSays('Copied successfully!');
    }
    assert.deepEqual(await t.run(() => copied), ['9483563847', 'Green India at SBI']);
    assert.ok(await t.run(() => document.querySelectorAll('.site-footer [data-copy]').length >= 2));
  }
  await t.size(1366, 800);
  assert.ok(await t.run(() => !!document.querySelector('a[href="tel:+919483563847"]')), 'the number can be called');
  assert.ok(await t.run(() => document.querySelectorAll('a[href="tel:+919483563847"]').length > 0));
  assert.ok(!(await text()).includes('93412') && !(await text()).includes('9483563647'), 'removed numbers gone');
});

await test('home opens on the meadow banner; the second slide shows the cow photograph large', async () => {
  for (const [w, h, mobile, minW, minH] of [[1366, 800, false, 1000, 500], [390, 844, true, 380, 180]]) {
    await t.size(w, h, mobile);
    await reset();
    await has('Serve India. Serve the World.', '.hero-slide.active');
    assert.ok(await t.run(() => { const first = document.querySelector('.hero-slide'); return first.classList.contains('active') && first.classList.contains('slide-pristine-nature') && getComputedStyle(first).backgroundImage.includes('hero_meadow'); }), 'the meadow banner is first');
    await t.run(() => document.querySelectorAll('.carousel-dots .dot')[1].click());
    await t.wait(1500);
    const info = await t.run(async () => {
      const slide = document.querySelector('.hero-slide.active'), img = slide.querySelector('img.goshala-photo'); await img.decode();
      return { first: slide === document.querySelector('.hero-slide'), cls: slide.className, nat: img.naturalWidth, alt: img.alt, w: img.offsetWidth, h: img.offsetHeight, visible: (() => { img.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = img.getBoundingClientRect(); return document.elementFromPoint(r.right - r.width / 4, r.top + r.height / 3) === img; })(), position: getComputedStyle(img).position, over: document.documentElement.scrollWidth - innerWidth };
    });
    assert.ok(!info.first && info.cls.includes('slide-goshala'), 'Go Seva is second');
    assert.equal(info.position, mobile ? 'relative' : 'absolute', 'photograph fills the banner behind the text (above it on a phone)');
    assert.ok(info.visible, 'nothing is painted over the photograph');
    assert.equal(info.alt, 'White cow feeding her calf');
    assert.ok(info.nat >= 1000 && info.w >= minW && info.h >= minH && info.over <= 1, JSON.stringify(info));
    if (process.env.SHOTS) { await t.wait(2500); await t.screenshot(path.join(process.env.SHOTS, `home-${w}.jpg`)); }
  }
  await t.size(1366, 800);
});

await test('nine programmes: the original six unchanged and the three new ones with pictures', async () => {
  await reset();
  await t.load('#programs');
  const names = await t.run(() => [...document.querySelectorAll('#progGrid .prog-card h4')].map((e) => e.textContent));
  assert.deepEqual(names, ['Tree Plantation & Environment', 'Cow Protection & Goshala', 'Yoga, Health & Rural Welfare', 'Women Empowerment & Skills', 'Community Development', 'Sustainable Living', 'Lifestyle Modification Training', 'Human Values Training', 'Stress Relief for Couples & Newlyweds']);
  const loaded = await t.run(async () => Promise.all(['prog_lifestyle', 'prog_values', 'prog_couples'].map(async (n) => { const i = new Image(); i.src = `assets/${n}.jpg`; await i.decode(); return i.naturalWidth >= 800; })));
  assert.deepEqual(loaded, [true, true, true]);
  if (process.env.SHOTS) await t.screenshot(path.join(process.env.SHOTS, 'programs.jpg'), true);
});

await test('every programme has its own page: description, media, impact, events, donate, volunteer', async () => {
  await reset();
  const list = await t.run(() => window.GIGF.DB.all('programs').map((x) => [x.slug, x.title.en, x.desc.en]));
  assert.equal(list.length, 9);
  for (const [slug, title, desc] of list) {
    await t.load('#program?p=' + slug, 500);
    await has(title, '.page-hero');
    const page = await t.run(async () => {
      const img = document.querySelector('#detail img.detail-img'); await img.decode();
      return { text: document.querySelector('#detail').innerText, ids: ['media', 'impact', 'upcoming', 'join'].filter((i) => document.getElementById(i)).length,
        donate: !!document.querySelector('#detail a[href$="#donate"]'), volunteer: !!document.querySelector('#detail a[href*="#volunteer?program="]'), title: document.title };
    });
    assert.ok(page.text.includes(desc) && page.ids === 4 && page.donate && page.volunteer, slug + ' ' + JSON.stringify([page.ids, page.donate, page.volunteer]));
    assert.ok(page.title.startsWith(title), page.title);
  }
});

await test('programme page: its own event and video; menus and cards lead there; unknown names are handled', async () => {
  await reset();
  await t.load('#program?p=tree-plantation');
  assert.ok(await t.run(() => document.querySelectorAll('#detail video').length >= 1 && document.querySelectorAll('#detail .detail-media img').length >= 1), 'gallery media for the programme');
  await has('Tree Plantation Drive', '#detail');
  assert.ok(!(await text('#detail')).includes('Gau-Seva Volunteer Day'), 'only this programme’s events');
  await has('Impact figures will appear here', '#detail');
  await t.load('#program?p=human-values');
  await has('No video has been added', '#detail');
  await has('No upcoming event is scheduled', '#detail');
  await t.load('#home');
  await t.click('#pillars a', 'Human Values Training');
  await has('Human Values Training', '.page-hero');
  await t.load('#programs');
  await t.click('[data-id=couples] h4 a');
  await has('Stress management sessions', '#detail');
  await t.click('#detail .pill', 'Cow Protection');
  await has('Cow Protection & Goshala', '.page-hero');
  await t.load('#program?p=nothing-here');
  await has('This programme was not found', '#detail');
  await newDonor('pg@example.com');
  await t.load('#program?p=cow-protection');
  await t.click('#detail .card a', 'Volunteer');
  await t.until(() => location.hash === '#volunteer?program=cow');
  // the address changes a moment before the form is filled in
  await t.until(() => { const o = document.querySelector('#vDomain')?.selectedOptions[0]; return !!o && o.textContent.includes('Cow Protection'); });
  if (process.env.SHOTS) { await t.load('#program?p=tree-plantation'); await t.screenshot(path.join(process.env.SHOTS, 'program.jpg'), true); await t.size(390, 844, true); await t.load('#program?p=lifestyle-modification'); await t.screenshot(path.join(process.env.SHOTS, 'program-phone.jpg'), true); await t.size(1366, 800); }
});

console.log('\nOther features');

await test('home: banner arrows, no Voices section, no WhatsApp in the top bar, newsletter', async () => {
  await reset();
  const active = () => t.run(() => [...document.querySelectorAll('.hero-slide')].findIndex((s) => s.classList.contains('active')));
  const first = await active();
  await t.click('.carousel-arrow.next');
  assert.notEqual(await active(), first);
  assert.deepEqual(await t.run(() => [document.querySelectorAll('#testi, .social-icon-btn').length, /Voices/.test(document.querySelector('#main').textContent), document.querySelectorAll('.env-promo').length, !!document.querySelector('.floating-whatsapp, .wa-float, a[href*="wa.me"]')]), [0, false, 0, true]);
  await t.fill({ '#newsForm input': 'news@example.com' });
  await t.click('#newsForm button');
  await toastSays('Subscribed');
  assert.equal((await db('subscribers')).length, 1);
});

await test('programmes open; gallery filters and full-screen viewer work', async () => {
  await reset();
  await t.load('#programs');
  assert.match(await t.run(() => document.querySelector('[data-id=skill] .img').style.backgroundImage), /prog_women\.jpg/);
  await t.click('[data-id=skill] .btn', 'Know More');
  await has('Women Empowerment & Skills', '.page-hero');
  await t.load('#gallery');
  await t.click('#galTypes .pill', 'Videos');
  await has('2 items', '#galCount');
  await t.click('#galTypes .pill', 'All');
  await t.click('.m-item');
  await has('1/5', '.lb-cap');
  await t.click('.lb-next');
  await has('2/5', '.lb-cap');
  await t.click('.lb-x');
  await gone('.lb');
});

await test('articles: search, open one, share the address', async () => {
  await reset();
  await t.load('#awareness');
  await t.fill({ '#artSearch': 'one earth' });
  await t.until(() => document.querySelectorAll('.art-card').length === 1);
  await t.click('.art-card');
  await has('There is only one Earth', '#detail');
  assert.match(await t.run(() => document.title), /only one Earth/i);
});

await test('awareness videos: every article has one in English and Kannada; it plays, pauses and switches', async () => {
  await reset();
  await t.load('#awareness');
  assert.equal(await t.run(() => [...document.querySelectorAll('.art-card')].filter((c) => c.textContent.includes('🎬')).length), 15);
  assert.equal(await t.run(() => document.querySelectorAll('.art-card').length), 15, 'no article without a video');
  const info = await t.run(() => Object.entries(window.GIGF.awarenessScripts).map(([id, s]) => {
    const seconds = (lines) => lines.reduce((n, l) => n + 2 + Array.from(l[2]).length / 11, 0);   // slow reading pace
    return { id, known: !!window.GIGF.DB.get('articles', id), same: s.en.length === s.kn.length, kn: s.kn.every((l) => /[ಀ-೿]/.test(l[2])), longest: Math.round(Math.max(seconds(s.en), seconds(s.kn))) };
  }));
  assert.equal(info.length, 15);
  info.forEach((x) => assert.ok(x.known && x.same && x.kn && x.longest <= 180, JSON.stringify(x)));
  // recorded voices: whatever is listed must be complete and present
  const sound = await t.run(async () => {
    const G = window.GIGF, bad = [];
    for (const [id, byLang] of Object.entries(G.awarenessAudio)) for (const [lang, files] of Object.entries(byLang)) {
      if (files.length !== G.awarenessScripts[id][lang].length) bad.push(id + ' ' + lang + ' incomplete');
      for (const f of files) { const r = await fetch(f, { method: 'HEAD' }); if (!r.ok) bad.push('missing ' + f); }
    }
    return bad;
  });
  assert.deepEqual(sound, []);
  // every line has something on screen, and each picture, film and drawing really exists
  const missing = await t.run(async () => {
    const G = window.GIGF, bad = [];
    for (const [id, s] of Object.entries(G.awarenessScripts)) {
      const scenes = G.awarenessScenes[id] || [];
      if (scenes.length !== s.en.length) bad.push(id + ' has ' + scenes.length + ' scenes');
      for (const scene of scenes) {
        if (scene.draw) { if (!G.awarenessDrawing(scene)) bad.push('no drawing ' + scene.draw); continue; }
        const r = await fetch(scene.src, { method: 'HEAD' });
        if (!r.ok) bad.push('missing ' + scene.src);
      }
    }
    return bad;
  });
  assert.deepEqual(missing, []);
  await t.motion('reduce');   // pressing Play must still move the picture
  await t.load('#article?a=yoga-for-beginners');
  await t.run(() => { window.speechSynthesis.getVoices = () => []; });
  await t.click('[data-do=play]');
  await t.until(() => { const m = document.querySelector('.av-layer .av-media'); return !!m && m.naturalWidth > 0 && getComputedStyle(m).animationName === 'av-camera'; });
  await t.load('#article?a=our-mission-in-action');
  await t.run(() => { window.speechSynthesis.getVoices = () => []; });
  await t.click('[data-do=play]');
  await t.until(() => { const v = document.querySelector('.av-layer video'); return !!v && !v.paused && v.currentTime > 0.6; }, [], 15000);
  await t.motion('no-preference');
  await t.load('#article?a=only-one-earth');
  await has('Gowri: Namaste!', '.av-caption');
  assert.equal(await t.run(() => document.querySelectorAll('.av-person').length), 2);
  await t.run(() => { window.GIGF.awarenessAudio = {}; });   // the rest checks the fallback for a video without recordings
  await t.run(() => { window.speechSynthesis.getVoices = () => []; });   // a device without a suitable voice
  await t.click('[data-do=play]');
  await t.until(() => document.querySelector('.av').classList.contains('playing') && document.querySelector('.av-side.talking'));
  // the characters act and something moves over the picture
  assert.ok(await t.run(() => [...document.querySelectorAll('.av-side')].every((s) => getComputedStyle(s.querySelector('.av-pose-' + s.dataset.act)).display !== 'none') && document.querySelectorAll('.av-fx i').length >= 5), 'gestures and effects');
  await t.until(() => Number(document.querySelector('.av').dataset.line) >= 1, [], 15000);
  await t.click('[data-do=play]');
  const stopped = await t.run(() => document.querySelector('.av').dataset.line);
  await t.wait(4000);
  assert.equal(await t.run(() => document.querySelector('.av').dataset.line), stopped, 'paused stays paused');
  await t.click('.av-langs [data-lang=kn]');
  await has('ಗೌರಿ: ನಮಸ್ಕಾರ!', '.av-caption');
  await has('ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ', '.av-note');
  if (process.env.SHOTS) { await t.click('[data-do=play]'); await t.wait(700); await t.screenshot(path.join(process.env.SHOTS, 'video.jpg')); await t.size(390, 844, true); await t.load('#article?a=balanced-plate'); await t.screenshot(path.join(process.env.SHOTS, 'video-phone.jpg')); await t.size(1366, 800); }
});

await test('programmes: five new pictures load whole, and each awareness button opens its own article', async () => {
  await reset();
  await t.load('#programs');
  const cards = await t.run(async () => Promise.all([...document.querySelectorAll('#progGrid .prog-card')].map(async (c) => {
    const img = c.querySelector('.img img'); img.loading = 'eager'; await img.decode();
    const a = c.querySelector('.aware-btn');
    return { id: c.dataset.id, src: img.getAttribute('src'), fit: getComputedStyle(img).objectFit, ok: img.naturalWidth > 0, label: a ? a.textContent : '', href: a ? a.getAttribute('href') : '' };
  })));
  const by = Object.fromEntries(cards.map((c) => [c.id, c]));
  for (const [id, file] of [['cow', 'gau_cow_sunrise'], ['health', 'hero_yoga_banner'], ['skill', 'prog_women'], ['lifestyle', 'prog_habits'], ['values', 'prog_human_values']]) assert.ok(by[id].src.includes(file) && by[id].fit === 'contain', id + ' ' + by[id].src);
  assert.equal(cards.length, 9);
  assert.ok(cards.every((c) => c.ok && c.label.includes('Get Awareness About')), JSON.stringify(cards));
  assert.equal(new Set(cards.map((c) => c.href)).size, 9, 'nine different articles');
  for (const slug of ['cow-protection', 'yoga-health', 'women-youth-skills', 'lifestyle-modification', 'human-values', 'tree-plantation', 'community-development', 'sustainable-living', 'couples-wellbeing']) {
    await t.load('#program?p=' + slug);
    const title = await t.run(() => document.querySelector('#detail .aware-btn').textContent);
    await t.click('#detail .aware-btn');
    await t.until(() => location.hash.startsWith('#article') && !!document.querySelector('#detail .art-body'));
    assert.ok(!(await text('#detail')).includes('was not found'), title);
  }
});

await test('awareness: a plain menu link; no Save Environment or health cover; the brochure is separate articles', async () => {
  await reset();
  assert.deepEqual(await t.run(() => { const a = [...document.querySelectorAll('.nav-menu > .nav-item')].find((li) => /Awareness/.test(li.textContent)); return [a.querySelectorAll('.nav-dropdown').length, a.textContent.includes('▾')]; }), [0, false]);
  assert.equal(await t.run(() => document.querySelectorAll('a[href*="environment"]').length), 0);
  await t.click('.nav-menu a', 'Awareness');
  await t.until(() => !!document.querySelector('.art-card'));
  assert.ok(!/eligible|health cover|Govt Schemes|Save Environment campaign/i.test(await text('#main')));
  await t.click('#artCats .pill', 'Environment');
  await t.until(() => document.querySelectorAll('.art-card').length === 6);
  for (const slug of ['only-one-earth', 'air-pollution-health', 'trees-and-clean-air', 'five-ways-to-save-environment', 'environment-our-responsibility', 'air-pollution-strategies']) {
    await t.load('#article?a=' + slug);
    const info = await t.run(async () => { const img = document.querySelector('#detail img.detail-img'); await img.decode(); return { picture: img.getAttribute('src'), heads: document.querySelectorAll('#detail .art-body h3').length, pdf: !!document.querySelector('#detail a[href$=".pdf"]') }; });
    assert.ok(info.picture.startsWith('assets/blog/') && info.heads && info.pdf, slug + ' ' + JSON.stringify(info));
  }
  await t.load('#article?a=know-your-schemes');
  await has('was not found', '#detail');
  await t.load('#environment', 1500);
  await t.until(() => location.hash.startsWith('#awareness'));
});

await test('saved data from before this change gets the new pictures and articles', async () => {
  await reset();
  await t.run(() => {
    const k = Object.keys(localStorage).find((x) => { try { return !!JSON.parse(localStorage.getItem(x)).seedVersion; } catch (e) { return false; } });
    const d = JSON.parse(localStorage.getItem(k)); d.seedVersion = 6;
    d.programs.find((p) => p.id === 'cow').img = 'assets/desi_cow_hd.jpg';
    d.programs.find((p) => p.id === 'tree').img = 'assets/gallery/gallery1.jpg';   // an admin's own choice stays
    d.articles = d.articles.filter((a) => a.id !== 'human-values-awareness').concat({ id: 'know-your-schemes', slug: 'know-your-schemes', status: 'PUBLISHED', category: 'schemes', title: { en: 'old' }, summary: { en: 'old' }, body: ['old'], date: '2026-10-22' });
    localStorage.setItem(k, JSON.stringify(d));
  });
  await t.load('#programs');
  const programs = Object.fromEntries((await db('programs')).map((p) => [p.id, p.img]));
  assert.equal(programs.cow, 'assets/gau_cow_sunrise.jpg');
  assert.equal(programs.tree, 'assets/gallery/gallery1.jpg');
  const ids = (await db('articles')).map((a) => a.id);
  assert.ok(ids.includes('human-values-awareness') && !ids.includes('know-your-schemes'));
});

await test('settings: light, dark and device theme, text size, readability and animations are kept', async () => {
  await reset();
  const bright = () => t.run(() => [...document.querySelectorAll('body, .card, .main-header, input:not([type=checkbox]):not([type=radio]), select, textarea')].filter((e) => e.offsetParent !== null && getComputedStyle(e).backgroundColor === 'rgb(255, 255, 255)').map((e) => e.tagName + '.' + e.className).slice(0, 5));
  for (const p of ['contact', 'donate', 'volunteer', 'settings']) { await t.load('#' + p); assert.deepEqual(await bright(), [], 'white panels on ' + p); }
  const state = () => t.run(() => { const r = document.documentElement; return { theme: r.getAttribute('data-theme'), size: getComputedStyle(r).fontSize, easy: r.getAttribute('data-readable'), still: r.classList.contains('no-motion') }; });
  await t.click('.settings-btn');
  await t.until(() => !!document.querySelector('#settingsBox [data-theme-set]'));
  assert.equal(await t.run(() => document.querySelectorAll('#setNotices, #setLogout').length), 0, 'visitors get no logout or notification choices');
  await t.click('#settingsBox [data-theme-set=dark]');
  await t.click('#settingsBox [data-font=larger]');
  await t.click('#settingsBox [data-readable=on]');
  await t.click('#settingsBox [data-motion=off]');
  assert.deepEqual(await state(), { theme: 'dark', size: '20px', easy: 'on', still: true });
  await t.load('#programs');
  assert.deepEqual(await state(), { theme: 'dark', size: '20px', easy: 'on', still: true }, 'kept after a new page');
  await t.load('#settings');
  await t.click('#settingsBox [data-theme-set=system]');
  const device = await t.run(() => matchMedia('(prefers-color-scheme: dark)').matches);
  assert.equal((await state()).theme, device ? 'dark' : null);
  await t.click('#settingsBox [data-theme-set=light]');
  await t.click('#settingsBox [data-font=""]');
  await t.click('#settingsBox [data-readable=off]');
  await t.click('#settingsBox [data-motion=on]');
  assert.deepEqual(await state(), { theme: null, size: '16px', easy: null, still: false });
  await t.click('#settingsBox [data-set-lang=kn]');
  await t.wait(1500);
  await has('ದೇಣಿಗೆ', '.nav-menu');
  await t.run(() => localStorage.removeItem('gigf_lang'));
});

await test('settings: account and logout for a signed-in person; private pages are closed afterwards', async () => {
  await reset(); await newDonor('s@example.com');
  await t.load('#settings');
  await has('s@example.com', '#setAccount');
  await t.click('#settingsBox [data-bell=off]');
  assert.equal(await t.run(() => getComputedStyle(document.querySelector('.bell-wrap')).display), 'none');
  await t.click('#settingsBox [data-bell=on]');
  await t.click('#setLogout');
  await t.until(() => !!window.GIGF && !window.GIGF.Auth.current() && !!document.querySelector('#heroCarousel'));
  await t.load('#dashboard', 1500);
  await t.until(() => location.hash.startsWith('#login'));
  await t.load('#settings');
  assert.equal(await t.run(() => document.querySelectorAll('#setLogout').length), 0);
});

await test('chat assistant: built-in answers and a handover to the team', async () => {
  await reset();
  await t.click('#chatLauncher');
  await t.click('.chip-btn[class="chip-btn"]', 'How to donate');
  await has('Donate by UPI from the Donate page', '#chatMessages');
  await t.click('.chip-admin');
  await t.fill({ '.chat-form [name=name]': 'Visitor', '.chat-form [name=contact]': 'z@example.com', '.chat-form [name=msg]': 'Please call me' });
  await t.click('.chat-form button');
  await has('created', '#chatMessages');
  assert.equal((await db('tickets'))[0].category, 'CHAT_ESCALATION');
});

await test('Kannada: menus, banner and the UPI box change language', async () => {
  await reset();
  await t.click('.lang-switch .lang-btn', 'ಕನ್ನಡ');
  await t.wait(1500);
  await has('ದೇಣಿಗೆ', '.nav-menu');
  await has('ಗ್ರೀನ್ ಇಂಡಿಯಾ', '#heroCarousel');
  await t.load('#donate');
  await has('ನೀವು ಒಂದು ಸದುದ್ದೇಶಕ್ಕೆ ದೇಣಿಗೆ ನೀಡುತ್ತಿದ್ದೀರಿ', '.cause h3');
  await t.run(() => localStorage.removeItem('gigf_lang'));
});

await test('phone: menu drawer opens, navigates and closes', async () => {
  await t.size(390, 844, true);
  await reset();
  await t.click('#mobileMenuBtn');
  await t.until(() => document.querySelector('#mobileNavDrawer.open'));
  await t.click('#mobileNavDrawer a', 'Contact');
  await has('Helpline', '#main');
  await t.until(() => !document.querySelector('#mobileNavDrawer.open'));
  await t.size(1366, 800);
});

console.log('\nAdmin portal');

await test('every admin screen opens, with sample data', async () => {
  await reset(); await asAdmin('settings');
  await t.click('.admin-main button', 'Load sample data');
  for (const s of ['dash', 'outbox', 'issues', 'donations', 'volunteers', 'events', 'news', 'articles', 'programs', 'gallery', 'look', 'users', 'audit', 'settings']) {
    await openSection(s);
    assert.ok((await text('.admin-main')).length > 30, s);
  }
  await t.click('.admin-main button', 'Remove sample data');
  assert.equal((await db('donations')).length, 0);
});

await test('admin: history of a payment, and the receipt stamp appears on the specimen', async () => {
  await reset(); await newDonor('h@example.com');
  await donate('444455556666');
  await asAdmin('donations');
  await t.click('.admin-main button', 'To verify (1)');
  await bankCheck('444455556666', 500);
  await toastSays('Verified');
  await t.click('.admin-main button', '📒 All');
  await t.fill({ '#dq': '444455556666' });
  await rowButton('h@example.com', '🕘');
  await has('UPI_VERIFIED', '.gd');
  await t.click('.btn-close-modal');
  await t.click('.admin-main button', 'Receipt stamp');
  await has('None yet', '.gd');
  // a plain red square stands in for a stamp in this test only
  const stamp = path.join(files, 'stamp.png');
  const made = await t.run(() => { const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#d00'; g.fillRect(0, 0, 200, 200); return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync(stamp, Buffer.from(made, 'base64'));
  await t.setFile('[data-file=receiptStamp]', [stamp]);
  await t.until(() => !!document.querySelector('[data-part=receiptStamp] img'));
  await t.click('#rsSample');
  await t.until(() => !!document.querySelector('.gd-sample') && document.querySelector('.gd-sample').naturalWidth === 1240);
  const red = await t.run(async () => { const img = document.querySelector('.gd-sample'); await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const p = g.getImageData(1010, 1474, 1, 1).data; return p[0] > 150 && p[1] < 90 && p[2] < 90; });
  assert.ok(red, 'the stamp is drawn on the receipt');
});

await test('admin records a cash gift, filters, exports and sends the receipt', async () => {
  await reset(); await asAdmin('donations');
  await t.click('.admin-main button', 'Record offline gift');
  await t.click('#oForm button:not([type=button])');
  await t.fill({ '#oForm [name=donorName]': 'Cash Giver', '#oForm [name=amount]': '750', '#oForm [name=donorPhone]': '9000000001' });
  await t.click('#oForm button:not([type=button])');
  await gone('.modal-box');
  await has('Cash Giver', '.admin-main');
  await t.fill({ '#dq': 'nobody' });
  await has('Nothing here yet', '.admin-main');
  await t.fill({ '#dq': 'cash' });
  await t.click('.admin-main button', 'Export Excel');
  await t.wait(600);
  assert.ok(t.downloads.includes('donations.csv'));
  assert.match(fs.readFileSync(path.join(t.downloadDir, 'donations.csv'), 'utf8'), /Cash Giver/);
  await rowButton('Cash Giver', 'Send');
  await has('The PDF has been downloaded', '.modal-box');
  await t.click('.btn-close-modal');
  await t.click('.admin-main button', 'Reports');
  await has('By payment method', '.admin-main');
});

await test('admin approves and rejects volunteers; certificate; manual add', async () => {
  await reset(); await newDonor('w@example.com');
  await t.load('#volunteer');
  await t.fill({ '#volForm [name=city]': 'Hebbal' });
  await t.setFile('#vFile', [PNG]);
  await t.click('#volForm button[type=submit]');
  await has('GIGF-VOL-', '#volStatus');
  await asAdmin('volunteers');
  await rowButton('Test Donor', 'Approve');
  await rowButton('Test Donor', '👤 Open');
  await t.fill({ '#vNewTask': 'Bring gloves' });
  await t.click('#vAddTask');
  await t.click('#vAddDay');
  await t.click('#vForm2 button:not([type=button])');
  await gone('.modal-box');
  await rowButton('Test Donor', '🏅');
  await t.wait(1200);
  assert.ok(t.downloads.some((f) => /^Certificate-/.test(f)), 'certificate downloaded');
  await t.click('.admin-main button', 'Add volunteer');
  await t.fill({ '#vForm2 [name=name]': 'Kavya Rao', '#vForm2 [name=phone]': '9876511111', '#vForm2 [name=status]': 'PENDING' });
  await t.click('#vForm2 button:not([type=button])');
  t.dialogs.prompt = 'Not in our area';
  await rowButton('Kavya Rao', 'Reject');
  await has('REJECTED', '.admin-main');
  await logout(); await login('w@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
  await t.load('#dashboard/volunteer');
  await has('Bring gloves', '#dashBody');
  await has('APPROVED', '#dashBody');
  await t.click('#dashBody button', 'Mark done');
  await has('Done', '#dashBody');
});

await test('admin creates an event; visitors see it; attendance; delete', async () => {
  await reset(); await asAdmin('events');
  await t.click('.admin-main button', 'New event');
  await t.fill({ '#edForm [name="title.en"]': 'Lake Cleaning Day', '#edForm [name="desc.en"]': 'Bring gloves.', '#edForm [name=location]': 'Hebbal Lake', '#edForm [name=date]': '2027-02-14' });
  await t.click('#edForm button:not([type=button])');
  await has('Lake Cleaning Day', '.admin-main');
  await logout();
  await t.load('#events');
  await has('Lake Cleaning Day', '#evBody');
  await newDonor('ev@example.com');
  await t.load('#events');
  await t.run(() => [...document.querySelectorAll('.ev-card')].find((c) => c.textContent.includes('Lake Cleaning')).querySelector('[data-reg]').click());
  await t.click('#regForm button:not([type=button])');
  await toastSays('Registered');
  await asAdmin('events');
  await rowButton('Lake Cleaning Day', 'Attendance');
  await t.click('[data-att]');
  assert.equal((await db('registrations'))[0].attended, true);
  await t.click('.btn-close-modal');
  await rowButton('Lake Cleaning Day', '🗑️');
  assert.ok(!(await text('.admin-main')).includes('Lake Cleaning Day'));
});

await test('admin: AI poster intake says plainly when the AI is not available', async () => {
  await reset(); await asAdmin('events');
  await t.click('.admin-main button', 'Create from poster');
  await t.fill({ '#aiText': 'Tree walk on 1 January at Lalbagh at 10am' });
  await t.run(() => { window.realFetch = window.fetch; window.fetch = async () => new Response('{"error":"x"}', { status: 503 }); });
  await t.click('#aiRead');
  await has('AI is not configured', '#aiOut');
  await t.run(() => {
    window.fetch = async () => new Response(JSON.stringify({ draft: { title: 'Tree Walk', date: '2027-01-01', time: '10:00', location: 'Lalbagh', program: 'tree', description: 'A walk.' }, confidence: 0.9, provider: 'test', model: 'fake' }), { status: 200 });
  });
  await t.click('#aiRead');
  await has('90%', '#aiOut');
  await t.click('#aiForm [data-mode=draft]');
  await toastSays('draft');
  await has('not public', '.admin-main');
  await t.run(() => { window.fetch = window.realFetch; });
});

await test('admin edits programmes and publishes news and articles', async () => {
  await reset(); await asAdmin('programs');
  await t.click('.admin-main button', 'New programme');
  await t.click('#pgForm button:not([type=button])');
  await toastSays('highlighted');
  await t.fill({ '#pgForm [name=title]': 'Computer Classes', '#pgForm [name=desc]': 'Free weekend computer classes.', '#pgForm [name=initiatives]': 'Typing\nOnline forms', '#pgForm [name=impact]': '40 | students' });
  await t.setFile('#pgCover', [PNG]);
  await t.click('#pgForm button:not([type=button])');
  await toastSays('Programme saved');
  await openSection('news');
  await t.click('.admin-main button', 'New update');
  await t.fill({ '#edForm [name="title.en"]': 'We planted 100 trees', '#edForm [name="summary.en"]': 'A good day.', '#edForm [name=status]': 'PUBLISHED' });
  await t.click('#edForm button:not([type=button])');
  await openSection('articles');
  await t.click('.admin-main button', 'New article');
  await t.fill({ '#aForm [name=title]': 'Composting at home', '#aForm [name=summary]': 'Turn waste into soil.', '#aForm [name=body]': 'Start with a small bin and dry leaves.\n\n## Steps\n- Collect\n- Turn', '#aForm [name=status]': 'PUBLISHED' });
  await t.click('#aPrevBtn');
  await has('Steps', '#aPrev');
  await t.click('#aForm button:not([type=button])');
  await toastSays('Published');
  await logout();
  await t.load('#programs');
  await has('Computer Classes', '#progGrid');
  await t.load('#article?a=composting-at-home');
  await has('Collect', '.art-body');
  await t.load('#home');
  await has('Computer Classes', '#pillars');
});

await test('admin uploads and deletes gallery photos', async () => {
  await reset(); await asAdmin('gallery');
  const count = () => t.run(() => document.querySelectorAll('.gal-item').length);
  const before = await count();
  await t.setFile('#galUp', [PNG]);
  await toastSays('1 added');
  assert.equal(await count(), before + 1);
  await t.click('.gal-item input[type=checkbox]');
  await has('1 selected', '#galBulk');
  await t.click('#galBulk button', 'Delete selected');
  await t.until((n) => document.querySelectorAll('.gal-item').length === n, [before]);
});

await test('admin: 80G, UPI ID and festival look reach the site', async () => {
  await reset(); await asAdmin();
  await openSection('settings');
  await t.fill({ '#setForm [name=reg80G]': 'TEST-80G-123', '#setForm [name=impact]': '500 | saplings' });
  await t.click('#setForm button:not([type=button])');
  await toastSays('Settings saved');
  await t.fill({ '#upiForm [name=id]': 'not-an-id' });
  await t.click('#upiForm button:not([type=button])');
  await toastSays('does not look like');
  await t.fill({ '#upiForm [name=id]': 'foundation@testbank' });
  await t.click('#upiForm button:not([type=button])');
  await toastSays('Saved on this computer');
  await openSection('look');
  await t.fill({ '#lookPreset': 'diwali' });
  await t.click('#lookForm button:not([type=button])');
  await toastSays('Saved on this computer');
  await logout();
  await t.load('#home');
  await has('Happy Deepavali', '.look-greeting');
  await has('saplings', '#impact');
  await has('TEST-80G-123', '.site-footer');
  await t.load('#donate');
  await has('foundation@testbank', '#donateRoot');
});

await test('admin answers a message and the visitor sees the reply; users and audit', async () => {
  await reset(); await newDonor('m@example.com');
  await t.load('#dashboard/support');
  await t.fill({ '#supForm [name=subject]': 'Visit', '#supForm [name=message]': 'Can I visit the goshala?' });
  await t.click('#supForm button[type=submit]');
  await asAdmin('issues');
  await rowButton('Visit', 'Open');
  await t.fill({ '#tkForm [name=reply]': 'Yes, on Sundays.', '#tkForm [name=st]': 'RESOLVED' });
  await t.click('#tkForm button:not([type=button])');
  await toastSays('Ticket updated');
  await openSection('outbox');
  await t.until(() => document.querySelector('.admin-main').textContent.includes('Yes, on Sundays'));   // inside a closed "Read the message"
  await openSection('users');
  t.dialogs.prompt = 'VOLUNTEER';
  await rowButton('m@example.com', 'Change role');
  await has('VOLUNTEER', '.admin-main');
  await openSection('audit');
  await has('ROLE_CHANGE', '.admin-main');
  await logout(); await login('m@example.com');
  await t.until(() => location.hash.startsWith('#dashboard'));
  await t.load('#dashboard/support');
  await has('Yes, on Sundays', '#dashBody');
});

await t.close();

/* ---------- the real admin's e-mailed-code screen (the database is faked: no real sign-in happens) ---------- */
t = await launch({ base: BASE, init: "window.GIGF = { cloud: { pull: async () => {}, adminState: async () => 'code', gate(box) { box.innerHTML = '<p>CODE SCREEN</p><button id=\"bad\">Confirm</button>'; box.querySelector('#bad').onclick = () => window.GIGF.toast('That did not work: wrong code', '!'); } } };" });
await t.size(1366, 800);
await test('admin code screen shows its error messages', async () => {
  await t.load('admin.html', 800).catch(() => {});
  await has('CODE SCREEN');
  await t.wait(500);
  await t.click('#bad');
  await toastSays('That did not work');
  assert.equal(await t.run(() => !!document.querySelector('.admin-shell')), false);
});
await t.close();

/* ---------- as a public visitor (not "localhost"): the demo warnings must be there ---------- */
console.log('\nAs a public visitor');
t = await launch({ base: BASE, publicHost: 'gigf.test' });
await t.size(1366, 800);
await test('before the UPI ID is saved a public visitor is told not to pay, and sees no QR', async () => {
  await reset();
  await t.load('#donate');
  await has('is not open yet. Please do not send money.', '#donClosed');
  assert.equal(await t.run(() => document.querySelector('#dSubmit').disabled && !document.querySelector('#upiQr') && !document.body.innerText.includes('dummy.gigf')), true);
  await login('admin@gigf.demo', 'Admin@12345');
  await has('Incorrect email or password', '#loginMsg');
});
await test('a public visitor\'s payment is never recorded only inside their own browser', async () => {
  await reset(); await newDonor('p@example.com');
  await t.run(() => window.GIGF.DB.saveSettings({ upi: { id: 'foundation@testbank', name: 'Test Foundation', qr: '' } }));
  await toPayment(500);
  await t.fill({ '#upiUtr': '123123123123' });
  await t.click('#upiDone');
  await toastSays('Do not pay again');
  assert.equal((await db('donations')).length, 0);
  assert.equal(await t.run(() => document.querySelector('#donStatus').hidden), true, 'no status and no success');
});
await t.close();

await new Promise((r) => server.httpServer.close(r));
fs.rmSync(files, { recursive: true, force: true });
const failed = results.filter((r) => !r[0]).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
