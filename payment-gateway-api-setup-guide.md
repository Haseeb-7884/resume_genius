# Getting API Keys: Safepay, JazzCash, Easypaisa

Each of these requires *your own* business signup and KYC — none of this can be done on your behalf. Below is exactly what to do for each.

## 1. Safepay (cards — Visa/Mastercard, and NayaPay/SadaPay debit cards route through it)

**Step 1 — Sandbox (free, instant, no approval needed):**
1. Go to the Safepay sandbox site: https://sandbox.api.getsafepay.com/
2. Sign up with any email + password + your store/business name.
3. Verify your email (check spam if it doesn't arrive).
4. In the dashboard, go to **Developers → API**. You'll see two keys immediately:
   - **API Key** (public — safe to expose in frontend code)
   - **Secret API Key** (private — server-side only, never in frontend code)
5. Use these to build and test the whole checkout flow with dummy card numbers — no real money moves.

**Step 2 — Production (real payments):**
1. Sign up separately at the production site: https://www.getsafepay.com/ (a Sandbox account does NOT carry over — it's a second signup).
2. After signup, the dashboard shows a red **"Complete your onboarding"** banner. Click it and fill the **Merchant Onboarding Form**.
3. You'll need to submit KYC documents — expect to prepare: CNIC, business registration/proof (or freelancer proof if solo), bank account details for settlement, and your website URL. Safepay's docs list the exact set under "documents you need to provide."
4. Safepay is required by the State Bank of Pakistan to verify this before enabling live payments — expect ~48 hours turnaround, sometimes longer.
5. Once approved, go to **Developers → API** in the Production dashboard for your live API key + secret key. Swap these in for the sandbox ones — no code changes needed, just env vars.

Support: support@getsafepay.com

## 2. JazzCash (mobile wallet)

**Step 1 — Sandbox:**
1. Go to https://sandbox.jazzcash.com.pk/ and self-register for a sandbox account.
2. You'll receive: **Merchant ID**, **Password**, **Integrity Salt / Hash Key**, plus sandbox and production API URLs.
3. Sandbox docs (transaction request/response formats, hash generation) are at the same domain under "Sandbox Documentation."

**Step 2 — Production:**
1. A live JazzCash merchant account requires a separate application directly with JazzCash — this is a business agreement (their compliance/business team reviews your use case and documents), not a self-serve signup.
2. You'll need business registration docs and a settlement bank account.
3. Once approved, you get production Merchant ID/Password/Salt, structurally identical to sandbox — same integration code, different credentials and URL.

Since this is a direct bank/telco relationship rather than a self-serve API console, expect this to take longer than Safepay's process — budget more lead time if you want it live soon.

## 3. Easypaisa (mobile wallet)

There are two different paths depending on what you actually need:

**Path A — Instant QR merchant account (fast, but QR/payment-link based, not a full checkout API):**
1. Go to https://easypaisa.com.pk/become-easypaisa-merchant/
2. Click "Become an Easypaisa Merchant" → Accept & Continue.
3. Fill the KYC form (minimal — CNIC-level) and submit.
4. Approval is near-instant (their own claim: "2-3 minutes"), giving you a dashboard, a QR code, and a payment link you can share — good for a "pay via link" flow, not a drop-in website checkout form.

**Path B — Full REST API merchant integration (what you'd want for a real checkout form like the one already built):**
1. This requires a direct merchant relationship application with Easypaisa (through their business/merchant integration team), since it needs their REST API credentials, not just the QR dashboard.
2. Contact Easypaisa's merchant services team via the link above or their business support line to start the API onboarding conversation — this isn't a self-serve signup like Safepay's sandbox.
3. Once approved you'll receive API credentials plus IPN (webhook) configuration in their merchant portal, under Account Settings → IPN Attributes — this is what your server listens to for payment confirmations.

## Practical recommendation for sequencing

Start with Safepay's sandbox today — it's the only one of the three you can be testing against within minutes, with zero approval wait. Kick off JazzCash's sandbox registration and the Easypaisa merchant conversation in parallel, since those have longer, less predictable approval timelines, so they're not blocking your development in the meantime.

## Security reminder (already true of this codebase, keep it true going forward)

- Secret keys (Safepay Secret API Key, JazzCash Integrity Salt, any Easypaisa server credential) go in server-side env vars only — never in `NEXT_PUBLIC_*` vars, never sent to the browser.
- `/api/payments/initiate` already requires a valid server-side session (`getSessionFromRequest`) before processing anything — keep that check on any new payment route you add.
- When you wire in a real gateway: the client should only ever receive a short-lived checkout token/session ID, never see your secret key. Any webhook (JazzCash, Easypaisa IPN, Safepay callback) must have its signature verified server-side before you trust it to mark an order as paid — don't trust a client-side "success" redirect alone.
