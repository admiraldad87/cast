# SEO endpoints

This project exposes an SEO API used to fetch metadata for specific site routes.

Endpoints:

- `GET /api/seo/by-route?route=/<path>` — primary API endpoint.
- `GET /seo/by-route?route=/<path>` — compatibility endpoint (server mount + hosting rewrites).

Required query parameter:

- `route` — the site path you want metadata for (include leading `/`). Examples: `/`, `/creeks/some-slug`, `/lures/my-lure`.

Example curl commands:

```bash
curl -i "http://localhost:5000/seo/by-route?route=/"
curl -i "http://localhost:5000/api/seo/by-route?route=/creeks/some-slug"
```

Responses:

- `400` — missing `route` parameter.
- `404` — no SEO settings found for that route.
- `200` — JSON metadata keyed by `title`, `description`, etc.

Hosting rewrites added:

- `public/_redirects` (Netlify): rewrites `/seo/*` → `/api/seo/:splat`.
- `vercel.json` (Vercel): rewrites `/seo/:path*` → `/api/seo/:path*`.

If your hosting provider requires different rewrite formats (nginx, Cloudflare, etc.), add an equivalent rule mapping `/seo/*` to `/api/seo/*`.
