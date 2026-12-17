# Nexus Suite

## Deploy (Cloudflare Pages)
1. Connect this repo in Workers & Pages (Pages).
2. Build command `npm run build`, output `dist`.
3. Settings > Variables and Secrets: add secret `PAKI_API_KEY`, then redeploy.

Never commit the key.

## Run locally
`npm install && npm run build`, put `PAKI_API_KEY=...` in `.dev.vars`, then `npx wrangler pages dev dist`.
