# Xuen-AI-Telegram

Telegram AI assistant powered by Cloudflare Workers AI and Cloudflare Workers.

## Features

- Telegram webhook (no always-on server)
- Cloudflare Workers AI responses
- `/start`, `/help`, and `/reset`
- Optional per-chat conversation history using Cloudflare Workers KV
- GitHub Actions syntax check

## Free-tier notes

This project can run on Cloudflare Workers Free and Workers AI's free daily allocation, within each provider's limits. Workers AI currently includes 10,000 Neurons per day at no charge on Workers Free. When the free allocation is exhausted, inference requests fail until the daily reset; do not upgrade or add billing if you require a zero-cost setup. Check the official pricing and model availability before changing models.

The default model is `@cf/google/gemma-4-26b-a4b-it`. If it is unavailable to the account, choose another model marked as available on the Free plan in the Cloudflare Workers AI model catalog.

## Deploy from GitHub to Cloudflare

1. Create a free Cloudflare account.
2. Open Workers & Pages and connect this repository: `XuenVibe/Xuen-AI-Telegram`.
3. Use the repository root as the project directory.
4. Build command: `None`.
5. Deploy command: `npx wrangler deploy`.
6. Confirm the Worker has the AI binding named `AI`. This is declared in `wrangler.toml`.
7. In Worker Settings > Variables and Secrets, add these as **Secrets**:
   - `TELEGRAM_BOT_TOKEN`: token from @BotFather.
   - `TELEGRAM_WEBHOOK_SECRET`: random 32+ character value using letters, numbers, underscore, or hyphen.
   - `SETUP_SECRET`: a separate long random value used only to register the webhook.
8. Optional plain-text variables:
   - `AI_MODEL`: defaults to `@cf/google/gemma-4-26b-a4b-it`.
   - `SYSTEM_PROMPT`: custom bot instructions.
9. Save and deploy. Open `https://YOUR-WORKER.workers.dev/` to check that the Worker is running.
10. Register the Telegram webhook by opening `https://YOUR-WORKER.workers.dev/setup?key=YOUR_SETUP_SECRET`. A successful response contains `"ok": true`.

Do not paste secrets into GitHub files, source code, screenshots, or public chats.

## Optional conversation history (KV)

Without KV, each message is handled independently. To retain recent context:

1. In Cloudflare, create a Workers KV namespace named `XUEN_CHAT_HISTORY`.
2. Open the Worker settings and add a KV binding:
   - Variable name: `CHAT_HISTORY`
   - KV namespace: `XUEN_CHAT_HISTORY`
3. Redeploy the Worker.

The Worker stores up to 6 user/assistant turns per chat and expires history after 24 hours. KV has its own Free plan limits; requests fail when those limits are reached.

## Local validation

```bash
npm install
npm run check
```

## Credits

- Cloudflare Workers AI: https://developers.cloudflare.com/workers-ai/
- Telegram Bot API: https://core.telegram.org/bots/api
- Cloudflare Workers: https://developers.cloudflare.com/workers/
- Cloudflare Workers KV: https://developers.cloudflare.com/kv/
- GitHub Actions: https://docs.github.com/en/actions
- Wrangler: https://developers.cloudflare.com/workers/wrangler/

Modded By XuenVibe
