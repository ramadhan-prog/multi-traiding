import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const merchantCode = formData.get("merchantCode")?.toString() || "";
    const amount = formData.get("amount")?.toString() || "";
    const merchantOrderId = formData.get("merchantOrderId")?.toString() || "";
    const signature = formData.get("signature")?.toString() || "";
    const resultCode = formData.get("resultCode")?.toString() || "";

    const apiKey = process.env.DUITKU_API_KEY || "";
    const calcSignature = crypto.createHash("md5").update(merchantCode + amount + merchantOrderId + apiKey).digest("hex");

    if (signature !== calcSignature) {
      return NextResponse.json({ success: false, message: "Signature tidak valid" }, { status: 403 });
    }

    if (resultCode === "00") {
      console.log("Pembayaran Sukses:", merchantOrderId, amount);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
