import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const update = await req.json();
    const message = update.message;
    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = String(process.env.TELEGRAM_CHAT_ID || "");
    const senderId = String(message.chat.id);
    const text = (message.text || "").trim();
    const tgUrl = ["https:", "", "api.telegram.org", `bot${token}`, "sendMessage"].join("/");

    const sendMsg = async (targetId: string, msgText: string) => {
      await fetch(tgUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: targetId,
          text: msgText,
          parse_mode: "HTML",
        }),
      });
    };

    if (senderId === adminChatId && text.startsWith("/kirim ")) {
      const parts = text.split(/\s+/);
      if (parts.length >= 3) {
        const targetUserId = parts[1];
        const accCode = parts[2].toUpperCase();
        await sendMsg(
          targetUserId,
          `✅ <b>Pembayaran Terverifikasi!</b>\n\nBerikut adalah Kode Konfirmasi Anda:\n<code>${accCode}</code>\n\n<i>Ketuk kode di atas untuk menyalin, lalu tempel ke kolom Kode ACC di website untuk mencairkan saldo.</i>`
        );
        await sendMsg(adminChatId, `✔️ Kode <code>${accCode}</code> berhasil dikirim ke pengguna (<code>${targetUserId}</code>).`);
      }
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith("/start")) {
      const param = text.replace("/start", "").trim();
      const username = message.from?.first_name || "Pengguna";

      if (param && param.startsWith("DEP-")) {
        await sendMsg(
          senderId,
          `Halo <b>${username}</b> 👋\n\nPermintaan klaim deposit untuk ID <code>${param}</code> telah diterima.\n\n📸 <b>Silakan kirim foto bukti transfer</b> di chat ini agar admin segera mengirimkan <b>Kode ACC</b> Anda.`
        );

        if (adminChatId && senderId !== adminChatId) {
          await sendMsg(
            adminChatId,
            `💬 <b>USER MEMINTA KODE ACC</b>\nNama: <b>${username}</b>\nUser ID: <code>${senderId}</code>\nID Deposit: <code>${param}</code>\n\nJika transfer sudah masuk, ketuk & kirim perintah ini:\n<code>/kirim ${senderId} KODE_ACC</code>`
          );
        }
      } else {
        await sendMsg(
          senderId,
          `Selamat datang di <b>Live Chat Bot Multi Trading</b>! Silakan kirim foto bukti transfer atau ID Deposit Anda.`
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (message.photo && senderId !== adminChatId && adminChatId) {
      const username = message.from?.first_name || "Pengguna";
      const fileId = message.photo[message.photo.length - 1].file_id;
      const photoUrl = ["https:", "", "api.telegram.org", `bot${token}`, "sendPhoto"].join("/");

      await fetch(photoUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: adminChatId,
          photo: fileId,
          caption: `📸 <b>Bukti Transfer dari ${username}</b>\nUser ID: <code>${senderId}</code>\n\nBalas dengan:\n<code>/kirim ${senderId} ACC-XXXXXX</code>`,
          parse_mode: "HTML",
        }),
      });

      await sendMsg(senderId, `⏳ Bukti transfer diterima! Mohon tunggu sebentar, admin sedang mengecek mutasi masuk.`);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: true });
  }
}

export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const webhookUrl = ["https:", "", "multi-traiding.vercel.app", "api", "telegram-webhook"].join("/");
  const api = ["https:", "", "api.telegram.org", `bot${token}`, `setWebhook?url=${webhookUrl}`].join("/");
  const res = await fetch(api);
  const data = await res.json();
  return NextResponse.json(data);
}
