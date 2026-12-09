import { NextResponse } from "next/server";
import crypto from "crypto";

const claimedCodes = new Set<string>();

export async function POST(req: Request) {
  try {
    const { code } = await req.json();
    const cleanCode = String(code || "").trim().toUpperCase();

    if (claimedCodes.has(cleanCode)) {
      return NextResponse.json({ success: false, message: "Kode ACC ini sudah pernah digunakan." }, { status: 400 });
    }

    const parts = cleanCode.split("-");
    if (parts.length !== 4 || parts[0] !== "ACC") {
      return NextResponse.json({ success: false, message: "Format Kode ACC tidak valid." }, { status: 400 });
    }

    const amount = Number(parts[1]);
    const nonce = parts[2];
    const providedSig = parts[3];

    const secret = process.env.TELEGRAM_BOT_TOKEN || "default_secret";
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${amount}-${nonce}`)
      .digest("hex")
      .slice(0, 6)
      .toUpperCase();

    if (providedSig !== expectedSig || !amount || amount <= 0) {
      return NextResponse.json({ success: false, message: "Kode ACC salah atau tidak sah." }, { status: 403 });
    }

    claimedCodes.add(cleanCode);
    return NextResponse.json({
      success: true,
      amountIDR: amount,
      message: `Berhasil mencairkan saldo Rp${amount.toLocaleString("id-ID")}!`,
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Terjadi kesalahan server." }, { status: 500 });
  }
}
