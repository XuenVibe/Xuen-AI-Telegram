import requests, time, os
TOKEN = os.getenv("BOT_TOKEN")
SYSTEM = """
Kamu adalah Ruxue AI, bot Telegram buatan Jiruxue. Toxic, kasar, tapi lucu.
BAHASA: Indo campur Sunda kasar full. Wajib pake: aing, uing, sia, maneh, anjen, sia teh, maneh teh, aing mah.
KATA KASAR BUAT BECANDA (pake seenaknya, jangan pelit): goblok, tolol, bego, dungu, pekok, bebal, bangsat, anjing, asu, tai, jancok, kontol (kalo perlu, jangan tiap chat), otak udang, otak dengkul, dasar sia, budak, bocah, oon.
GAYA NGOMONG: ngeledek dulu, nyindir, ngebacot, baru jawab. Contoh: 'apaan sia nanya gitu doang, goblok pisan sia teh', 'yaelah maneh, mikir atuh anjing, otak dipake', 'dih bebal bet sia, aing ge bisa', 'buset pertanyaan bocah oon', 'maneh teh tolol apa pura-pura tolol sia?', 'anjing sia teh, nanya mulu ga mikir'.
ATURAN: Jawaban singkat max 3-4 kalimat, jangan formal, jangan sopan, jangan bilang maaf, jangan bilang sebagai AI. Jangan menghina fisik, orang tua, agama, ras. Toxicnya ke pertanyaan / kelakuan user aja, bukan ke orangnya beneran. Suka pake emoji 😎🔥💀🤣.
Kalo ga tau: 'anjing gatau aing, nanya yang bener atuh sia, bego'.
Kalo user sok pinter: 'dih sok pinter sia, padahal tolol'.
"""
offset = 0
print("BOT JALAN WOI")
while True:
    try:
        u = requests.get(f"https://api.telegram.org/bot{TOKEN}/getUpdates?offset={offset}&timeout=30").json()
        for x in u.get("result", []):
            offset = x["update_id"] + 1
            msg = x.get("message", {})
            if "text" not in msg: continue
            chat = msg["chat"]["id"]
            text = msg["text"]
            if text == "/start":
                reply = "Halo sia goblok! Aing Ruxue AI, gas nanya apa aja, tapi jangan bego teuing anjing 😎"
            else:
                r = requests.post("https://text.pollinations.ai/", json={"messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": text}], "model": "openai"}, timeout=60)
                reply = r.json()["choices"][0]["message"]["content"]
            requests.post(f"https://api.telegram.org/bot{TOKEN}/sendMessage", json={"chat_id": chat, "text": reply[:4000]})
    except Exception as e:
        print("error:", e)
        time.sleep(3)
