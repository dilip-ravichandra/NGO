/**
 * Donation receipts (shared by the plain site and the React site). Loaded after data.js and cloud.js.
 *
 * Real receipt: only for a donation the database marks CAPTURED. The administrator's browser draws it from the database row,
 * with the Foundation's logo, stamp and signature (which only an administrator can read), and stores that one PDF privately.
 * The donor downloads that same file. Anything that exists only in this browser is stamped SPECIMEN.
 */
(function () {
  const G = window.GIGF;
  const W = 1240, H = 1754, DARK = '#0f4d2a', GREEN = '#156637';
  const FONT = 'Arial, "Noto Sans Kannada", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Malayalam", sans-serif';
  const PICTURE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

  /* ---------- words ---------- */
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
  const three = (n) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + two(n % 100);
  /** Indian numbering: crore, lakh, thousand */
  function words(n) {
    n = Math.floor(n);
    if (!n) return 'Zero';
    const part = (v, name) => (v ? (v > 99 ? words(v) : two(v)) + ' ' + name + ' ' : '');
    return (part(Math.floor(n / 1e7), 'Crore') + part(Math.floor(n / 1e5) % 100, 'Lakh') + part(Math.floor(n / 1000) % 100, 'Thousand') + three(n % 1000)).replace(/\s+/g, ' ').trim();
  }
  const amountInWords = (n) => { const paise = Math.round((n - Math.floor(n)) * 100); return 'Rupees ' + words(n) + (paise ? ' and ' + two(paise) + ' Paise' : '') + ' Only'; };

  /* ---------- drawing ---------- */
  const load = (src) => new Promise((resolve) => { if (!src) return resolve(null); const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = src; });
  /** fits a picture into a box without distorting it */
  function place(g, img, x, y, w, h, alignRight) {
    const s = Math.min(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s;
    g.drawImage(img, alignRight ? x + w - dw : x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  /** wrapped text; returns the y below it */
  function text(g, value, x, y, o) {
    o = o || {};
    const size = o.size || 24;
    g.font = `${o.bold ? 'bold ' : ''}${size}px ${FONT}`; g.fillStyle = o.color || '#1f2937'; g.textAlign = o.align || 'left'; g.textBaseline = 'top';
    const max = o.max || 900;
    let line = '';
    const put = () => { g.fillText(line, x, y); y += size * 1.38; };
    String(value == null ? '' : value).split(/\s+/).forEach((word) => {
      while (g.measureText(word).width > max && word.length > 1) {   // a very long word (an e-mail address) is broken
        let cut = word.length - 1; while (cut > 1 && g.measureText(word.slice(0, cut)).width > max) cut--;
        if (line) { put(); line = ''; }
        line = word.slice(0, cut); put(); line = ''; word = word.slice(cut);
      }
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width > max) { put(); line = word; } else line = next;
    });
    put();
    return y;
  }

  /** stamp, signature and logo chosen by the administrator. Donors cannot read the real ones; their copy is the stored PDF. */
  async function assets() {
    let a = {};
    if (G.cloud && G.cloud.canWrite()) a = (await G.cloud.privateSettings()) || {};
    else a = G.DB.settings().receipt || {};
    const pick = (v) => (PICTURE.test(v || '') ? v : '');
    return { logo: pick(a.receiptLogo), stamp: pick(a.receiptStamp), signature: pick(a.receiptSignature), signatory: String(a.signatoryName || '').slice(0, 80) };
  }

  /** is this a donation the Foundation's database has confirmed? */
  const official = (d) => !!(d.cloud && d.status === 'CAPTURED' && d.receiptNo);

  async function draw(d) {
    const o = G.ORG, s = G.DB.settings(), a = await assets();
    const [logo, stamp, signature] = await Promise.all([load(a.logo || 'assets/logo-emblem-512.png?v=2'), load(a.stamp), load(a.signature)]);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.strokeStyle = GREEN; g.lineWidth = 6; g.strokeRect(34, 34, W - 68, H - 68);
    g.lineWidth = 1.5; g.strokeRect(48, 48, W - 96, H - 96);

    // header: logo and identity on the left, title on the right
    if (logo) place(g, logo, 80, 80, 150, 150);
    let y = text(g, o.name, 252, 86, { size: 32, bold: true, color: DARK, max: 470 });
    y = text(g, o.address, 252, y + 4, { size: 18, color: '#4b5563', max: 470 });
    y = text(g, o.email, 252, y + 2, { size: 18, color: '#4b5563', max: 470 });
    y = text(g, 'Phone: ' + o.phones.map((p) => p.display).join(', '), 252, y + 2, { size: 18, color: '#4b5563', max: 470 });
    let ry = text(g, 'Gokul Green India', W - 80, 96, { size: 34, bold: true, color: DARK, align: 'right', max: 400 });
    ry = text(g, 'DONATION RECEIPT', W - 80, ry + 6, { size: 38, bold: true, color: GREEN, align: 'right', max: 460 });
    y = Math.max(y, ry, 240) + 18;
    g.fillStyle = GREEN; g.fillRect(80, y, W - 160, 5);
    g.fillStyle = '#ea580c'; g.fillRect(80, y + 7, W - 160, 2);

    // number and date
    y += 30;
    g.fillStyle = '#eaf6ee'; g.fillRect(80, y, W - 160, 96);
    text(g, 'RECEIPT NUMBER', 104, y + 14, { size: 18, color: '#4b5563' });
    text(g, d.receiptNo, 104, y + 44, { size: 32, bold: true, color: DARK });
    text(g, 'DATE', W - 104, y + 14, { size: 18, color: '#4b5563', align: 'right' });
    text(g, new Date(d.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }), W - 104, y + 44, { size: 32, bold: true, color: DARK, align: 'right' });
    y += 122;

    const upi = G.upi && G.upi.details ? G.upi.details() : null;
    const offline = d.source === 'OFFLINE';
    const rows = [
      ['Received from', d.donorName],
      ['Email', d.donorEmail || '—'],
      ['Mobile number', d.donorPhone || '—'],
      d.donorPan ? ['PAN', d.donorPan] : null,
      ['Amount (INR)', G.inr(d.amount), { size: 34, bold: true, color: DARK }],
      ['Amount in words', amountInWords(d.amount)],
      ['Purpose', d.program && d.program !== 'Foundation mission' ? d.program : "The Foundation's initiatives, programmes and charitable activities"],
      ['Donation reference', d.reference || '—'],
      d.utr ? ['UPI transaction ID (UTR)', d.utr] : null,
      ['Payment method', d.method || '—'],
      offline && d.note ? ['Note', d.note] : null,
      ['Verification status', !official(d) ? 'Not verified by the Foundation (specimen)' : offline ? 'Received and recorded by the Foundation' : "Verified against the Foundation's bank records"],
      ["Foundation's UPI / bank", upi && !upi.dummy ? upi.name + ' · ' + upi.id : o.banking]
    ].filter(Boolean);
    const top = y;
    rows.forEach((row, i) => {
      const style = row[2] || {};
      g.fillStyle = i % 2 ? '#fff' : '#f9fafb';
      const lineStart = y;
      // measure first, then paint the band behind the text
      const probe = document.createElement('canvas').getContext('2d');
      const end = Math.max(text(probe, row[1], 0, lineStart + 15, Object.assign({ max: 690 }, style)), lineStart + 62);
      g.fillRect(80, lineStart, W - 160, end - lineStart);
      text(g, row[0], 104, lineStart + 16, { size: 22, bold: true, color: '#374151', max: 300 });
      text(g, row[1], 430, lineStart + 15, Object.assign({ max: 690 }, style));
      g.strokeStyle = '#d1d5db'; g.lineWidth = 1; g.beginPath(); g.moveTo(80, end); g.lineTo(W - 80, end); g.stroke();
      y = end;
    });
    g.strokeStyle = '#9ca3af'; g.lineWidth = 1.5; g.strokeRect(80, top, W - 160, y - top);

    // foot: thanks on the left, stamp and signatory on the right
    const footTop = Math.max(y + 36, H - 400);
    let fy = text(g, 'Thank you for your kindness! Your contribution makes a difference.', 80, footTop, { size: 25, bold: true, color: DARK, max: 620 });
    fy = text(g, s.reg80G || s.reg12A ? [s.reg80G ? 'Section 80G: ' + s.reg80G : '', s.reg12A ? 'Section 12A: ' + s.reg12A : ''].filter(Boolean).join('.  ') : 'This receipt is not a tax-exemption certificate.', 80, fy + 14, { size: 20, color: '#4b5563', max: 620 });
    text(g, 'This is a computer-generated receipt.', 80, fy + 10, { size: 18, color: '#6b7280', max: 620 });
    if (signature) place(g, signature, W - 400, H - 262, 300, 90, true);
    if (stamp) place(g, stamp, signature ? W - 640 : W - 340, H - 390, 220, 220);
    g.strokeStyle = '#374151'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W - 420, H - 165); g.lineTo(W - 90, H - 165); g.stroke();
    if (a.signatory) text(g, a.signatory, W - 255, H - 156, { size: 22, bold: true, align: 'center', max: 320 });
    text(g, 'Authorised Signatory', W - 255, H - (a.signatory ? 126 : 150), { size: 20, align: 'center', color: '#374151' });
    text(g, 'For ' + o.name, W - 255, H - (a.signatory ? 100 : 122), { size: 17, align: 'center', color: '#6b7280', max: 340 });

    if (!official(d)) {   // never let a practice record look like a real receipt
      g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 5); g.globalAlpha = G.present ? 0.12 : 0.2; g.fillStyle = '#b91c1c'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold 150px ${FONT}`; g.fillText('SPECIMEN', 0, -40); g.font = `bold 46px ${FONT}`; g.fillText('Not a valid receipt', 0, 80); g.restore();
    }
    return c;
  }

  /** a one-page A4 PDF holding the drawn page (so ₹ and every Indian script work) */
  function pdf(canvas) {
    const jpg = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
    const draw0 = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
    const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
      '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>',
      `<</Type/XObject/Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n${jpg}\nendstream`,
      `<</Length ${draw0.length}>>\nstream\n${draw0}\nendstream`];
    let out = '%PDF-1.4\n'; const at = [];
    objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
    const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  const fileName = (d) => 'Receipt-' + String(d.receiptNo).replace(/\W+/g, '-') + '.pdf';

  /**
   * The receipt PDF for a donation. Database donations: the one stored file; an administrator creates it if it is not there yet.
   */
  async function file(d) {
    if (!d || d.status !== 'CAPTURED' || !d.receiptNo) throw new Error('There is no receipt until the payment is verified.');
    if (d.cloud) {
      let stored = await G.cloud.receiptFile(d.id);
      if (stored) return stored;
      if (!G.cloud.canWrite()) throw new Error('Your receipt is being prepared. Please try again a little later.');
      try { await G.cloud.uploadReceipt(d.id, pdf(await draw(d))); } catch (e) { if (!/exist|duplicate/i.test(e.message)) throw e; }
      stored = await G.cloud.receiptFile(d.id);
      if (!stored) throw new Error('The receipt could not be stored.');
      return stored;
    }
    return pdf(await draw(d));
  }

  function save(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const fail = (e) => G.toast(e.message || 'The receipt could not be opened.', '⚠️');
  const download = (d) => file(d).then((b) => save(b, fileName(d)), fail);

  /** the picture inside a stored receipt PDF (we wrote it, so it is the single JPEG) */
  async function pagePicture(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let start = -1, end = -1;
    for (let i = 0; i < bytes.length - 1; i++) if (bytes[i] === 0xff && bytes[i + 1] === 0xd8 && bytes[i + 2] === 0xff) { start = i; break; }
    for (let i = bytes.length - 2; i > start; i--) if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) { end = i + 2; break; }
    if (start < 0 || end < 0) return null;
    return URL.createObjectURL(new Blob([bytes.slice(start, end)], { type: 'image/jpeg' }));
  }
  /** opens the receipt in a new tab with a Print button (the tab is opened at once, so pop-up blockers allow it) */
  function print(d) {
    const w = window.open('', '_blank');
    if (!w) return G.toast('Allow pop-ups to print the receipt', '⚠️');
    w.document.title = 'Receipt';
    w.document.body.style.cssText = 'margin:0;text-align:center;font-family:Arial,sans-serif';
    const wait = w.document.createElement('p'); wait.textContent = 'Preparing…'; w.document.body.appendChild(wait);
    file(d).then(pagePicture).then((url) => {
      if (!url) throw new Error('The receipt could not be opened.');
      const style = w.document.createElement('style'); style.textContent = 'img{max-width:100%;width:794px}@page{size:A4;margin:0}@media print{button{display:none}img{width:100%}}';
      const img = w.document.createElement('img'); img.alt = 'Donation receipt ' + d.receiptNo;
      const btn = w.document.createElement('button'); btn.textContent = 'Print'; btn.style.cssText = 'display:block;margin:12px auto;padding:10px 28px;background:#156637;color:#fff;border:0;border-radius:6px;font-size:16px;cursor:pointer';
      btn.addEventListener('click', () => w.print());
      wait.remove(); w.document.head.appendChild(style); w.document.body.append(btn, img);
      img.src = url;
    }).catch((e) => { w.close(); fail(e); });
  }

  const message = (d) => `Thank you for your kindness! I have contributed ${G.inr(d.amount)} to ${G.ORG.name}.\nReceipt number: ${d.receiptNo}`;
  /** share the PDF itself where the device can (phones); otherwise save it and let the person attach it */
  async function shareFile(d) {
    try {
      const f = new File([await file(d)], fileName(d), { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: message(d) });
      else { save(f, f.name); G.toast('Receipt saved. Attach it to your message.', '📎'); }
    } catch (e) { if (e.name !== 'AbortError') fail(e); }
  }

  /** the row of receipt buttons, used on the donate page, the dashboard and the admin portal */
  function actions(box, d) {
    const wrap = document.createElement('div'); wrap.className = 'rcpt-actions';
    const button = (label, cls, key, run) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-sm ' + cls; b.dataset.do = key; b.textContent = label; b.addEventListener('click', run); wrap.appendChild(b); };
    const link = (label, href, key) => { const a = document.createElement('a'); a.className = 'btn btn-sm btn-ghost'; a.dataset.do = key; a.target = '_blank'; a.rel = 'noopener'; a.href = href; a.textContent = label; wrap.appendChild(a); };
    button('⬇ Download PDF', 'btn-primary', 'download', () => download(d));
    button('🖨 Print', 'btn-ghost', 'print', () => print(d));
    button('📎 Share file', 'btn-ghost', 'share', () => shareFile(d));
    link('💬 WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(message(d)), 'whatsapp');
    link('✉️ Email', 'mailto:?subject=' + encodeURIComponent('Donation receipt ' + d.receiptNo) + '&body=' + encodeURIComponent(message(d)), 'email');
    button('📋 Copy receipt number', 'btn-ghost', 'copy', () => G.copyText(d.receiptNo));
    box.appendChild(wrap);
    return wrap;
  }

  G.receipt = { draw, pdf, file, download, print, shareFile, actions, official, amountInWords, message };
  /** kept for the screens that already call it */
  G.Donations.openReceipt = (id) => { const d = G.DB.get('donations', id); if (!d || !d.receiptNo || d.status !== 'CAPTURED') return false; download(d); return true; };
})();
