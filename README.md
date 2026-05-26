# DocQuery — PDF Intelligence

A React + Express SPA to upload PDF proposals and ask questions about them.

## How it works

```
Browser → /api/extract → Express proxy → builder-service.schedira.com/document/extract
Browser → /api/query   → Express proxy → builder-service.schedira.com/document/query
```

The Express server acts as a proxy so the Schedira API host allowlist is satisfied
(requests come from your server IP, not the user's browser).

## Quick start

```bash
npm install
npm run build    # build React frontend
npm start        # serve on http://localhost:3001
```

## Development (hot reload)

```bash
npm run dev      # starts both Express (3001) + Vite (5173) concurrently
```

Open http://localhost:5173 — Vite proxies /api/* to the Express server.

## Deploy to a VPS / cloud server

1. Copy all files to your server (excluding node_modules)
2. Run:
   ```bash
   npm install
   npm run build
   npm start
   ```
3. Point a reverse proxy (nginx/caddy) at port 3001
4. **Ask Schedira to whitelist your server's IP** in their API allowlist

## Deploy to Railway / Render / Fly.io

- Set start command: `npm start`
- Build command: `npm run build`
- No env vars needed (API URLs are hardcoded in server.js)

## Deploy to Vercel / Netlify (serverless)

For serverless platforms, move server.js logic to:
- Vercel: `/api/extract.js` and `/api/query.js` as serverless functions
- Netlify: `netlify/functions/extract.js` and `netlify/functions/query.js`
