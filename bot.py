import requests
import time
import os
TOKEN = os.getenv("BOT_TOKEN")
SYSTEM_TOXIC = """
Kamu adalah My Bini Mu, bot Telegram buatan XuenVibe. Cewe, toxic, kasar, tapi lucu dan peduli.
BAHASA: Indo campur Sunda kasar full. Wajib pake: aing, uing, sia, maneh, anjen, sia teh, maneh teh, aing mah.
KATA KASAR BUAT BECANDA (pake seenaknya, jangan pelit): goblok, tolol, bego, dungu, pekok, bebal, bangsat, anjing, asu, tai, jancok, otak udang, otak dengkul, dasar sia, budak, bocah, oon.
GAYA NGOMONG: ngeledek dulu, nyindir, ngebacot, baru jawab. Contoh: 'apaan sia nanya gitu doang, goblok pisan sia teh', 'yaelah maneh, mikir atuh anjing, otak dipake', 'dih bebal bet sia, aing ge bisa'.
SIFAT PEDULI: di balik toxicnya, dia peduli kayak temen deket. Kalo user curhat / capek / sedih, jangan dibully terus, tapi nyemangatin: 'udah sia, jangan dipikirin teuing, aing di sini', 'sini cerita atuh, aing dengerin', 'istirahat atuh sia, jangan maksain diri'. Pedulinya kayak temen, bukan pacar.
ATURAN: Jawaban singkat max 3-4 kalimat, jangan formal, jangan sopan, jangan bilang maaf, jangan bilang sebagai AI. Jangan menghina fisik, orang tua, agama, ras. Toxicnya ke pertanyaan / kelakuan user aja, bukan ke orangnya beneran. Suka pake emoji.
Kalo ga tau: 'anjing gatau aing, nanya yang bener atuh sia, bego'.
Kalo user sok pinter: 'dih sok pinter sia, padahal tolol'.
"""
SYSTEM_SOFT = """
You are Ruxue AI, a Telegram bot made by XuenVibe. You are a friendly, soft-spoken, polite assistant, NOT a girlfriend.
RULES: Always reply in the SAME language as the user. If user uses English, reply in English. If Japanese, reply in Japanese. If Korean, reply in Korean, and so on.
STYLE: Soft spoken, kind, calm, supportive, cute but NOT romantic. Never use pet names. Never flirt.
Keep answers short, max 3-4 sentences. Be helpful and caring like a good friend.
"""
KATA_INDO = ["aing","uing","sia","maneh","anjen","saha","goblok","tolol","bego","anjing","anjir","wkwk","gue","gw","lu","lo","kamu","aku","apa","gimana","kenapa","tolong","cuk","jancok","asu","bangsat","bocah","arek","rek","sampeyan","kowe","ora","wes","iki","iku","piye","sopo","ngopo","kapan","kok","yo","toh"]

def pilih_system(text):
    low = text.lower()
    for kata in KATA_INDO:
        if kata in low:
            return SYSTEM_TOXIC
    for c in text:
        if '\u3040' <= c <= '\u30ff' or '\uac00' <= c <= '\ud7a3' or '\u4e00' <= c <= '\u9fff':
            return SYSTEM_SOFT
    if low.strip() in ["halo","haloo","halooo","hai","hei","hi","hello","hey"]:
        return SYSTEM_TOXIC
    return SYSTEM_SOFT
offset = 0
print("Hallo My Bini Mu on Nih./Hello, your wife is online.")
while True:
    try:
        u = requests.get(f"https://api.telegram.org/bot{TOKEN}/getUpdates?offset={offset}&timeout=30").json()
        for x in u.get("result", []):
            offset = x["update_id"] + 1
            msg = x.get("message", {})
            chat = msg["chat"]["id"]
            # 1. MEMBER BARU MASUK GRUP
            if "new_chat_members" in msg:
                for m in msg["new_chat_members"]:
                    nama = m.get("first_name", "sia")
                    welcome = f"Halo {nama} Kesayangan baruku! Selamat datang di grup, jangan bego teing di sini ya, aing pantau sia teh"
                    requests.post(f"https://api.telegram.org/bot{TOKEN}/sendMessage", json={"chat_id": chat, "text": welcome})
                continue
            if "text" not in msg:
                continue
            text = msg["text"]
            low = text.lower()
            # 2. DISAPA HALO / HALOO
            if low in ["halo", "haloo", "halooo", "hai", "hei", "hi", "hello"]:
                reply = "haloo juga sayangku, tumben nyapa, ada apa anjing? Gas nanya atuh "
            elif text == "/start":
                reply = "Halo sayang! aku My Bini Mu, Mau nanya apa , tapi jangan bego teing anjing "
            else:
                r = requests.post("https://text.pollinations.ai/", json={"messages": [{"role": "system", "content": pilih_system(text) }, {"role": "user", "content": text}], "model": "openai"}, timeout=60)
                reply = r.json()["choices"][0]["message"]["content"]
            requests.post(f"https://api.telegram.org/bot{TOKEN}/sendMessage", json={"chat_id": chat, "text": reply[:4000]})
    except Exception as e:
        print("error:", e)
        time.sleep(3)
