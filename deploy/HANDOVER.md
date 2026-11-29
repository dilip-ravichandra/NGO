# Website enhancement: handover

Written 29 Nov 2026. Nothing here has been deployed, and the live database has not been changed.

## 1. What changed

**Home page.** The first slide is the meadow picture (girl planting a tree, cows, globe). Go Seva is second, showing the white cow and calf large (changed on request: the cows were first at one stage). "Serve India. Serve the World." is on that slide, in the top bar, the ribbon and the footer.

**Awareness videos.** Each of the nine articles has an animated two-character video (under 3 minutes) in English and Kannada. Voices: recorded files if `node tools/make-voices.mjs` has been run with an Azure Speech key; otherwise a voice on the visitor's device (Microsoft Edge has natural Indian voices; many browsers have no Kannada voice, and then only the words are shown). Scripts are in `js/awareness-scripts.js`. Each line shows a matching scene: the Foundation's plantation photos and films, supplied pictures, or an animated drawing (see `deploy/AWARENESS-PICTURES.md` to replace the drawings). It is an animated player on the page, not a downloadable video file.

**Corona content** removed from the environment page code and from the brochure PDF (which also has the new phone numbers).

**Programmes.** Added Lifestyle Modification Training, Human Values Training, and Stress Relief for Couples & Newlyweds. The six existing programmes are unchanged, except that their donate button now reads "Donate".

**Donations.**
- No programme dropdown. "You Are Donating to a Cause".
- Amounts ₹100, ₹250, ₹500, ₹1,000, ₹2,500 or custom; name, email, mobile, optional PAN and message.
- UPI QR carrying the amount and a unique reference, UPI app button, copy buttons.
- The donor sends the 12-digit UTR. The donation is **pending** until an administrator types the amount seen in the bank statement and approves it.
- Happy, waiting and sad calf mascot; confetti only after approval.

**Removed on purpose.** The test "payment" that showed success without any money, its Success/Failure selector, the unused Razorpay checkout code, and the Monthly, Card and Net banking choices (none can work without a payment provider). Monthly records already stored still appear in the admin portal.

**Receipts.** Created only after verification, with a unique number. Logo and identity on the left, "Gokul Green India / DONATION RECEIPT" on the right, stamp and optional signature uploaded by the administrator. Download, print, share, WhatsApp, email, copy number.

**Contacts.** `9483563647`, `9483563847` and `Green India at SBI`, each with a copy button.

Both the live HTML site and the React copy in `web/` have these changes.

## 2. Files

Run `git status` for the exact list. New shared scripts: `js/upi.js` (rewritten), `js/receipt.js`, `js/mascot.js`, `js/donations-admin.js`, `js/vendor/qrcode.js` (MIT). New: `supabase/donation-receipts.sql`, `deploy/godaddy/`, `web/tests/db/`, `assets/goshala_*.jpg`, `assets/prog_*.jpg`.

## 3. Database (Supabase)

Run in the SQL Editor, in this order. On 29 Nov 2026 steps 1-7 were run on the live database; only notifications.sql is left.

1. `schema.sql` (done)
2. `admin-email-2step.sql` (done)
3. `volunteers.sql`
4. `donations.sql`
5. `gallery.sql`
6. `articles.sql`
7. **`donation-receipts.sql`** (new)
8. `notifications.sql` (changed; for automatic email)

`donation-receipts.sql` adds the reference, message, claimed amount and verification columns; a `donation_events` history table; a private `receipts` file bucket; removes direct editing of donations from every browser account; freezes receipted records; limits repeated contact messages; and fixes an old rule that would have refused guests' messages.

## 4. Settings and secrets

| Where | Name | Purpose |
|---|---|---|
| Admin → Settings → Direct UPI details | UPI ID, payee name, bank QR picture | **Nothing payable is shown until this is saved** |
| Admin → Donations → Receipt stamp & signature | logo, stamp, signature, signatory name | Printed on receipts |
| Supabase function secrets | `RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_ALERT_EMAIL`, `CRON_SECRET` | Automatic email with the receipt attached |
| Node host only (chat/translation) | `GROQ_API_KEY`, `ALLOWED_ORIGINS`, `ADMIN_API_TOKEN`, `AUTH_SECRET` | Optional |

No secret is stored in the website files. The Supabase publishable key is meant to be public.

## 5. Banks and outside services

**Automatic payment verification is not built.** A UPI QR cannot tell the website that money arrived. Options to ask SBI about:

