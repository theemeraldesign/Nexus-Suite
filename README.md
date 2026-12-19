# Nexus Suite

## Deploy (Cloudflare Pages)
1. Connect this repo in Workers & Pages (Pages).
2. Build command `npm run build`, output `dist`.
3. Settings > Variables and Secrets: add `PAKI_API_KEY`, `DAVID_CYRIL_API_KEY`, and `HEAVSTAL_API_KEY`, then redeploy.

`DAVID_CYRIL_API_KEY` enables the new mailbox, SMS, WhatsApp reaction, and social boost integrations. `HEAVSTAL_API_KEY` enables Website to APK. Never commit these keys.

## Run locally
`npm install && npm run build`, then put the required keys in `.dev.vars` before running `npx wrangler pages dev dist`:

```env
PAKI_API_KEY=...
DAVID_CYRIL_API_KEY=...
HEAVSTAL_API_KEY=...
```
