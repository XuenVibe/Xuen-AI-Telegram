import logging
import os
from collections import defaultdict, deque

from openai import AsyncOpenAI
from telegram import Update
from telegram.constants import ChatAction
from telegram.ext import Application, CommandHandler, MessageHandler, ContextTypes, filters

logging.basicConfig(
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    level=os.getenv("LOG_LEVEL", "INFO"),
)
log = logging.getLogger("xuen-ai")

TELEGRAM_BOT_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
OPENAI_API_KEY = os.environ["OPENAI_API_KEY"]
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
SYSTEM_PROMPT = os.getenv(
    "SYSTEM_PROMPT",
    "Kamu adalah Xuen AI, asisten AI yang cerdas, jelas, santai, dan membantu. "
    "Jawab dalam bahasa yang digunakan pengguna. Jika tidak yakin, katakan dengan jujur."
)
MAX_HISTORY = int(os.getenv("MAX_HISTORY", "20"))
MAX_OUTPUT_TOKENS = int(os.getenv("MAX_OUTPUT_TOKENS", "900"))

client = AsyncOpenAI(api_key=OPENAI_API_KEY)
histories = defaultdict(lambda: deque(maxlen=MAX_HISTORY))


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await update.message.reply_text(
        "Halo! Gw Xuen AI. Kirim pesan apa saja untuk mulai ngobrol.\n\n"
        "Perintah:\n/start - mulai bot\n/help - bantuan\n/reset - hapus konteks chat ini"
    )


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await update.message.reply_text(
        "Kirim pesan teks dan gw akan menjawab menggunakan AI.\n"
        "/reset menghapus riwayat percakapan sementara untuk chat ini."
    )


async def reset(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    histories.pop(update.effective_chat.id, None)
    await update.message.reply_text("Konteks percakapan chat ini sudah direset.")


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not update.message or not update.message.text:
        return

    chat_id = update.effective_chat.id
    user_text = update.message.text.strip()
    if not user_text:
        return

    history = histories[chat_id]
    input_messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    input_messages.extend(list(history))
    input_messages.append({"role": "user", "content": user_text})

    await context.bot.send_chat_action(chat_id=chat_id, action=ChatAction.TYPING)
    try:
        response = await client.responses.create(
            model=OPENAI_MODEL,
            input=input_messages,
            max_output_tokens=MAX_OUTPUT_TOKENS,
        )
        answer = (response.output_text or "").strip()
        if not answer:
            answer = "AI belum menghasilkan jawaban. Coba kirim ulang pesanmu."

        history.append({"role": "user", "content": user_text})
        history.append({"role": "assistant", "content": answer})

        # Telegram message text limit is 4096 characters.
        for start_index in range(0, len(answer), 4000):
            await update.message.reply_text(answer[start_index:start_index + 4000])
    except Exception:
        log.exception("Failed to process message")
        await update.message.reply_text(
            "Ada gangguan saat menghubungi AI. Coba lagi sebentar."
        )


def main() -> None:
    app = Application.builder().token(TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(CommandHandler("reset", reset))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))
    log.info("Xuen AI Telegram bot is starting with model %s", OPENAI_MODEL)
    app.run_polling(drop_pending_updates=True)


if __name__ == "__main__":
    main()
