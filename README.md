# Xuen-AI-Telegram

Personal AI Telegram bot powered by the OpenAI API.

## Features

- Natural-language Telegram chat
- Per-chat conversation context held in memory
- `/start`, `/help`, and `/reset` commands
- Configurable model and system prompt
- GitHub Actions CI
- Render background-worker deployment template

## Requirements

- Telegram bot token from [@BotFather](https://t.me/BotFather)
- OpenAI API key from [OpenAI API Keys](https://platform.openai.com/api-keys)
- Python 3.12

ChatGPT subscriptions and API billing are separate. API usage may incur charges.

## Run locally

1. Create a virtual environment.
2. Install dependencies: `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and fill in the credentials.
4. Export the variables from `.env` in your shell, then run `python bot.py`.

Never commit `.env`, Telegram tokens, or API keys.

## Deploy

GitHub Actions is used for CI, not as a permanent bot host. Actions runners are temporary and are not suitable for a continuously running Telegram polling process.

The included `render.yaml` describes a Render background worker. Create a new Blueprint deployment from this repository, then add `TELEGRAM_BOT_TOKEN` and `OPENAI_API_KEY` as secret environment variables in the hosting dashboard. Deploy the worker and check its logs.

The Render worker plan may have a cost. Review current pricing before deployment.

## Notes

Conversation context is currently stored in process memory. It is cleared when the worker restarts and is not shared between separate bot instances. Add persistent storage (such as PostgreSQL) before relying on long-term memory.

## Credits

- Telegram Bot API: https://core.telegram.org/bots
- python-telegram-bot: https://python-telegram-bot.org/
- OpenAI API: https://platform.openai.com/docs/
- GitHub Actions: https://docs.github.com/en/actions
- Render: https://render.com/docs

Modded By XuenVibe
