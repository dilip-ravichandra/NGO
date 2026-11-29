/**
 * Admin portal: checking a UPI payment against the bank statement, its history, and the receipt logo / stamp / signature.
 * Shared by the plain admin page and the React one. The database refuses all of this to anyone who is not an administrator.
 */
(function () {
  const G = window.GIGF;
  const esc = (s) => G.esc(s);

  /** the same popup look as the rest of the site */
  function popup(title, html) {
    const back = document.createElement('div'); back.className = 'modal-backdrop show gd';
    back.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><div class="modal-header"><div class="modal-title">${esc(title)}</div><button type="button" class="btn-close-modal" aria-label="Close">×</button></div><div class="modal-body">${html}</div></div>`;
    const key = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { back.remove(); document.removeEventListener('keydown', key); };
    back.querySelector('.btn-close-modal').addEventListener('click', close);
    document.addEventListener('keydown', key);
    document.body.appendChild(back);
    back.close = close;
    return back;
  }
  const fact = (label, value, copy) => `<div><dt>${label}</dt><dd>${esc(value || '—')}${copy && value ? G.copyBtn(value) : ''}</dd></div>`;

  /** find the money in the bank statement, type what arrived, then approve or reject */
  function verify(id, done) {
    const d = G.DB.get('donations', id);
    if (!d || d.status !== 'PENDING') return G.toast('This payment is no longer waiting.', 'ℹ️');
    const box = popup('Check this payment against the bank statement', `
      <dl class="status-facts">${fact('Donor', d.donorName)}${fact('Mobile', d.donorPhone)}${fact('Donor says they paid', G.inr(d.claimedAmount || d.amount))}${fact('UPI transaction ID (UTR)', d.utr, true)}${fact('Donation reference', d.reference, true)}${fact('Reported on', new Date(d.createdAt).toLocaleString('en-IN'))}</dl>
      ${d.message ? `<p class="note" style="margin:10px 0">Message from donor: ${esc(d.message)}</p>` : ''}
      <p style="font-size:.86rem;margin:10px 0">Open the Foundation's bank statement and find this UTR. A screenshot or message from the donor is <b>not</b> proof.</p>
      <div class="field"><label for="vAmount">Amount received, as the bank statement shows it (₹)</label><input id="vAmount" type="number" min="1" step="0.01" autocomplete="off"><span class="err">Type the amount from the statement</span></div>
      <label class="gd-check"><input type="checkbox" id="vSeen"> I have seen this UTR in the bank statement</label>
      <p class="note" id="vDiffers" hidden></p>
      <button type="button" class="btn btn-primary" id="vApprove">✔ Approve and issue receipt</button>
      <div class="gd-reject"><div class="field"><label for="vReason">Or reject, with a reason the donor will see</label><select id="vReason"><option>The payment was not found in our bank account.</option><option>The transaction ID does not match.</option><option>This transaction was already counted.</option><option>The payment was reversed by the bank.</option></select></div>
      <button type="button" class="btn btn-ghost" id="vReject">✖ Reject</button></div>`);
    const q = (s) => box.querySelector(s), amount = q('#vAmount');
    let confirmed = 0, busy = false;
    amount.addEventListener('input', () => { confirmed = 0; q('#vDiffers').hidden = true; });

    async function decide(ok) {
      if (busy) return;
      const value = Math.round(Number(amount.value) * 100) / 100, claimed = d.claimedAmount || d.amount;
      if (ok) {
        amount.closest('.field').classList.toggle('bad', !(value > 0));
        if (!(value > 0)) return;
        if (!q('#vSeen').checked) return G.toast('Tick the box once you have seen the UTR in the statement.', '⚠️');
        if (value !== claimed && confirmed !== value) {
          confirmed = value;
          q('#vDiffers').hidden = false;
          q('#vDiffers').textContent = `The donor said ${G.inr(claimed)} but you typed ${G.inr(value)}. The receipt will be for ${G.inr(value)}. Press Approve again if that is right.`;
          return;
        }
      }
      busy = true;
      try {
        let record;
        if (d.cloud) record = await G.cloud.verifyDonation(id, ok, value, q('#vReason').value);
        else {
          G.DB.update('donations', id, ok ? { status: 'CAPTURED', claimedAmount: claimed, amount: value, paymentId: 'UTR ' + d.utr, verifiedAt: new Date().toISOString() } : { status: 'FAILED', rejectReason: q('#vReason').value });
          if (ok) G.Donations.issueReceipt(id);
          record = G.DB.get('donations', id);
        }
        G.audit(ok ? 'UPI_VERIFIED' : 'UPI_REJECTED', 'donation', id, G.inr(record.amount) + ' · UTR ' + record.utr);
        box.close();
        G.toast(ok ? 'Verified. Receipt ' + record.receiptNo + ' issued.' : 'Rejected. No receipt was issued.', ok ? '✅' : 'ℹ️');
        // create and store the receipt file now, so the e-mail can carry it
        if (ok && record.cloud) await G.receipt.file(record).catch((e) => G.toast('Verified, but the receipt file was not stored yet: ' + e.message + ' Press PDF to try again.', '⚠️'));
        if (done) done(record);
      } catch (e) { busy = false; G.toast('Not saved: ' + e.message, '⚠️'); }
    }
    q('#vApprove').addEventListener('click', () => decide(true));
    q('#vReject').addEventListener('click', () => decide(false));
    amount.focus();
  }

  async function history(id) {
    const d = G.DB.get('donations', id); if (!d) return;
    const box = popup('History of this donation', '<p>Loading…</p>'), body = box.querySelector('.modal-body');
    let rows;
    try {
      rows = d.cloud ? (await G.cloud.donationEvents(id)).map((e) => [e.at, (e.old_status ? e.old_status + ' → ' : '') + e.new_status, G.inr(e.amount) + (e.note ? ' · ' + e.note : '')])
        : G.DB.all('audit').filter((a) => a.entityId === id).slice().reverse().map((a) => [a.at, a.action, a.meta]);
    } catch (e) { body.innerHTML = `<p>Could not load the history: ${esc(e.message)}</p>`; return; }
    body.innerHTML = rows.length ? `<table class="gd-table"><tr><th>When</th><th>Change</th><th>Details</th></tr>${rows.map((r) => `<tr><td>${esc(new Date(r[0]).toLocaleString('en-IN'))}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>` : '<p>No changes recorded.</p>';
  }

  /* ---------- logo, stamp and signature printed on receipts ---------- */
  const PARTS = [['receiptLogo', "Foundation's logo", 'Leave empty to use the website emblem.'], ['receiptStamp', "Foundation's official stamp", 'A PNG with a clear background looks best.'], ['receiptSignature', 'Authorised signature (optional)', 'Only with the written approval of the person who signs. Leave empty otherwise.']];
  /** keeps proportions and transparency; at most 600 pixels */
  function shrink(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) return reject(new Error('Please choose a PNG, JPG or WebP picture under 5 MB.'));
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        let max = 600, out = '';
        do {
          const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/png'); max = Math.round(max * 0.8);
        } while (out.length > 350000 && max > 150);
        URL.revokeObjectURL(url); resolve(out);
      };
      img.onerror = () => reject(new Error('Could not read that picture.'));
      img.src = url;
    });
  }
  async function setup() {
    const real = !!(G.cloud && G.cloud.canWrite());
    const box = popup('Receipt logo, stamp and signature', '<p>Loading…</p>'), body = box.querySelector('.modal-body');
    let now;
    try { now = real ? await G.cloud.privateSettings() : G.DB.settings().receipt || {}; } catch (e) { body.innerHTML = `<p>Could not load: ${esc(e.message)}</p>`; return; }
    const change = {};
    body.innerHTML = `<p style="font-size:.86rem">${real ? 'Stored privately: only administrators can read these pictures. They appear on receipts issued from now on; receipts already issued stay as they are.' : '<b>Practice mode:</b> kept on this computer only.'}</p>
      ${PARTS.map(([key, label, hint]) => `<div class="field" data-part="${key}"><label>${label}</label><input type="file" accept="image/png,image/jpeg,image/webp" data-file="${key}"><small class="hint">${hint}</small><div class="gd-preview"></div></div>`).join('')}
      <div class="field"><label for="signatoryName">Name of the authorised signatory (optional)</label><input id="signatoryName" maxlength="80"></div>
      <div class="gd-row"><button type="button" class="btn btn-primary" id="rsSave">Save</button><button type="button" class="btn btn-ghost" id="rsSample">See a specimen receipt</button></div><div id="rsOut"></div>`;
    const q = (s) => body.querySelector(s);
    q('#signatoryName').value = now.signatoryName || '';
    const preview = (key) => {
      const v = key in change ? change[key] : now[key], box2 = q(`[data-part="${key}"] .gd-preview`);
      box2.innerHTML = '';
      if (!/^data:image\//.test(v || '')) { box2.textContent = 'None yet.'; return; }
      const img = new Image(); img.src = v; img.alt = '';
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-ghost btn-sm'; remove.textContent = 'Remove';
      remove.addEventListener('click', () => { change[key] = ''; preview(key); });
      box2.append(img, remove);
    };
    PARTS.forEach(([key]) => {
      preview(key);
      q(`[data-file="${key}"]`).addEventListener('change', async (e) => { if (!e.target.files[0]) return; try { change[key] = await shrink(e.target.files[0]); preview(key); } catch (err) { G.toast(err.message, '⚠️'); } });
    });
    async function save() {
      const next = Object.assign({}, change, { signatoryName: q('#signatoryName').value.trim() });
      if (real) await G.cloud.patchPrivate(next); else G.DB.saveSettings({ receipt: Object.assign({}, G.DB.settings().receipt, next) });
      Object.assign(now, next);
      G.audit('RECEIPT_SETUP', 'settings', '', Object.keys(next).join(', '));
    }
    q('#rsSave').addEventListener('click', () => save().then(() => G.toast('Saved', '✅'), (e) => G.toast('Not saved: ' + e.message, '⚠️')));
    q('#rsSample').addEventListener('click', async () => {
      try {
        await save();
        const canvas = await G.receipt.draw({ receiptNo: 'SPECIMEN', createdAt: new Date().toISOString(), donorName: 'Sample Donor', donorEmail: 'donor@example.org', donorPhone: '9000000000', amount: 1000, reference: 'GIGFSAMPLE2345', utr: '000000000000', method: 'UPI', source: 'UPI_DIRECT', status: 'SPECIMEN' });
        const img = new Image(); img.className = 'gd-sample'; img.alt = 'Specimen receipt'; img.src = canvas.toDataURL('image/jpeg', 0.85);
        q('#rsOut').replaceChildren(img);
      } catch (e) { G.toast('Could not draw the specimen: ' + e.message, '⚠️'); }
    });
  }

  G.donAdmin = { verify, history, setup };
})();
