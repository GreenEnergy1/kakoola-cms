# Deployment

Kakoola CMS is a static HTML/CSS/JavaScript site with serverless endpoints. The same source tree supports Netlify (production) and Vercel (preview/testing).

## Required environment variables

Set these on **both** providers:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon/publishable key |
| `R2_ENDPOINT` | Cloudflare R2 S3-compatible endpoint |
| `R2_ACCESS_KEY_ID` | R2 access key ID |
| `R2_SECRET_ACCESS_KEY` | R2 secret access key |
| `R2_BUCKET` | R2 bucket name |
| `R2_PUBLIC_URL` | Public base URL for uploaded media |

The Supabase URL and anon key are written into `dist/js/config.js` during the build because they are public browser configuration. R2 credentials remain server-side and must never be added to browser code or committed files.

## Netlify — production

- Base directory: repository root
- Build command: `npm run build` (also defined in `netlify.toml`)
- Publish directory: `dist`
- Functions directory: `netlify/functions`
- Edge Functions directory: `netlify/edge-functions`

The existing Netlify function and Edge Function remain the production implementations. The admin upload client first tries the Vercel API route, then falls back to the Netlify function.

## Vercel — preview/testing

1. Import `GreenEnergy1/kakoola-cms` and use the repository root as the Root Directory.
2. Framework Preset: **Other**.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Add all seven environment variables above to the **Preview** environment. Add them to Development too if using `vercel dev`.
6. Deploy a preview. Do not promote it to production; Netlify remains the production host.

`vercel.json` contains the route rewrites, cache headers, and static output configuration. The build copies only public site files into `dist/`, keeping deployment source and server-only files out of the static output. The `api/` directory contains Vercel Node.js functions for:

- `/api/r2-presign` — authenticated Cloudflare R2 upload signing.
- `/api/og-post` — server-rendered Open Graph metadata for `/blog/:slug`.

## Local build check

With the two Supabase variables set, run:

```sh
npm install
npm run build
node --check api/r2-presign.js
node --check api/og-post.js
```

The build fails early if the Supabase browser configuration is missing. Generated `dist/` output is ignored by Git and should not be committed.
