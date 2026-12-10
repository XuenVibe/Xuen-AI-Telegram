const DEFAULT_SYSTEM_PROMPT =
  "Kamu adalah Xuen AI, asisten AI yang cerdas, jelas, santai, dan membantu. Jawab dalam bahasa yang digunakan pengguna. Jika tidak yakin, katakan dengan jujur.";

const TELEGRAM_API = "https://api.telegram.org";
const DEFAULT_MODEL = "@cf/google/gemma-4-26b-a4b-it";

async function telegram(env, method, payload) {
  const response = await fetch(`${TELEGRAM_API}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(`Telegram API error: ${response.status} ${JSON.stringify(data)}`);
  }
  return data.result;
}

async function sendText(env, chatId, text) {
  const chunks = text.match(/[\\s\\S]{1,4000}/g) || ["AI belum menghasilkan jawaban."];
  for (const chunk of chunks) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: chunk });
  }
}

async function answerWithCloudflareAI(env, history, prompt) {
  const messages = [
    { role: "system", content: env.SYSTEM_PROMPT || DEFAULT_SYSTEM_PROMPT },
    ...history,
    { role: "user", content: prompt },
  ];
  const result = await env.AI.run(env.AI_MODEL || DEFAULT_MODEL, {
    messages,
    max_tokens: 1200,
    temperature: 0.7,
  });
  const answer = (result?.response || result?.output_text || "").trim();
  if (!answer) throw new Error("Cloudflare AI tidak mengembalikan teks. Coba kirim ulang.");
  return answer;
}

async function handleUpdate(update, env) {
  const message = update.message;
  if (!message?.text || !message.chat?.id) return;
  const chatId = String(message.chat.id);
  const text = message.text.trim();
  if (!text) return;

  if (text === "/start") {
    await sendText(env, chatId, "Halo! Gw Xuen AI. Kirim pesan untuk mulai ngobrol.\n\n/start - mulai bot\n/help - bantuan\n/reset - hapus riwayat chat");
    return;
  }
  if (text === "/help") {
    await sendText(env, chatId, "Kirim pesan teks dan gw akan menjawab menggunakan Cloudflare Workers AI.\n/reset menghapus riwayat percakapan chat ini.");
    return;
  }
  if (text === "/reset") {
    if (env.CHAT_HISTORY) await env.CHAT_HISTORY.delete(chatId);
    await sendText(env, chatId, "Riwayat percakapan sudah direset.");
    return;
  }
  if (text.startsWith("/")) return;

  try {
    await telegram(env, "sendChatAction", { chat_id: chatId, action: "typing" });
    const history = env.CHAT_HISTORY
      ? ((await env.CHAT_HISTORY.get(chatId, "json")) || [])
      : [];
    const answer = await answerWithCloudflareAI(env, history, text);
    if (env.CHAT_HISTORY) {
      const nextHistory = [
        ...history,
        { role: "user", content: text },
        { role: "assistant", content: answer },
      ].slice(-12);
      await env.CHAT_HISTORY.put(chatId, JSON.stringify(nextHistory), {
        expirationTtl: 60 * 60 * 24,
      });
    }
    await sendText(env, chatId, answer);
  } catch (error) {
    console.error("Message handling failed:", error);
    if (error.status === 429) {
      await sendText(env, chatId, "Kuota atau batas permintaan Cloudflare Workers AI sedang habis. Tunggu sampai kuota direset, lalu coba lagi.");
    } else {
      await sendText(env, chatId, "Ada gangguan saat menghubungi AI. Coba lagi sebentar. Periksa Workers Logs jika masalah berlanjut.");
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Xuen AI Telegram Worker is running.", { status: 200 });
    }

    if (request.method === "GET" && url.pathname === "/setup") {
      const setupKey = url.searchParams.get("key");
      if (!env.SETUP_SECRET || setupKey !== env.SETUP_SECRET) {
        return Response.json({
          error: "Unauthorized",
          setup_secret_configured: Boolean(env.SETUP_SECRET),
          setup_key_received: Boolean(setupKey),
          setup_key_matches: Boolean(env.SETUP_SECRET && setupKey === env.SETUP_SECRET),
        }, { status: 401 });
      }
      if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response("Missing Telegram secrets.", { status: 500 });
      }
      const webhookUrl = `${url.origin}/webhook`;
      const result = await telegram(env, "setWebhook", {
        url: webhookUrl,
        secret_token: env.TELEGRAM_WEBHOOK_SECRET,
        allowed_updates: ["message"],
        drop_pending_updates: true,
      });
      return Response.json({ ok: true, webhook: webhookUrl, telegram_result: result });
    }

    if (request.method === "POST" && url.pathname === "/webhook") {
      if (!env.TELEGRAM_BOT_TOKEN || !env.AI) {
        return new Response("Worker secrets or AI binding are not configured.", { status: 500 });
      }
      const suppliedSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (!env.TELEGRAM_WEBHOOK_SECRET || suppliedSecret !== env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response("Unauthorized", { status: 401 });
      }
      let update;
      try {
        update = await request.json();
      } catch {
        return new Response("Bad Request", { status: 400 });
      }
      await handleUpdate(update, env);
      return new Response("OK");
    }

    return new Response("Not Found", { status: 404 });
  },
};
