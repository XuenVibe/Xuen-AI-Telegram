const DEFAULT_SYSTEM_PROMPT =
  "Kamu adalah Xuen AI, asisten AI yang cerdas, jelas, santai, dan membantu. Jawab dalam bahasa yang digunakan pengguna. Jika tidak yakin, katakan dengan jujur.";

const TELEGRAM_API = "https://api.telegram.org";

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

async function answerWithGemini(env, history, prompt) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const contents = [
    ...history,
    { role: "user", parts: [{ text: prompt }] },
  ];
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: env.SYSTEM_PROMPT || DEFAULT_SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: { maxOutputTokens: 1200, temperature: 0.7 },
      }),
    },
  );
  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message || "Gemini API gagal memproses permintaan.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  const text = (data.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini tidak mengembalikan teks. Coba kirim ulang.");
  return text;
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
    await sendText(env, chatId, "Kirim pesan teks dan gw akan menjawab menggunakan Gemini.\n/reset menghapus riwayat percakapan chat ini.");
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
    const answer = await answerWithGemini(env, history, text);
    if (env.CHAT_HISTORY) {
      const nextHistory = [
        ...history,
        { role: "user", parts: [{ text }] },
        { role: "model", parts: [{ text: answer }] },
      ].slice(-12);
      await env.CHAT_HISTORY.put(chatId, JSON.stringify(nextHistory), {
        expirationTtl: 60 * 60 * 24,
      });
    }
    await sendText(env, chatId, answer);
  } catch (error) {
    console.error("Message handling failed:", error);
    if (error.status === 429) {
      await sendText(env, chatId, "Kuota atau batas permintaan Gemini sedang habis. Tunggu sampai kuota direset, lalu coba lagi.");
    } else if (error.status === 403) {
      await sendText(env, chatId, "Project Gemini ini belum mendapat akses API. Periksa status Free Tier dan akses model di Google AI Studio. Jangan aktifkan billing jika ingin tetap gratis.");
    } else {
      await sendText(env, chatId, "Ada gangguan saat menghubungi AI. Coba lagi sebentar.");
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
      if (!env.SETUP_SECRET || url.searchParams.get("key") !== env.SETUP_SECRET) {
        return new Response("Unauthorized", { status: 401 });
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
      if (!env.TELEGRAM_BOT_TOKEN || !env.GEMINI_API_KEY) {
        return new Response("Worker secrets are not configured.", { status: 500 });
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