- a **merchant UPI** account (BHIM SBI Pay or SBI's merchant desk) and whether it offers a transaction status API or settlement report;
- **corporate API banking** with a statement feed, which could be matched to UTR and reference automatically;
- a bank gateway or RBI-authorised **payment aggregator**, which gives signed confirmations (this is a payment gateway).

I found no public SBI documentation confirming what it offers an NGO, so treat these as questions for the branch. Until then, approval is manual.

**Cards.** Not possible without an acquiring bank or an RBI-authorised payment aggregator. Use their hosted payment page so card numbers never touch this site; merchants may not store card data. Expect KYC, a merchant agreement, fees and PCI DSS questionnaire.

**Before accepting money, confirm with an accountant:** 80G/12A status (donors' tax certificates are issued through the income-tax Form 10BD/10BE process, not by this receipt), and FCRA registration before accepting any donation from abroad.

Sources: [RBI Master Directions](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12050), [RBI card-on-file restriction](https://website.rbi.org.in/ur/web/rbi/-/notifications/restriction-on-storage-of-actual-card-data-i.e.-card-on-file-cof-12211), [NPCI circulars](https://www.npci.org.in/what-we-do/upi/circular), [ICICI collections API (example of the kind of product to ask for)](https://www.icici.bank.in/business-banking/cms/corporate-api-suite/collections-api).

## 6. Deploying on GoDaddy

The donation system runs in Supabase, so ordinary web hosting is enough. First check which plan you have: these files work on **Linux/cPanel** hosting. Windows (Plesk) hosting ignores `.htaccess`, and "Website Builder" plans cannot host these files at all.

1. Install the SSL certificate in GoDaddy.
2. `node deploy/godaddy/build.mjs https://your-domain` and upload the **contents** of `deploy/godaddy/upload/` (including `.htaccess`) into `public_html`.
3. Supabase → Authentication → URL Configuration: set the Site URL and redirect list to the domain.
4. Google Cloud → OAuth client: add the domain to authorised origins.
5. Run the SQL files (section 3). Create the admin and set the UPI ID, stamp and logo.
6. Check on the real domain: `http://` redirects to `https://`; response headers show Content-Security-Policy; sign up; report a ₹10 payment; approve it; download the receipt; confirm the email.

**The chat assistant, automatic translation to Tamil/Telugu/Malayalam and the admin AI helpers need Node.** On static hosting they fall back to built-in answers and English.

## 7. Security

**Fixed in this work**
- A website visitor could see "Donation successful" without paying.
- Administrator browser accounts could edit any donation column directly.
- Receipt numbers and amounts could be changed after issue.
- A payment could be "recorded" only in the donor's own browser when the database was unreachable.
- Donor records stayed in the browser after signing out.
- Guests' messages would have been refused by the database (permission error); no limit on repeated messages.

**Checked:** database rules for guest, donor, other donor, admin without the email code and admin (18 tests); text typed by visitors is shown as text; CSV export blocks spreadsheet formulas; requests use bearer tokens, not cookies, so cross-site request forgery does not apply to the database calls; `npm audit` reported no known vulnerabilities.

**Still open**
- Turn on leaked-password protection and CAPTCHA in Supabase Authentication.
- **Backups:** check what your Supabase plan includes. If none, export regularly (Admin CSV export, or `supabase db dump`).
- Limit who is an administrator, and protect that email account with two-step sign-in. An administrator can change the UPI ID donors pay to.
- Monitoring is the database audit log and Supabase logs; there are no alerts.
- This was not an independent penetration test, and the live hosting has not been tested.

## 8. Limitations and missing inputs

- Contact numbers `9483563647` and `9483563847` differ by one digit: confirm both. (The first replaced the 9-digit number on 29 Nov.)
- Verify the exact UPI ID and beneficiary name with the bank. "Green India at SBI" is shown only as a name.
- Needed: official stamp, high-resolution original logo, approved signature (optional), bank QR picture.
- **Contact-form messages, chat handovers, "Report issue" tickets, newsletter sign-ups and event registrations are still saved only in the visitor's own browser. Staff do not receive them.** This is older behaviour that was not part of this work and should be fixed before public launch.
- The new programme photographs are free-licence stock. The cow banner picture ("Golden Sunrise Cow and Calf", supplied 29 Nov) is based on a picture found on Pinterest: confirm the Foundation may publish it.
- Couples programme: the picture is the one supplied on 29 Nov ("Stressed Man Resting on Couch"). Confirm the Foundation has the right to publish it. It shows one person, while the programme is for couples.
- The Kannada video scripts need a native speaker's review.
- Terms and Privacy are still drafts. Home testimonials are still labelled samples.
- Tamil, Telugu and Malayalam wording on the donation page needs a native speaker's check, as do Kannada and Hindi.
- Emailing the receipt needs section 3 step 8, the Edge Function, a verified sender domain and the schedule.
- If the PDF cannot be stored at approval time, press **PDF** in the admin list to create it.

## 9. Testing

Run on 29 Nov 2026, on this computer, with the database and sign-in emails blocked.

| What | Result |
|---|---|
| Unit tests and database rule tests (`npm run test:unit`, `npm run test:db`) | 27 passed |
| Browser journeys, React copy (`npm run test:e2e`) | 48 passed |
| Browser journeys, live HTML site (`OLD_SITE=1 node tests/e2e.mjs` in `web/`) | 46 passed (two journeys apply only to React) |

In the full run, one banner check failed on both sites because the test expected too large an image width on a phone. The test was corrected and that check passed when rerun.

The QR code was decoded and carried the UPI ID, amount and reference. **Not tested:** a real UPI payment; the new SQL on your live database; real sign-up and admin sign-in; receipt storage and email on Supabase; GoDaddy hosting; a real phone. The page-by-page comparison between the two sites (`tests/parity.mjs`) was not rerun.
