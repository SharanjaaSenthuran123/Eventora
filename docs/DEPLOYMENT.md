# Deployment — Eventora (Static / localStorage)

Eventora is a **static multi-page app** with no build step. Deploy the `public/` folder to any static host.

## Local development

```bash
npx serve public
```

Open http://localhost:3000 (or the port shown).

To reset demo data, clear site localStorage in DevTools → Application → Local Storage.

## Netlify

1. Connect your repository.
2. **Build command:** (leave empty)
3. **Publish directory:** `public`
4. Add `_redirects` in `public/` for SPA-style 404 handling:

```
/*    /404.html   404
```

## Vercel

1. Import project.
2. Set **Root Directory** to `public` or configure:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/$1" }]
}
```

## GitHub Pages

1. Push `public/` contents to `gh-pages` branch, or use GitHub Actions:

```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: JamesIves/github-pages-deploy-action@v4
        with:
          folder: public
```

2. Enable Pages from the `gh-pages` branch.

## Notes

- **No backend required** — all data lives in the browser `localStorage`.
- **HTTPS** recommended for PWA service worker and camera QR scanner.
- Firebase files (`firebase.json`, `functions/`) remain in the repo but are **unused** by this build.
