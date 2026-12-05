# Portoku multi-customer deployment

## Architecture
- One repository: `bulbule/portoku.pro`
- Main marketing site: repository root
- Customer sites: `customers/<slug>/index.html`
- Edge router: Cloudflare Worker in `worker/src/index.js`
- Example hostnames: `yazka.portoku.pro`, `sudutcerita.portoku.pro`

The Worker maps a hostname to a folder in this repository and serves files from the public GitHub raw content endpoint. Only slugs listed in `CUSTOMERS` in the Worker are published.

## Add a customer
1. Create `customers/<slug>/index.html`.
2. Put that customer's assets in `customers/<slug>/assets/` (or another folder referenced by the HTML).
3. Add `<slug>: "customers/<slug>"` to `CUSTOMERS` in `worker/src/index.js`.
4. Commit to `main`. Once Cloudflare secrets and routes are configured, GitHub Actions deploys the Worker automatically.

## Required GitHub Actions secrets
In GitHub repository Settings > Secrets and variables > Actions, add:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The API token needs permission to deploy Workers. Initial route creation also requires Workers Routes Write for the zone; creating a new Worker may require account-level Workers administration permission. Do not paste tokens into source files or chat.

## Safe DNS migration checklist
Do not change nameservers until the current DNS zone has been copied and checked in Cloudflare:
1. Add `portoku.pro` to Cloudflare.
2. Review the DNS scan against Hostinger's current DNS records. Preserve MX, TXT (SPF/DKIM/DMARC), verification and any other mail/service records.
3. Add/confirm the apex and wildcard DNS records needed for proxied Worker routes. The wildcard record must be proxied (orange cloud).
4. Set SSL/TLS encryption mode to Full (strict) where the origin supports it; Worker route requests are served at Cloudflare edge.
5. Add the GitHub Actions secrets and run the Worker deployment.
6. Test the Worker on a temporary hostname or preview before switching production traffic.
7. At Hostinger, replace the domain nameservers with the exact two nameservers Cloudflare assigns to this zone. Do not use nameservers copied from another domain/account.
8. Wait for Cloudflare to show the zone as Active. Verify the apex, www, wildcard customer hosts, email delivery, and HTTPS.
9. Only after the Worker serves the production root successfully, remove the GitHub Pages custom-domain binding / CNAME file if no longer needed.

## Current customer slugs
- `yazka`
- `sudutcerita`
- `rakatest123`
- `faishal`

## Important
The customer pages and their media must be committed under their matching customer folders. The Worker configuration alone does not upload ZIP assets or create Cloudflare DNS records.
