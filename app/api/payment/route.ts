import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, method, provider, accountNumber, amountIDR } = body;

    if (!amountIDR || Number(amountIDR) < 10000) {
      return NextResponse.json(
        { success: false, message: 'Minimal transaksi Rp 10.000.' },
        { status: 400 }
      );
    }

    const gatewayKey = process.env.PAYMENT_GATEWAY_SECRET_KEY;

    // Jika API Key Payment Gateway sudah dipasang di Vercel, panggil API Live
    if (gatewayKey && process.env.PAYMENT_GATEWAY_URL) {
      const res = await fetch(process.env.PAYMENT_GATEWAY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gatewayKey}`
        },
        body: JSON.stringify({ action, method, provider, accountNumber, amountIDR })
      });
      const data = await res.json();
      return NextResponse.json(data);
    }

    // Mode Sandbox / Siap Pakai sebelum API Key Merchant dipasang
    const refId = `TRX-${Date.now()}`;
    if (action === 'DEPOSIT') {
      const paymentCode =
        method === 'QRIS'
          ? `00020101021226610014ID.CO.QRIS.WWW0215ID${Date.now()}5204599953033605802ID5913MULTI TRADING6304`
          : method === 'BANK'
          ? `8808${Math.floor(1000000000 + Math.random() * 9000000000)}`
          : `0812${Math.floor(10000000 + Math.random() * 90000000)}`;

      return NextResponse.json({
        success: true,
        mode: 'SANDBOX',
        refId,
        method,
        provider,
        paymentCode,
        message: `Invoice ${provider} (${method}) siap. Saldo diteruskan.`
      });
    }

    return NextResponse.json({
      success: true,
      mode: 'SANDBOX',
      refId,
      message: `Penarikan ke ${provider} (${accountNumber}) berhasil diproses.`
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Terjadi kesalahan server.' },
      { status: 500 }
    );
  }
}
