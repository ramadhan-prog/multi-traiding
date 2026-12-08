import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, method, provider, amountIDR } = body;

    const merchantCode = process.env.DUITKU_MERCHANT_CODE;
    const apiKey = process.env.DUITKU_API_KEY;

    if (!amountIDR || Number(amountIDR) < 15000) {
      return NextResponse.json({ success: false, message: "Minimal transaksi Rp 15.000." }, { status: 400 });
    }

    if (!merchantCode || !apiKey) {
      return NextResponse.json({ success: false, message: "Kunci API Duitku belum aktif di Vercel." }, { status: 500 });
    }

    if (action === "CHECK_STATUS") {
      const { refId } = body;
      const merchantCode = process.env.DUITKU_MERCHANT_CODE;
      const apiKey = process.env.DUITKU_API_KEY;
      if (!merchantCode || !apiKey) {
        return NextResponse.json({ success: false, message: "Kunci API Duitku belum aktif." }, { status: 500 });
      }
      const signature = crypto.createHash("md5").update(merchantCode + refId + apiKey).digest("hex");
      const resStatus = await fetch("https://sandbox.duitku.com/webapi/api/merchant/transactionStatus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merchantCode, merchantOrderId: refId, signature })
      });
      const rawStatus = await resStatus.text();
      let statusData: any;
      try { statusData = JSON.parse(rawStatus); } catch { return NextResponse.json({ success: false, status: "PENDING" }); }
      return NextResponse.json({
        success: true,
        paid: statusData.statusCode === "00",
        statusCode: statusData.statusCode,
        message: statusData.statusMessage
      });
    }

    if (action === "DEPOSIT") {
      const merchantOrderId = "TRX-" + Date.now();
      const paymentAmount = Math.floor(Number(amountIDR));
      const signature = crypto.createHash("md5").update(merchantCode + merchantOrderId + paymentAmount + apiKey).digest("hex");
      const mapMetode: Record<string, string> = {
      BCA: "BC", Mandiri: "M2", BRI: "BR", BNI: "I1",
      DANA: "DA", OVO: "OV", GoPay: "SP", ShopeePay: "SA"
    };
    const paymentMethod = method === "QRIS" ? "SP" : (mapMetode[provider] || "SP");

      const hostSandbox = "sandbox." + "duitku.com";
      const myDomain = "multi-traiding." + "vercel.app";

      const response = await fetch("https://" + hostSandbox + "/webapi/api/merchant/v2/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantCode,
          paymentAmount,
          paymentMethod,
          merchantOrderId,
          productDetails: "Deposit Saldo Multi Trading",
          email: "user@multitrading.app",
          customerVaName: "Trader Multi Trading",
          callbackUrl: "https://" + myDomain + "/api/payment/callback",
          returnUrl: "https://" + myDomain + "/wallet",
          signature,
          expiryPeriod: 60
        })
      });

      const rawText = await response.text();
      let data: any;
      try { data = JSON.parse(rawText); } catch { return NextResponse.json({ success: false, message: "Respon Duitku: " + rawText.slice(0, 100) }, { status: 502 }); }

      if (data.statusCode === "00") {
        return NextResponse.json({
          success: true,
          mode: "DUITKU_SANDBOX",
          refId: data.reference,
          paymentUrl: data.paymentUrl,
          vaNumber: data.vaNumber,
          qrString: data.qrString,
          message: "Tagihan Duitku berhasil dibuat."
        });
      }

      return NextResponse.json({ success: false, message: data.statusMessage || "Gagal membuat tagihan Duitku." }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      mode: "SANDBOX_WITHDRAW",
      refId: "WD-" + Date.now(),
      message: "Permintaan penarikan sedang diproses sistem."
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || "Terjadi kesalahan server." }, { status: 500 });
  }
}
