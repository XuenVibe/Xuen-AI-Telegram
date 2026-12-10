# Xuen-AI-Telegram

Telegram AI assistant powered by the Gemini API and Cloudflare Workers.

## Features

- Telegram webhook (no always-on server)
- Gemini API responses
- `/start`, `/help`, and `/reset`
- Optional per-chat conversation history using Cloudflare Workers KV
- GitHub Actions syntax check

## Free-tier notes

This project is designed to run on Cloudflare Workers Free and the Gemini API Free Tier, within each provider's limits. Free access is not guaranteed for every Google account or project. Check the project's status and model quota in Google AI Studio before using it. Do not enable billing or upgrade if you require a zero-cost setup.

If Gemini returns HTTP 429, the model/project quota is temporarily exhausted. If it returns HTTP 403, the project may not be eligible for Gemini API Free Tier or the selected model may not be available to it.

## Deploy from GitHub to Cloudflare

1. Create a free Cloudflare account.
2. Open Workers & Pages and create a Worker from the GitHub repository `XuenVibe/Xuen-AI-Telegram`.
3. Use the repository root as the project directory.
4. Build command: `npm install`.
5. Deploy command: `npm run deploy`.
6. In the Worker settings, add these as **Secrets**:
   - `TELEGRAM_BOT_TOKEN`: token from @BotFather.
   - `GEMINI_API_KEY`: key from Google AI Studio.
   - `TELEGRAM_WEBHOOK_SECRET`: random 32+ character value using letters, numbers, underscore, or hyphen.
   - `SETUP_SECRET`: a separate long random value used only to register the webhook.
7. Optional plain-text variables:
   - `GEMINI_MODEL`: defaults to `gemini-3.5-flash-lite`. Use a model shown as available to the project in AI Studio.
   - `SYSTEM_PROMPT`: custom bot instructions.
8. Save and deploy. Open `https://YOUR-WORKER.workers.dev/` to check that the Worker is running.
9. Register the Telegram webhook by opening `https://YOUR-WORKER.workers.dev/setup?key=YOUR_SETUP_SECRET`. A successful response contains `"ok": true`.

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

- Google Gemini API: https://ai.google.dev/gemini-api/docs
- Telegram Bot API: https://core.telegram.org/bots/api
- Cloudflare Workers: https://developers.cloudflare.com/workers/
- Cloudflare Workers KV: https://developers.cloudflare.com/kv/
- GitHub Actions: https://docs.github.com/en/actions
- Wrangler: https://developers.cloudflare.com/workers/wrangler/

Modded By XuenVibe
