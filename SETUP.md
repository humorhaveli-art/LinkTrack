# LinkTrack setup and deployment

## 1. Vercel project
1. Import this GitHub repository into Vercel: https://github.com/humorhaveli-art/LinkTrack
2. Framework preset: Vite.
3. Build command: `npm run build`; output directory: `dist`; install command: `npm install`.
4. Deploy once from Vercel to initialize the project.

## 2. Upstash Redis and Vercel environment variables
Create an Upstash Redis database (the REST API option) and add these variables in Vercel → Project → Settings → Environment Variables:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `ADMIN_API_KEY` — generate a long random secret; never commit it.
- `PUBLIC_BASE_URL` — your deployed Vercel URL or custom domain, without a trailing slash.

Redeploy after adding the variables.

## 3. GitHub Actions deployment (optional)
The included workflow builds on every push to `main` and deploys to Vercel when these repository Actions secrets are configured:
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

You can initially deploy directly from Vercel's Git integration. GitHub Actions deployment is optional and requires the three secrets above.

## 4. Test
- Open `https://YOUR_DOMAIN/api/health` and confirm storage is connected.
- Open the dashboard and enter your `ADMIN_API_KEY`.
- Create a test destination link and open its `/s/slug` URL in a private tab.
- Return to the dashboard and refresh analytics.

## Security and product caveats
- This MVP uses one shared admin key, not multi-user authentication. Do not share it.
- The dashboard stores the admin key in browser localStorage. Use only on a trusted device.
- Vercel geo headers may not provide city in every deployment configuration. City is approximate IP-based geography, never GPS.
- Click metadata and a pseudonymous first-party cookie hash are stored; raw IP addresses and Instagram identities are not stored.
- Add a privacy notice before public commercial use and review applicable laws and provider terms.
- Production SaaS should add user accounts, per-user ownership, rate limiting, bot filtering, abuse reporting, data retention controls, and billing.
