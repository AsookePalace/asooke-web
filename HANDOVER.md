# Asòòkè Palace: handover notes

Read this first when picking the project up again. It records how everything is set up, how to deploy, what the
client has asked for and decided, and what is still open. Design and code rules live in `CLAUDE.md` (website)
and `../asooke-api/README.md` (API); this file doesn't repeat them.

**No secrets in this file, ever.** Keys and passwords live only in `/etc/asooke-api.env` on the server and in
Vercel's settings. The owner edits them there; they are never pasted into chat or committed.

Last updated: 29 Dec 2026.

---

## 1. The pieces

| What | Where |
|---|---|
| Website (React 19, Vite, Tailwind v4) | this folder, `/Users/mac/Desktop/code/meta4/design/asooke` |
| API (Express 5, Mongoose) | `/Users/mac/Desktop/code/meta4/design/asooke-api` |
| Live shop | https://asookepalace.com (Vercel) |
| Live API | https://api.asookepalace.com (through Cloudflare, orange cloud) |
| API fallback address | https://direct.asookepalace.com (DNS only, grey cloud, straight to the server; for networks that can't reach Cloudflare) |
| Product photos | Cloudflare R2, served as https://images.asookepalace.com, shown on the site through `/media/…` |
| Database | MongoDB Atlas (cluster in Oregon, US). Nightly backups on the server in `/var/backups/asooke` (14 days kept) |
| Server | Namecheap VPS, `root@159.198.36.3`, Ubuntu, Caddy in front, systemd service `asooke-api` |
| Emails | Resend |
| Payments | Paystack, **live key in use** since Dec 2026 |
| Admin | https://asookepalace.com/admin (email sign-in link, no passwords) |

### Git

- Website: branch `master`, pushed to **two** remotes every time:
  - `sandbox` = github.com/AsookePalace/asooke-web
  - `origin` = github.com/ieadeleke/asooke-palace
- API: **no GitHub remote yet**. It exists only on this Mac (and as built releases on the server).
  To do: create a private repo (e.g. AsookePalace/asooke-api) and push it, so it's backed up.

---

## 2. Deploy commands

### Website (Vercel builds on push)

```bash
cd /Users/mac/Desktop/code/meta4/design/asooke
npx tsc -b && npm run lint          # checks first
git add -A && git commit -m "…"
git push sandbox HEAD:master
git push origin HEAD:master
```

Vercel publishes about 1–2 minutes after the push. Vercel env: `VITE_API_URL=https://api.asookepalace.com`.

### API (to the server)

```bash
cd /Users/mac/Desktop/code/meta4/design/asooke-api
npx tsc --noEmit && npm test        # 117 tests at last count
git add -A && git commit -m "…"
SERVER=root@159.198.36.3 ./deploy/deploy.sh
```

