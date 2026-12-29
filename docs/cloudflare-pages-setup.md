# Deploying the new site to Cloudflare Pages

The static site lives in `site/` — plain HTML/CSS/JS, no build step required.

## 1. Deploy (free, no card required)

1. Sign up / log in at https://dash.cloudflare.com
2. Go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Authorize Cloudflare to access the `CWinMarketing/SmokeyMountain` GitHub repo and select it.
4. Build settings:
   - **Production branch:** `claude/smokey-mountain-redesign-e6h7ql` (`main` does not have the site yet)
   - **Framework preset:** None
   - **Build command:** (leave blank)
   - **Build output directory:** `site`
5. Deploy. Cloudflare gives you a temporary URL like `smokeymountain.pages.dev` — use this
   to test everything before touching your real domain.

## 2. Before going live

- The Shop page button points to the Printify store: https://smr-shop.printify.me/
- Fill the gaps listed in `docs/site-assets.md`.

## 3. Point the domain at it (do this last, after testing)

The domain is managed in Wix. An apex domain (`smokey-mountain-racing.com`) on Pages needs
its nameservers on Cloudflare; a subdomain (`www`) only needs a CNAME record.

1. In Wix, open Domains and note whether the domain was bought through Wix, and whether
   you can change its nameservers. Export the DNS records first (email records especially).
2. Add the domain to Cloudflare as a zone and check the imported DNS records.
3. Change the nameservers to the two Cloudflare gives you. If Wix will not allow that,
   transfer the domain: Domain Actions → Transfer away from Wix, then give the emailed
   authorization code to the new registrar.
4. In the Pages project → Custom domains, add `www.smokey-mountain-racing.com` and
   `smokey-mountain-racing.com`.
5. Keep the Wix plan active until the new site is confirmed working on the domain.
