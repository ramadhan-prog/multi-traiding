import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  const { amount, pin } = await req.json();
  if (pin !== "085251") return NextResponse.json({ error: "PIN salah" }, { status: 401 });
  const val = Number(amount);
  if (!val || val <= 0) return NextResponse.json({ error: "Nominal tidak valid" }, { status: 400 });

  const secret = process.env.TELEGRAM_BOT_TOKEN || "default_secret";
  const nonce = crypto.randomBytes(2).toString("hex").toUpperCase();
  const sig = crypto.createHmac("sha256", secret).update(`${val}-${nonce}`).digest("hex").slice(0, 6).toUpperCase();
  return NextResponse.json({ code: `ACC-${val}-${nonce}-${sig}` });
}
