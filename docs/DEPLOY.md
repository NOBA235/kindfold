# Three origins on one persistent host

Use a Linux host with Git, Node 24, npm, systemd and Caddy. This configuration uses a single Node process and one SQLite file. Do not run independent replicas with separate files or place the database on an ephemeral volume.

1. Choose three DNS names you control. Point them to the host. Allow inbound TCP 80 and 443. Keep ports 4100–4102 private. Use a dedicated unprivileged `kindfold` account and group. Place this checkout at `/opt/kindfold`. Verify the path to Node in the unit with `command -v node`.
2. Copy `.env.example` to `/etc/kindfold.env`. Set `NODE_ENV=production`, set `OWNER_ORIGIN`, `HELPER_ORIGIN`, and `ALDER_ORIGIN` to distinct HTTPS origins with no trailing slash, and set `SESSION_DB=/var/lib/kindfold/sessions.sqlite`. Keep the three internal port values as shown. Do not use the sample localhost URLs in production. No server-side model key is required.
3. As the checkout owner, install and build with those exact public origins. Install development dependencies for the build. The generated links, bridge caller lists and network names are fixed at build time.

```sh
cd /opt/kindfold
npm ci --include=dev --include=optional
npm run setup
set -a
. /etc/kindfold.env
set +a
npm run build
npm run check:networks
```

4. Install the service. For a dedicated Caddy configuration, expand the environment references before validation. On a shared host, merge the three site blocks with your existing configuration.

```sh
sudo install -m 0644 deploy/kindfold.service /etc/systemd/system/kindfold.service
sudo systemctl daemon-reload
sudo systemctl enable --now kindfold
caddy adapt --config deploy/Caddyfile --adapter caddyfile > /tmp/kindfold-caddy.json
caddy validate --config /tmp/kindfold-caddy.json
sudo caddy reload --config /tmp/kindfold-caddy.json
```

Persist the expanded configuration in your Caddy service's configured startup file so restarts retain it. Caddy handles TLS. Preserve the public JSON, JS, font and discovery routes, MIME types and CORS headers. Do not add SPA rewrites, frame blocking on the action bridge, link previews, tracking or request-body logging. Keep the more restrictive relay headers. Set a per-client rate limit at the edge for larger audiences. The built-in limit uses the immediate socket address, so proxied visitors can share a bucket.

5. With the production environment loaded on a machine with Chrome, run `npm run check:partners` and `npm run check:pages`. Inspect every result, including the HTTPS check. A dedicated, limited `CONFORMANCE_OTARI_API_KEY` in the checker process enables the real request. Remove it after the run. Repeat the two-browser test manually with the actual hostnames, including denial, redemption and revocation. Local Playwright tests assume the default ports and use scripted router responses.

## Operations

- The production service requires a writable persistent database. Restrict the state directory to the service account. Do not back it up with application logs. Each successful end request deletes its row. New operations reject expired sessions and a 30-second sweep removes expired rows while running. System downtime can delay physical cleanup. Restarting the local in-memory service invalidates its links.
- Browser credentials live only in tab memory. Reloading forfeits the role. If the owner loses the tab, wait for expiry. A lost creation or redemption response may leave an inaccessible session until then. Inspect status before repeating any uncertain change.
- Roll back by rebuilding a previously verified revision with its matching environment, then restarting the service. End active sessions before changing the allowed rule versions.
- This deployment is prepared for a persistent host. A serverless port would need a shared transactional data store and scheduled expiration. Do not deploy only the static directories and expect live invitations to work.
