# Setup & Operations Runbook (`shoply-admin`)

## Local Development

```bash
npm ci
npm run dev
```

Create `.env` (optional — defaults to the live Render backend):
```env
VITE_API_URL=https://shoply-api-7wre.onrender.com/api
VITE_MAPBOX_TOKEN=pk.<YOUR_MAPBOX_PUBLIC_TOKEN>
```

## Checks Before Pushing

```bash
npm run build   # tsc -b && vite build
npm run lint    # oxlint
```

## Deployment (GitHub Pages)

Merging to `main` triggers `.github/workflows/deploy.yml`, which builds `dist/` and deploys to:
https://uchekingsley.github.io/shoply-admin/

### Required GitHub Actions Secret
- **`VITE_MAPBOX_TOKEN`** — Add this under **Repo Settings → Secrets and variables → Actions** so automated GitHub Pages builds keep the interactive Mapbox live fleet map enabled.

## Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Live fleet map shows fallback coordinates instead of map tiles | `VITE_MAPBOX_TOKEN` missing at build time | Set `VITE_MAPBOX_TOKEN` in `.env` (local) or GitHub Actions Secrets (Pages) |
| CORS error in browser console | Origin not in `shoply-api`'s `ALLOWED_ORIGINS` | Add `http://localhost:5173` (local) or `https://uchekingsley.github.io` (prod) to `ALLOWED_ORIGINS` on Render |
| First request takes 30–60s | Render free-tier cold start | Expected; `src/lib/api.ts` uses a 60s timeout |
| `401` on requests | Admin JWT expired | Sign in again at `/login` |