`deploy.sh` installs, runs the tests, builds, sends the release, and only switches over once the new version
answers (otherwise the server stays on the previous one). It prints `Live: release <date-time>`.
`SKIP_TESTS=1` skips tests (don't: they check the money handling).

### On the server

```bash
ssh root@159.198.36.3
nano /etc/asooke-api.env && systemctl restart asooke-api   # change a setting or key
journalctl -u asooke-api -f                                # logs
systemctl status asooke-api
ls /var/backups/asooke                                     # nightly DB backups
```

Releases live in `/opt/asooke-api/releases/…`, with `/opt/asooke-api/current` pointing at the live one.

### One-off database scripts on the server

Write the script locally (scratchpad), then:

```bash
scp script.mjs root@159.198.36.3:/root/
ssh root@159.198.36.3 'cd /root && set -a; . /etc/asooke-api.env; set +a; node script.mjs; rm script.mjs'
```

Inside the script, import from the live build:
`/opt/asooke-api/current/node_modules/mongoose/index.js` and `/opt/asooke-api/current/dist/...`
(for example `dist/services/settings.service.js` with `dist/validation/schemas.js` to change settings the same
way the admin does). Take a backup first for anything that deletes. Always delete the script afterwards.

### Checking the live site

```bash
curl -s https://direct.asookepalace.com/api/v1/storefront   # answers are wrapped in { data: … }
curl -s https://api.asookepalace.com/health
```

---

## 3. Running it locally

```bash
# API on 4100 (port 4000 is the owner's lottery project: don't stop it)
cd /Users/mac/Desktop/code/meta4/design/asooke-api
PORT=4100 API_URL=http://127.0.0.1:4100 npm run dev:local
# (in-memory MongoDB on port 27128 kept in .local-db; the admin sign-in link is printed in the terminal)

# Website on 5181 (5173 is another project)
cd /Users/mac/Desktop/code/meta4/design/asooke
VITE_API_URL=http://127.0.0.1:4100 npx vite --port 5181 --strictPort
```

Browser tests were done with headless Chrome over the DevTools protocol (small `.mjs` scripts in the session
scratchpad, which gets cleared). Fresh browser profile each run, so timings are always "first visit".

---

## 4. Server notes (Caddy and Cloudflare)

- Caddy global option `auto_https ignore_loaded_certs`, so the `direct.` site can get its own Let's Encrypt
  certificate while `api.` uses the Cloudflare Origin certificate.
- `api.` block: Origin certificate plus `import /etc/caddy/cloudflare-only.caddy` (refuses anyone not coming
  through Cloudflare).
- `direct.` block: Let's Encrypt, passes the visitor's address on as `Cf-Connecting-Ip`.
- Firewall (ufw): 80 and 443 open. A monthly cron, `/usr/local/bin/asooke-cloudflare-firewall`, refreshes
  Cloudflare's address list for the Caddy guard.
- See asooke-api `README.md` → "The direct address (Dec 2026)" and `deploy/cloudflare.sh`.

---

## 5. Live settings (in Admin → Settings)

- WhatsApp: 08133931821 (stored as 2348133931821)
- Instagram: https://www.instagram.com/asookepalace
- Store address: **No 31 Odozi Street, beside the Church of Jesus Christ, Ojodu Berger, Ikeja, Lagos**
  (map / directions use "31 Odozi Street, Ojodu, Lagos": landmark words confuse Google). The owner was asked to
  check the Get Directions pin.
- Hours: Monday – Saturday | 9:00 AM – 6:00 PM (WAT)
- Delivery prices: Lagos Mainland 1 (Berger, Ogba, Ikeja, Iju, CMD, Magodo) ₦3,500; Lagos Mainland 2 (Yaba,
  Abule Egba, Onipanu, Ago Palace, Ogudu) ₦4,000; Ikoyi, Chevron, Ajah ₦6,000. Anything else = "Somewhere else"
  (cost to be confirmed, no payment taken at checkout).
- Not set yet: email, aso ebi WhatsApp number, TikTok, Facebook, bank details for transfers.

---

## 6. What was asked for and decided (Dec 2026, in order)

1. **Photo upload 500**: the server's `R2_ACCOUNT_ID` was missing its first character. Fixed on the server.
2. **New category not showing**: by design, categories with no live products are hidden.
3. **Client locked out ("too many requests")**: sign-in limits split: 10 link requests / 15 min,
   30 sign-ins / 15 min.
4. **For Women / For Men removed** at the client's request (pieces are worn by both). Replaced by her own
   categories with sub-categories one level deep. Spellings confirmed: "Buba", "Onjaowu". Header and footer now
   have fixed links Shop · New In · Aso Ebi (`/shop/new`, `/shop/aso-ebi`). A per-category "show in header"
   switch was built and then removed.
5. **Available quantity** per product (required in the editor). At 0 the piece shows "Made to Order" and can
   still be ordered. Stock is taken when an order is placed, returned on cancel. **Per product, not per colour**:
   the client chose this, don't change without asking.
6. **34 "Cotton Alawe" products** added for her (₦24,000, Cotton Asooke › Bundle/Alawe, stock 20, named
   "Cotton Alawe – <colours>"). Nine were later recoloured.
7. **Images not showing on some networks**: photos now go through the site (`/media/*`); the API got the
   `direct.` fallback address (owner added the DNS A record, grey cloud).
8. **Homepage aso ebi row blank**: shows "Latest Pieces" until there are per-guest products.
9. **SEO**: per-page titles, link previews, share images, sitemap, robots.txt, JSON-LD, icons.
   Still for the owner: Google Search Console (submit `/sitemap.xml`) and a Google Business Profile.
10. **Test payment** with the test key (order paid fine), then **DB cleared** for launch (backup taken) and the
    **live Paystack key** switched in by the owner.
11. **Empty /checkout while Paystack loads**: now shows "Taking you to Paystack".
12. **Colours** added in several rounds. Now 38: Gold, Wine, Emerald Green (renamed from "Emerald", its product
    moved over), Coral, Navy, Sky blue, Purple, Green, Ivory, Silver, Black, Orange, Brown, Red, Pink, Beige,
    Royal Blue, Turquoise Blue, Omo Blue, Burnt Orange, Teal Green, Magenta, White, Fuchsia Pink, Mustard Gold,
    Champagne Gold, Multicolor, Mint Green, Lemon, Sage, Onion, Blush Pink, Burgundy, Olive Green, Army Green,
    Yellow, Lilac, Peach. Adding one = the API's `src/config/catalog.ts`, the website's `src/data/catalog.ts`
    (list + `swatchClass`) and a `--color-cloth-*` token in `src/index.css`; then deploy both. Renaming one
    needs the products that use it moved over in the database.
13. **Paging on the server** (the client plans 1,500+ products): shop, search, filters and counts come from the
    API 24 at a time with "Show More"; admin Products 48 per page.
14. **Slow first load from Lagos** (~4.5 s): not the fallback. It's distance: Vercel page, then the site's code,
    then the API via Cloudflare to the far server (~1.3–2 s). Offered, not done: let Cloudflare cache the shop
    data for a minute, or move the server to Europe.
15. **Client corrections (27 Dec)**:
    - Contact form: the "Email or WhatsApp number" field must be a full email (name@domain.com) or a phone
      number (7+ digits); plain names are refused, on the website and the API. Not limited to gmail/yahoo on
      purpose (other providers are real).
    - Store address on the homepage ("Visit Our Store" with map and Get Directions), in the footer, and on
      Contact Us with the map zoomed to it.
    - Checkout: "No payment is taken now" only shows for "Somewhere else (outside Lagos or these areas)" and
      says so; before an area is picked it says to choose one.

### Mistakes to remember

- The Paystack **test** secret key was once printed in the conversation. The owner was told to regenerate it
  (still to confirm). When checking a key, show only its start and length, never the value.
- Don't claim causes without measuring (an ISP-blocking claim and a "fallback" explanation were both wrong).

---

## 7. Still open

- [ ] Create the private GitHub repo for the API and push it (it has no copy anywhere else).
- [ ] Regenerate the leaked Paystack test key.
- [ ] One small real purchase with the live key, then refund it from the admin.
- [ ] Owner to check the Get Directions pin for the store address.
- [ ] Client to read and confirm the help pages (Shipping, Returns, Privacy, Terms).
- [ ] Move Vercel to the Pro plan (Hobby is for non-commercial use).
- [ ] Google Search Console + Google Business Profile.
- [ ] Tidy category names (typed in capitals; "METTALLIC" misspelled).
- [ ] WhatsApp order alerts, once the client's Meta account is ready.
- [ ] Delete the old Paris Atlas cluster and the `MONGODB_URI_OLD` line on the server.
- [ ] Optional: Cloudflare caching for faster first loads.
- [ ] Optional: the owner can set themselves to View only in Admin → Team to stop getting team emails.
- [ ] A React "two children with the same key" warning appeared once in testing and didn't come back; look into
      it if it recurs.
