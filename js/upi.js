/**
 * The donation page: direct UPI, no payment gateway (shared by the plain site and the React site).
 *
 *   details + amount  ->  QR / UPI app with our reference  ->  donor sends the 12-digit UTR  ->  PENDING
 *   ->  an administrator finds the money in the bank statement  ->  SUCCESSFUL + receipt   (or NOT VERIFIED)
 *
 * Nothing the donor can click makes a payment "successful": only the database function an administrator calls does that.
 */
(function () {
  const G = window.GIGF, $ = (s, r) => (r || document).querySelector(s);
  const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, ID = /^[\w.\-]{2,64}@[a-zA-Z]{2,32}$/;
  const AMOUNTS = [100, 250, 500, 1000, 2500], MIN = 10, MAX = 500000;
  const DRAFT = 'gigf_draft_donate', LAST = 'gigf_last_donation', PARTY = 'gigf_celebrated';

  /* ---------- the Foundation's UPI details (Admin -> Settings). Until saved, nothing payable is shown. ---------- */
  const DUMMY = G.present ? { id: 'greenindiagokul@yourbank', name: 'Green India Gokul Foundation', qr: '', dummy: true } : { id: 'dummy.gigf@invalid', name: 'Green India Gokul Foundation (DUMMY)', qr: '', dummy: true };
  const details = () => { const u = G.DB.settings().upi; return u && ID.test(u.id || '') ? { id: u.id, name: String(u.name || G.ORG.name).slice(0, 80), qr: IMG.test(u.qr || '') ? u.qr : '', dummy: false } : DUMMY; };

  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no look-alikes (I/1, O/0)
  const reference = () => 'GIGF' + Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => LETTERS[b % 32]).join('');
  const link = (u, amount, ref) => `upi://pay?pa=${encodeURIComponent(u.id).replace('%40', '@')}&pn=${encodeURIComponent(u.name)}&am=${Number(amount).toFixed(2)}&cu=INR&tr=${ref}&tn=${encodeURIComponent('Donation ' + ref)}`;
  function qrImage(value) {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M'); q.addData(value); q.make();
    const n = q.getModuleCount(), cell = 8, quiet = 4, c = document.createElement('canvas');
    c.width = c.height = (n + quiet * 2) * cell;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (q.isDark(r, col)) g.fillRect((col + quiet) * cell, (r + quiet) * cell, cell, cell);
    return c.toDataURL('image/png');
  }
  /** shown on this computer before the real UPI ID is saved; it cannot be scanned */
  function placeholder() {
    const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d');
    g.fillStyle = '#f9fafb'; g.fillRect(0, 0, 320, 320); g.strokeStyle = '#d1d5db'; g.lineWidth = 6; g.setLineDash([14, 10]); g.strokeRect(10, 10, 300, 300);
    g.textAlign = 'center'; g.fillStyle = '#6b7280'; g.font = 'bold 30px Arial'; g.fillText('UPI QR', 160, 140); g.font = '19px Arial'; g.fillText('appears once the UPI ID', 160, 180); g.fillText('is saved in Admin', 160, 206);
    return c.toDataURL('image/png');
  }

  /* Money instructions are fixed text, not machine translation at view time. */
  const WORDS = {
    en: { cause: 'You Are Donating to a Cause', causeText: 'Your contribution supports the initiatives, programmes and charitable activities of Gokul Green India Foundation. Every contribution helps us create a better and greener world.',
      pending: 'Your payment is awaiting verification. Please wait while we confirm your contribution.', success: 'Thank you for your kindness! Your contribution makes a difference.', failed: "Oops! We couldn't verify your payment. Please try again or contact us for assistance.",
      scan: 'Scan the QR with Google Pay, PhonePe, Paytm, BHIM or any UPI app. Before you pay, check that your app shows the payee name written here.', after: 'After paying, enter the 12-digit UPI transaction ID (UTR) from your app. Your payment is not confirmed until we find the money in our bank account.',
      closed: 'Donating by UPI on this website is not open yet. Please do not send money. Contact us and we will help you.' },
    kn: { cause: 'ನೀವು ಒಂದು ಸದುದ್ದೇಶಕ್ಕೆ ದೇಣಿಗೆ ನೀಡುತ್ತಿದ್ದೀರಿ', causeText: 'ನಿಮ್ಮ ಕೊಡುಗೆಯು ಗೋಕುಲ ಗ್ರೀನ್ ಇಂಡಿಯಾ ಪ್ರತಿಷ್ಠಾನದ ಉಪಕ್ರಮಗಳು, ಕಾರ್ಯಕ್ರಮಗಳು ಮತ್ತು ದತ್ತಿ ಚಟುವಟಿಕೆಗಳಿಗೆ ಬೆಂಬಲ ನೀಡುತ್ತದೆ. ಪ್ರತಿ ಕೊಡುಗೆಯೂ ಉತ್ತಮ ಮತ್ತು ಹಸಿರು ಜಗತ್ತನ್ನು ನಿರ್ಮಿಸಲು ನೆರವಾಗುತ್ತದೆ.',
      pending: 'ನಿಮ್ಮ ಪಾವತಿಯು ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ. ನಾವು ನಿಮ್ಮ ಕೊಡುಗೆಯನ್ನು ದೃಢೀಕರಿಸುವವರೆಗೆ ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ.', success: 'ನಿಮ್ಮ ದಯೆಗೆ ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಕೊಡುಗೆ ಬದಲಾವಣೆ ತರುತ್ತದೆ.', failed: 'ಕ್ಷಮಿಸಿ! ನಿಮ್ಮ ಪಾವತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ನಮಗೆ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಸಹಾಯಕ್ಕಾಗಿ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      scan: 'Google Pay, PhonePe, Paytm, BHIM ಅಥವಾ ಯಾವುದೇ UPI ಆ್ಯಪ್‌ನಿಂದ QR ಸ್ಕ್ಯಾನ್ ಮಾಡಿ. ಪಾವತಿಸುವ ಮೊದಲು, ನಿಮ್ಮ ಆ್ಯಪ್ ಇಲ್ಲಿ ಬರೆದಿರುವ ಸ್ವೀಕೃತದಾರರ ಹೆಸರನ್ನೇ ತೋರಿಸುತ್ತಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.', after: 'ಪಾವತಿಸಿದ ನಂತರ, ನಿಮ್ಮ ಆ್ಯಪ್‌ನಲ್ಲಿರುವ 12 ಅಂಕಿಯ UPI ವಹಿವಾಟು ಸಂಖ್ಯೆಯನ್ನು (UTR) ನಮೂದಿಸಿ. ನಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆಯಲ್ಲಿ ಹಣ ಕಂಡುಬರುವವರೆಗೆ ನಿಮ್ಮ ಪಾವತಿ ದೃಢೀಕೃತವಲ್ಲ.',
      closed: 'ಈ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ UPI ಮೂಲಕ ದೇಣಿಗೆ ಇನ್ನೂ ಆರಂಭವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಹಣ ಕಳುಹಿಸಬೇಡಿ. ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ, ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.' },
    hi: { cause: 'आप एक नेक उद्देश्य के लिए दान कर रहे हैं', causeText: 'आपका योगदान गोकुल ग्रीन इंडिया फ़ाउंडेशन की पहलों, कार्यक्रमों और धर्मार्थ कार्यों को सहयोग देता है। हर योगदान एक बेहतर और हरी-भरी दुनिया बनाने में मदद करता है।',
      pending: 'आपका भुगतान सत्यापन की प्रतीक्षा में है। जब तक हम आपके योगदान की पुष्टि करें, कृपया प्रतीक्षा करें।', success: 'आपकी दयालुता के लिए धन्यवाद! आपका योगदान बदलाव लाता है।', failed: 'क्षमा करें! हम आपके भुगतान का सत्यापन नहीं कर सके। कृपया दोबारा प्रयास करें या सहायता के लिए हमसे संपर्क करें।',
      scan: 'Google Pay, PhonePe, Paytm, BHIM या किसी भी UPI ऐप से QR स्कैन करें। भुगतान से पहले जाँचें कि आपका ऐप यहाँ लिखा प्राप्तकर्ता का नाम ही दिखा रहा है।', after: 'भुगतान के बाद अपने ऐप से 12 अंकों का UPI लेन-देन नंबर (UTR) दर्ज करें। जब तक पैसा हमारे बैंक खाते में नहीं मिलता, आपका भुगतान पक्का नहीं माना जाएगा।',
      closed: 'इस वेबसाइट पर UPI से दान अभी शुरू नहीं हुआ है। कृपया पैसा न भेजें। हमसे संपर्क करें, हम मदद करेंगे।' },
    ta: { cause: 'நீங்கள் ஒரு நல்ல நோக்கத்திற்காக நன்கொடை அளிக்கிறீர்கள்', causeText: 'உங்கள் பங்களிப்பு கோகுல் கிரீன் இந்தியா அறக்கட்டளையின் முன்முயற்சிகள், திட்டங்கள் மற்றும் அறப்பணிகளுக்கு ஆதரவளிக்கிறது. ஒவ்வொரு பங்களிப்பும் சிறந்த, பசுமையான உலகை உருவாக்க உதவுகிறது.',
      pending: 'உங்கள் பணம் செலுத்துதல் சரிபார்ப்புக்காகக் காத்திருக்கிறது. உங்கள் பங்களிப்பை உறுதிப்படுத்தும் வரை காத்திருக்கவும்.', success: 'உங்கள் கருணைக்கு நன்றி! உங்கள் பங்களிப்பு மாற்றத்தை உருவாக்குகிறது.', failed: 'மன்னிக்கவும்! உங்கள் பணம் செலுத்துதலைச் சரிபார்க்க முடியவில்லை. மீண்டும் முயலவும் அல்லது உதவிக்கு எங்களைத் தொடர்புகொள்ளவும்.',
      scan: 'Google Pay, PhonePe, Paytm, BHIM அல்லது எந்த UPI செயலியாலும் QR-ஐ ஸ்கேன் செய்யுங்கள். பணம் செலுத்தும் முன், உங்கள் செயலி இங்கே எழுதியுள்ள பெறுநர் பெயரையே காட்டுகிறதா என்று பாருங்கள்.', after: 'செலுத்திய பிறகு, உங்கள் செயலியில் உள்ள 12 இலக்க UPI பரிவர்த்தனை எண்ணை (UTR) உள்ளிடுங்கள். எங்கள் வங்கிக் கணக்கில் பணம் தெரியும் வரை உங்கள் செலுத்துதல் உறுதியாகாது.',
      closed: 'இந்த இணையதளத்தில் UPI மூலம் நன்கொடை இன்னும் தொடங்கவில்லை. பணம் அனுப்ப வேண்டாம். எங்களைத் தொடர்புகொள்ளுங்கள், உதவுகிறோம்.' },
    te: { cause: 'మీరు ఒక మంచి లక్ష్యం కోసం విరాళం ఇస్తున్నారు', causeText: 'మీ విరాళం గోకుల్ గ్రీన్ ఇండియా ఫౌండేషన్ చేపట్టే కార్యక్రమాలు, పథకాలు మరియు సేవా కార్యకలాపాలకు తోడ్పడుతుంది. ప్రతి విరాళం మెరుగైన, పచ్చని ప్రపంచాన్ని నిర్మించడానికి సహాయపడుతుంది.',
      pending: 'మీ చెల్లింపు ధృవీకరణ కోసం వేచి ఉంది. మేము మీ విరాళాన్ని నిర్ధారించే వరకు దయచేసి వేచి ఉండండి.', success: 'మీ దయకు ధన్యవాదాలు! మీ విరాళం మార్పును తీసుకొస్తుంది.', failed: 'క్షమించండి! మీ చెల్లింపును ధృవీకరించలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి లేదా సహాయం కోసం మమ్మల్ని సంప్రదించండి.',
      scan: 'Google Pay, PhonePe, Paytm, BHIM లేదా ఏదైనా UPI యాప్‌తో QR స్కాన్ చేయండి. చెల్లించే ముందు, మీ యాప్ ఇక్కడ రాసిన స్వీకర్త పేరునే చూపిస్తోందో లేదో చూడండి.', after: 'చెల్లించిన తర్వాత, మీ యాప్‌లోని 12 అంకెల UPI లావాదేవీ సంఖ్య (UTR) నమోదు చేయండి. మా బ్యాంక్ ఖాతాలో డబ్బు కనిపించే వరకు మీ చెల్లింపు నిర్ధారణ కాదు.',
      closed: 'ఈ వెబ్‌సైట్‌లో UPI ద్వారా విరాళం ఇంకా ప్రారంభం కాలేదు. దయచేసి డబ్బు పంపవద్దు. మమ్మల్ని సంప్రదించండి, సహాయం చేస్తాము.' },
    ml: { cause: 'നിങ്ങൾ ഒരു നല്ല ലക്ഷ്യത്തിനായി സംഭാവന നൽകുന്നു', causeText: 'നിങ്ങളുടെ സംഭാവന ഗോകുൽ ഗ്രീൻ ഇന്ത്യ ഫൗണ്ടേഷന്റെ സംരംഭങ്ങൾക്കും പരിപാടികൾക്കും ജീവകാരുണ്യ പ്രവർത്തനങ്ങൾക്കും പിന്തുണയാകുന്നു. ഓരോ സംഭാവനയും മെച്ചപ്പെട്ട, പച്ചപ്പുള്ള ഒരു ലോകം സൃഷ്ടിക്കാൻ സഹായിക്കുന്നു.',
      pending: 'നിങ്ങളുടെ പേയ്‌മെന്റ് പരിശോധനയ്ക്കായി കാത്തിരിക്കുന്നു. നിങ്ങളുടെ സംഭാവന സ്ഥിരീകരിക്കുന്നതുവരെ ദയവായി കാത്തിരിക്കുക.', success: 'നിങ്ങളുടെ ദയയ്ക്ക് നന്ദി! നിങ്ങളുടെ സംഭാവന മാറ്റമുണ്ടാക്കുന്നു.', failed: 'ക്ഷമിക്കണം! നിങ്ങളുടെ പേയ്‌മെന്റ് സ്ഥിരീകരിക്കാൻ ഞങ്ങൾക്ക് കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ സഹായത്തിന് ഞങ്ങളെ ബന്ധപ്പെടുക.',
      scan: 'Google Pay, PhonePe, Paytm, BHIM അല്ലെങ്കിൽ ഏതെങ്കിലും UPI ആപ്പ് ഉപയോഗിച്ച് QR സ്കാൻ ചെയ്യുക. പണമടയ്ക്കുന്നതിന് മുമ്പ്, ആപ്പ് ഇവിടെ എഴുതിയ സ്വീകർത്താവിന്റെ പേര് തന്നെ കാണിക്കുന്നുണ്ടോ എന്ന് നോക്കുക.', after: 'പണമടച്ച ശേഷം, ആപ്പിലെ 12 അക്ക UPI ഇടപാട് നമ്പർ (UTR) നൽകുക. ഞങ്ങളുടെ ബാങ്ക് അക്കൗണ്ടിൽ പണം കാണുന്നതുവരെ പേയ്‌മെന്റ് സ്ഥിരീകരിച്ചതല്ല.',
      closed: 'ഈ വെബ്‌സൈറ്റിൽ UPI വഴിയുള്ള സംഭാവന ഇതുവരെ ആരംഭിച്ചിട്ടില്ല. ദയവായി പണം അയയ്ക്കരുത്. ഞങ്ങളെ ബന്ധപ്പെടൂ, ഞങ്ങൾ സഹായിക്കാം.' }
  };
  const words = () => WORDS[G.lang()] || WORDS.en;
  const fixed = (key, tag, cls) => `<${tag} class="${cls || ''}" data-notr>${words()[key]}</${tag}>`;
  const esc = (s) => G.esc(s);
  const contacts = () => `<p class="don-contacts">${G.ORG.phones.map((p) => G.phoneHTML(p)).join('')}<a href="${G.ORG.waLink('Hello, I need help with my donation.')}" target="_blank" rel="noopener">💬 WhatsApp</a><a href="mailto:${G.ORG.email}?subject=${encodeURIComponent('Help with my donation')}">✉️ ${G.ORG.email}</a></p>`;

  /* ---------- the state of one donation: waiting, successful or not verified ---------- */
  const mood = (d) => (d.status === 'CAPTURED' ? 'happy' : d.status === 'FAILED' ? 'sad' : 'waiting');
  /** draws the mascot, the message and what can be done next into `box` */
  function showStatus(box, d, opts) {
    opts = opts || {};
    const m = mood(d), key = m === 'happy' ? 'success' : m === 'sad' ? 'failed' : 'pending';
    const row = (label, value, copy) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}${copy ? G.copyBtn(value) : ''}</dd></div>` : '');
    box.dataset.state = d.status;
    box.innerHTML = `<div class="status-art">${G.mascot ? G.mascot.svg(m) : ''}</div>
      <h3>${m === 'happy' ? '🎉 Donation successful' : m === 'sad' ? 'Payment not verified' : '⏳ Awaiting verification'}</h3>
      ${fixed(key, 'p', 'status-msg')}
      ${d.status === 'FAILED' && d.rejectReason ? `<p class="status-why">${esc(d.rejectReason)}</p>` : ''}
      <dl class="status-facts">${row('Amount', G.inr(d.amount))}${row('Donation reference', d.reference, true)}${row('UPI transaction ID (UTR)', d.utr, true)}${d.status === 'CAPTURED' ? row('Receipt number', d.receiptNo) : ''}</dl>
      ${d.status === 'CAPTURED' && !d.cloud && !G.present ? '<p class="chip warn">DEMO record, kept only in this browser</p>' : ''}
      <div class="status-actions"></div>${d.status === 'FAILED' ? '<p style="margin-top:10px">If money left your bank, contact us with the UTR. No receipt has been issued.</p>' + contacts() : ''}`;
    const bar = $('.status-actions', box);
    const button = (label, cls, key2, run) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-sm ' + cls; b.dataset.act = key2; b.textContent = label; b.addEventListener('click', run); bar.appendChild(b); return b; };
    if (d.status === 'CAPTURED' && G.receipt) G.receipt.actions(bar, d);
    if (d.status === 'PENDING' && opts.refresh) button('🔄 Check status', 'btn-primary', 'check', opts.refresh);
    if (d.status === 'FAILED' && opts.again) button('↻ Try again', 'btn-orange', 'retry', opts.again);
    if (d.status !== 'FAILED' && opts.again) button('Make another donation', 'btn-ghost', 'again', opts.again);
    if (opts.dashboard) { const a = document.createElement('a'); a.className = 'btn btn-ghost btn-sm'; a.href = 'dashboard.html'; a.textContent = 'My donations'; bar.appendChild(a); }
    if (m === 'happy' && G.mascot) {
      let seen = []; try { seen = JSON.parse(localStorage.getItem(PARTY) || '[]'); } catch (e) { }
      if (!seen.includes(d.id)) { G.mascot.confetti(box); try { localStorage.setItem(PARTY, JSON.stringify(seen.concat(d.id).slice(-50))); } catch (e) { } }
    }
  }
  /** the newest copy of a donation: from the database for real ones, from this browser for practice ones */
  async function latest(id) {
    let d = G.DB.get('donations', id);
    if (d && d.cloud && G.cloud && G.cloud.signedIn()) { try { d = (await G.cloud.donation(id)) || d; } catch (e) { } }
    else if (G.DB.reload) { G.DB.reload(); d = G.DB.get('donations', id); }
    return d;
  }

  /** the same status card in a popup, for the "My donations" list */
  function statusPopup(id) {
    const back = document.createElement('div'); back.className = 'modal-backdrop show gd';
    back.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true"><div class="modal-header"><div class="modal-title">Your donation</div><button type="button" class="btn-close-modal" aria-label="Close">×</button></div><div class="modal-body"><div class="don-status status-view">Loading…</div></div></div>';
    const key = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { back.remove(); document.removeEventListener('keydown', key); };
    back.querySelector('.btn-close-modal').addEventListener('click', close);
    document.addEventListener('keydown', key);
    document.body.appendChild(back);
    const view = back.querySelector('.status-view');
    const render = async () => { const d = await latest(id); if (!back.isConnected) return; if (d) showStatus(view, d, { refresh: render }); else view.textContent = 'This donation was not found.'; };
    render();
  }

  /* ---------- the page ---------- */
  const CAN_NOT_RECORD = /could not find|schema cache|does not exist|PGRST|404/i;

  function mount(root, opts) {
    opts = opts || {};
    const askLogin = opts.requireLogin || ((next) => G.requireLogin('donate', next));
    const u = details(), open = !u.dummy || G.present, user = G.Auth.current();
    let draft = {}; try { draft = JSON.parse(sessionStorage.getItem(DRAFT) || '{}') || {}; } catch (e) { }
    const state = { amount: Number(draft._amount) > 0 ? Number(draft._amount) : 500, ref: /^GIGF[A-HJ-NP-Z2-9]{10}$/.test(draft._ref || '') ? draft._ref : reference(), view: 'amount' };

    root.innerHTML = `<div class="don-layout">
      <div class="don-main">
        <section id="donStatus" class="card card-body don-status" aria-live="polite" hidden></section>
        ${open ? '' : `<div class="note" id="donClosed" style="margin-bottom:14px">${fixed('closed', 'p')}${contacts()}</div>`}
        <form id="donForm" class="card card-body" novalidate>
          <div class="cause">${fixed('cause', 'h3')}${fixed('causeText', 'p')}</div>
          <div class="field" id="amtField"><label for="dAmount">Donation amount (₹) *</label>
            <div class="amt-grid">${AMOUNTS.map((a) => `<button type="button" class="amt" data-a="${a}">${G.inr(a)}</button>`).join('')}<button type="button" class="amt" data-a="custom">Custom amount</button></div>
            <input id="dAmount" name="amount" type="number" inputmode="numeric" min="${MIN}" max="${MAX}" step="1"><span class="err">Enter an amount from ₹${MIN} to ₹5,00,000</span></div>
          <div class="f-grid" style="margin-top:12px">
            <div class="field"><label for="dName">Full name *</label><input name="name" id="dName" autocomplete="name" maxlength="80"><span class="err">Please enter your name</span></div>
            <div class="field"><label for="dPhone">Mobile number *</label><input name="phone" id="dPhone" inputmode="tel" autocomplete="tel" maxlength="15"><span class="err">Enter a valid 10-digit mobile</span></div>
            <div class="field f-full"><label for="dEmail">Email *</label><input name="email" id="dEmail" type="email" autocomplete="email" maxlength="254"><span class="err">Enter a valid email</span>${user ? '<small class="hint">Your receipt goes to the email of your account.</small>' : ''}</div>
            <div class="field f-full"><label for="dPan">PAN (optional)</label><input name="pan" id="dPan" maxlength="10" placeholder="ABCDE1234F" style="text-transform:uppercase"><span class="err">PAN format: 5 letters, 4 digits, 1 letter</span></div>
            <div class="field f-full"><label for="dMessage">Message (optional)</label><textarea name="message" id="dMessage" rows="2" maxlength="500"></textarea></div>
          </div>
          <div class="pay-title">Payment method</div>
          <div class="pay-opts two"><button type="button" class="pay-opt on" data-m="UPI" aria-pressed="true">📱 UPI (QR or UPI app)</button><button type="button" class="pay-opt off" data-m="Card" aria-pressed="false">💳 Debit / credit card<small>Not available yet</small></button></div>
          <button class="btn btn-orange" id="dSubmit" type="submit" ${open ? '' : 'disabled'} style="width:100%;margin-top:18px;padding:15px;font-size:1.05rem"></button>
          <p class="don-small">🔒 We never ask for your card number, CVV, UPI PIN or bank password.</p>
        </form>
        <section id="upiCard" class="card card-body upi-card" hidden></section>
      </div>
      <aside class="sticky">
        <div class="card card-body"><h4 style="color:var(--primary-dark)">How your donation works</h4>
          <ol class="don-steps"><li>Choose an amount and tell us who you are</li><li>Pay from your own UPI app</li><li>Send us the 12-digit transaction ID</li><li>We check our bank account, then your receipt is issued</li></ol></div>
        <div class="card card-body" style="margin-top:14px"><h4 style="color:var(--primary-dark)">UPI / Banking information</h4>
          <p class="bank-line"><b data-notr>${esc(G.ORG.banking)}</b>${G.copyBtn(G.ORG.banking)}</p>
          ${u.dummy ? '' : `<p class="bank-line">UPI ID: <b data-notr>${esc(u.id)}</b>${G.copyBtn(u.id)}</p>`}
          <h4 style="color:var(--primary-dark);margin-top:12px">Questions?</h4>${contacts()}</div>
      </aside></div>`;

    const form = $('#donForm', root), amountBox = $('#dAmount', root), pay = $('#upiCard', root), status = $('#donStatus', root);
    const f = form.elements;
    f.name.value = draft.name || (user ? user.name : '');
    f.phone.value = draft.phone || (user ? user.phone || '' : '');
    f.email.value = user ? user.email : draft.email || '';
    f.email.readOnly = !!user;
    f.message.value = draft.message || '';
    amountBox.value = state.amount;

    const save = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify({ name: f.name.value, phone: f.phone.value, email: f.email.value, message: f.message.value, _amount: state.amount, _ref: state.ref, _utr: ($('#upiUtr', root) || {}).value || draft._utr || '' })); } catch (e) { } };
    const forget = () => { draft = {}; try { sessionStorage.removeItem(DRAFT); } catch (e) { } };
    const paint = () => {
      state.amount = Number(amountBox.value) || 0;
      const preset = AMOUNTS.includes(state.amount);
      root.querySelectorAll('.amt').forEach((b) => b.classList.toggle('on', b.dataset.a === 'custom' ? !preset && state.amount > 0 : Number(b.dataset.a) === state.amount));
      $('#dSubmit', root).textContent = '💚 Continue to UPI payment' + (state.amount > 0 ? ' · ' + G.inr(state.amount) : '');
    };
    root.querySelectorAll('.amt').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.a === 'custom') { amountBox.value = ''; amountBox.focus(); } else amountBox.value = b.dataset.a;
      paint(); save();
    }));
    form.addEventListener('input', () => { paint(); save(); });
    $('.pay-opt.off', root).addEventListener('click', () => G.toast('Card payments need a bank-approved payment service, which is not set up yet. Please use UPI.', 'ℹ️'));
    paint();

    /* step 2: pay */
    function showPay() {
      const amount = state.amount, deep = link(u, amount, state.ref), mine = u.dummy ? placeholder() : qrImage(deep);
      pay.innerHTML = `<h3>📲 Pay ${G.inr(amount)} by UPI</h3>${fixed('scan', 'p', 'upi-note')}
        ${u.dummy ? '<div class="note"><b>Practice mode on this computer:</b> the UPI ID is not set up. Do not send money.</div>' : ''}
        <div class="upi-grid"><div class="qr-box">
          <img id="upiQr" alt="UPI QR code to pay ${G.inr(amount)}" src="${mine || u.qr}">
          ${u.qr && mine ? '<div class="qr-tabs"><button type="button" class="on" data-qr="amount">With your amount</button><button type="button" data-qr="official">Foundation’s bank QR</button></div>' : ''}</div>
          <dl class="upi-facts">
            <div><dt>Amount</dt><dd><b id="upiAmt">${G.inr(amount)}</b></dd></div>
            <div><dt>Payee (beneficiary) name</dt><dd><b id="upiName" data-notr>${esc(u.name)}</b></dd></div>
            <div><dt>UPI ID</dt><dd><b id="upiId" data-notr>${esc(u.id)}</b>${G.copyBtn(u.id)}</dd></div>
            <div><dt>Your donation reference</dt><dd><code id="upiRef">${state.ref}</code>${G.copyBtn(state.ref)}</dd></div>
          </dl></div>
        ${u.dummy ? '' : `<a class="btn btn-primary upi-open" id="upiOpen" href="${esc(deep)}">📱 Open my UPI app (on a phone)</a>`}
        ${fixed('after', 'p', 'upi-note')}
        <form id="utrForm" novalidate><div class="field"><label for="upiUtr">12-digit UPI transaction ID (UTR) *</label><input id="upiUtr" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="e.g. 123456789012"><span class="err">The UPI transaction ID has exactly 12 digits</span></div>
          <button type="submit" class="btn btn-orange" id="upiDone">I have paid · send for verification</button>
          <button type="button" class="btn btn-ghost" id="upiBack">← Change amount or details</button></form>`;
      const utr = $('#upiUtr', pay);
      utr.value = String(draft._utr || '').replace(/\D/g, '').slice(0, 12);
      utr.addEventListener('input', () => { utr.value = utr.value.replace(/\D/g, ''); draft._utr = utr.value; save(); });
      pay.querySelectorAll('.qr-tabs button').forEach((b) => b.addEventListener('click', () => {
        pay.querySelectorAll('.qr-tabs button').forEach((x) => x.classList.toggle('on', x === b));
        $('#upiQr', pay).src = b.dataset.qr === 'official' ? u.qr : mine;
      }));
      $('#upiBack', pay).addEventListener('click', () => { pay.hidden = true; form.hidden = false; form.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
      $('#utrForm', pay).addEventListener('submit', send);
      form.hidden = true; pay.hidden = false; pay.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!open) return;
      const phone = f.phone.value.replace(/\D/g, '').slice(-10), pan = f.pan.value.trim().toUpperCase();
      const good = { name: f.name.value.trim().length >= 2, phone: /^[6-9]\d{9}$/.test(phone), email: /^\S+@\S+\.\S+$/.test(f.email.value.trim()), pan: !pan || G.Donations.PAN.test(pan), amount: state.amount >= MIN && state.amount <= MAX && Number.isInteger(state.amount) };
      Object.keys(good).forEach((n) => f[n].closest('.field').classList.toggle('bad', !good[n]));
      if (Object.values(good).includes(false)) return G.toast('Please fix the highlighted fields.', '⚠️');
      if (!G.Auth.current()) { save(); return askLogin('donate.html'); }
      showPay();
    });

    /* step 3: the donor says they paid -> PENDING, never successful */
    let sending = false;
    async function send(e) {
      e.preventDefault();
      if (sending) return;
      const input = $('#upiUtr', pay), utr = input.value.trim(), ok = /^\d{12}$/.test(utr);
      input.closest('.field').classList.toggle('bad', !ok);
      if (!ok) return;
      const who = G.Auth.current(); if (!who) { save(); return askLogin('donate.html'); }
      const claim = { reference: state.ref, amount: state.amount, utr, name: f.name.value.trim(), phone: f.phone.value.replace(/\D/g, '').slice(-10), pan: f.pan.value.trim().toUpperCase(), message: f.message.value.trim(), email: who.email };
      sending = true; $('#upiDone', pay).disabled = true;
      let record = null;
      try {
        if (G.cloud && G.cloud.signedIn()) record = await G.cloud.submitUpi(claim);
        else if (G.present) {   // practice on this computer only
          if (G.DB.all('donations').some((d) => d.utr === utr && d.status !== 'FAILED')) throw new Error('duplicate');
          record = G.DB.add('donations', { donorName: claim.name, donorEmail: claim.email, donorPhone: claim.phone, donorPan: claim.pan, program: 'Foundation mission', amount: claim.amount, claimedAmount: claim.amount, frequency: 'ONE_TIME', method: 'UPI', userEmail: claim.email, orderId: claim.reference, reference: claim.reference, message: claim.message, paymentId: '', utr, source: 'UPI_DIRECT', status: 'PENDING', receiptNo: '', demo: true, autoFlagged: true });
          G.audit('UPI_CLAIM', 'donation', record.id, G.inr(record.amount) + ' · UTR ' + utr);
        } else throw new Error('Please log in again to send your payment details.');
      } catch (err) {
        G.toast(/duplicate|unique/i.test(err.message) ? 'This UPI transaction ID has already been submitted.' : CAN_NOT_RECORD.test(err.message) ? 'The website cannot record donations yet. Please phone us with your UTR. Do not pay again.' : 'Not sent: ' + err.message + ' Do not pay again; please retry.', '⚠️');
        sending = false; const b = $('#upiDone', pay); if (b) b.disabled = false;
        return;
      }
      sending = false;
      forget();
      try { localStorage.setItem(LAST, JSON.stringify({ id: record.id, email: claim.email })); } catch (e2) { }
      state.ref = reference(); amountBox.value = 500; f.message.value = ''; f.pan.value = ''; paint();
      pay.hidden = true; pay.innerHTML = ''; form.hidden = true;
      follow(record.id);
    }

    /* the status card, kept up to date while the page is open */
    let following = '', timer = 0, shown = '';
    function again() {
      following = ''; shown = ''; clearInterval(timer);
      try { localStorage.removeItem(LAST); } catch (e) { }
      status.hidden = true; status.innerHTML = ''; pay.hidden = true; form.hidden = false; form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    function draw(d) {
      const key = d.status + '|' + d.receiptNo;
      if (key === shown) return;   // do not restart the animation on every check
      shown = key;
      showStatus(status, d, { refresh: () => check(true), again, dashboard: true });
      form.hidden = d.status === 'PENDING';
      if (d.status !== 'PENDING') { clearInterval(timer); form.hidden = false; }
    }
    async function check(asked) {
      if (!following || !root.isConnected) return clearInterval(timer);
      const d = await latest(following);
      if (!d || d.id !== following) return;
      draw(d);
      if (asked && d.status === 'PENDING') G.toast('Still waiting for verification.', '⏳');
    }
    function follow(id, quiet) {
      const d = G.DB.get('donations', id); if (!d) return;
      following = id; shown = ''; status.hidden = false;
      draw(d);
      clearInterval(timer);
      if (d.status === 'PENDING') timer = setInterval(() => { if (!document.hidden) check(false); }, 30000);
      if (!quiet) status.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else check(false);
    }
    // coming back to the page: show what happened to the last (or any still waiting) donation of this person
    if (user) {
      let last = null; try { last = JSON.parse(localStorage.getItem(LAST) || 'null'); } catch (e) { }
      const mine = G.Donations.mine(), wanted = (last && last.email === user.email && mine.find((d) => d.id === last.id)) || mine.find((d) => d.status === 'PENDING' && d.source === 'UPI_DIRECT');
      if (wanted) follow(wanted.id, true);
    }
    return () => { clearInterval(timer); following = ''; root.innerHTML = ''; };
  }

  G.upi = { details, DUMMY, ID, IMG, link, reference, qrImage };
  G.donate = { mount, showStatus, statusPopup, latest, WORDS, AMOUNTS };
  // the plain site: the page carries an empty <div id="donateRoot" data-auto>. The React site calls mount() itself.
  if (G.boot) G.boot(() => { const el = $('#donateRoot[data-auto]'); if (el) mount(el); });
})();
