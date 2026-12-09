import { NextResponse } from "next/server";
import crypto from "crypto";

function generateAccCode(amount: number) {
  const secret = process.env.TELEGRAM_BOT_TOKEN || "default_secret";
  const nonce = crypto.randomBytes(2).toString("hex").toUpperCase();
  const payload = `${amount}-${nonce}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 6).toUpperCase();
  return `ACC-${amount}-${nonce}-${sig}`;
}

export async function POST(req: Request) {
  try {
    const update = await req.json();
    const message = update.message;
    if (!message) return NextResponse.json({ ok: true });

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = String(process.env.TELEGRAM_CHAT_ID || "");
    const senderId = String(message.chat.id);
    const text = (message.text || "").trim();
    const baseApi = ["https://", "api.telegram.org", `/bot${token}`].join("");

    const sendMsg = async (targetId: string, msgText: string) => {
      await fetch(`${baseApi}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: targetId, text: msgText, parse_mode: "HTML" }),
      });
    };

    // Perintah Admin: /kirim <userId> <nominal>
    if (senderId === adminChatId && text.startsWith("/kirim ")) {
      const parts = text.split(/\s+/);
      if (parts.length >= 3) {
        const targetUserId = parts[1];
        const amount = Number(parts[2].replace(/\D/g, ""));
        if (!amount || amount <= 0) {
          await sendMsg(adminChatId, "❌ Format salah. Gunakan: <code>/kirim USER_ID NOMINAL</code>\nContoh: <code>/kirim 123456 50000</code>");
          return NextResponse.json({ ok: true });
        }

        const accCode = generateAccCode(amount);
        await sendMsg(
          targetUserId,
          `✅ <b>Pembayaran Rp${amount.toLocaleString("id-ID")} Terverifikasi!</b>\n\nBerikut adalah Kode Konfirmasi Anda:\n<code>${accCode}</code>\n\nKetuk kode di atas untuk menyalin, lalu tempel ke kolom <b>Kode ACC</b> di website untuk mencairkan saldo.`
        );
        await sendMsg(adminChatId, `✔️ Kode <code>${accCode}</code> (Rp${amount.toLocaleString("id-ID")}) berhasil dikirim ke pengguna <code>${targetUserId}</code>.`);
      }
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith("/start")) {
      const param = text.replace("/start", "").trim();
      const username = message.from?.first_name || "Pengguna";

      if (param && param.startsWith("DEP-")) {
        await sendMsg(
          senderId,
          `Halo <b>${username}</b> 👋\n\nPermintaan deposit ID <code>${param}</code> diterima.\n\n📸 <b>Silakan kirim foto bukti transfer</b> ke e-wallet admin di chat ini.`
        );
        if (adminChatId && senderId !== adminChatId) {
          await sendMsg(
            adminChatId,
            `🔔 <b>USER MEMINTA KODE ACC</b>\nNama: <b>${username}</b>\nUser ID: <code>${senderId}</code>\nID Deposit: <code>${param}</code>\n\nJika transfer sudah masuk e-wallet, balas:\n<code>/kirim ${senderId} NOMINAL</code>`
          );
        }
      } else {
        await sendMsg(senderId, `Selamat datang di <b>Live Chat Bot Multi Trading</b>! Silakan kirim foto bukti transfer Anda.`);
      }
      return NextResponse.json({ ok: true });
    }

    if (message.photo && senderId !== adminChatId && adminChatId) {
      const username = message.from?.first_name || "Pengguna";
      const fileId = message.photo[message.photo.length - 1].file_id;
      await fetch(`${baseApi}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: adminChatId,
          photo: fileId,
          caption: `📸 <b>Bukti Transfer dari ${username}</b>\nUser ID: <code>${senderId}</code>\n\nJika mutasi masuk, balas:\n<code>/kirim ${senderId} 50000</code> (ganti 50000 sesuai nominal transfer)`,
          parse_mode: "HTML",
        }),
      });
      await sendMsg(senderId, `⏳ Bukti transfer diterima! Mohon tunggu sebentar, admin sedang mengecek mutasi e-wallet.`);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const baseApi = ["https://", "api.telegram.org", `/bot${token}`].join("");
  const webhookUrl = ["https://", "multi-traiding.vercel.app", "/api/telegram-webhook"].join("");
  const res = await fetch(`${baseApi}/setWebhook?url=${webhookUrl}`);
  return NextResponse.json(await res.json());
}
