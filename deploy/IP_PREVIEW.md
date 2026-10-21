# Temporary public HTTPS IP preview

Use this only with the owner-authorized dev/test database while domain DNS is repaired. It does not activate Model B or close production gates.

Current VPS preview: `https://103.77.209.11`. The frontend uses a relative `/api` bundle exported from `mamihub-frontend-ssh-preview`; Caddy proxies those requests to the existing backend. The regular domain bundle still uses `https://api.mamihub.shop/api`.

Required files on the VPS:

- `.env.production`, permissions600, with `PREVIEW_IP` set to the owned public IP.
- `deploy/ip-preview-dist/`, containing the relative-API frontend build. This is a generated artifact, not source.
- `deploy/Caddyfile.ip-preview`, which imports the regular domain configuration.

Start or update the stack with both Compose files:

```sh
docker compose --env-file .env.production -f compose.production.yml -f compose.ip-preview.yml up -d --wait
```

The explicit ACME `shortlived` profile requests a public Let's Encrypt IP certificate. Caddy manages renewal in the persistent `caddy_data` volume. `default_sni` selects the IP certificate for browsers that omit SNI for IP literals. Do not bypass TLS validation.

Observed verification: trusted browser HTTPS, homepage rendering, public catalog API200, login form, unauthenticated Orders401 with no-store, and docs404. No checkout, email, paid provider, or business writes were executed by this smoke check. An initial browser SSL protocol failure was corrected by adding `default_sni` and rerunning the real checks.

Google OAuth requires a supported hostname, so use the domain for Google sign-in. Email links still use the configured `FRONTEND_URL`; links to the domain remain dependent on repairing its DNS. This preview is not proof of those provider flows.

After the owner confirms domain DNS/HTTPS is ready, remove the IP overlay by starting the regular Compose file. No database reset or reverse migration is needed.
