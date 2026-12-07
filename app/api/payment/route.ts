import { NextResponse } from 'next/server';
import { CREATOR_DANA_NUMBER, CREATOR_TRUST_WALLET } from '@/lib/contracts';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, method, provider, accountNumber, amountIDR, feeIDR } = body;

    const gatewayKey = process.env.PAYMENT_GATEWAY_SECRET_KEY;

    // Penyaluran Otomatis 50% Bagian Biaya Layanan ke E-Wallet DANA Pembuat (085251336081)
    if (action === 'CREATOR_FEE_SPLIT') {
      const totalFee = Number(feeIDR || 0);
      const danaShareIDR = Math.floor(totalFee * 0.5);
      const trustShareIDR = totalFee - danaShareIDR;

      if (gatewayKey && process.env.PAYMENT_GATEWAY_URL && danaShareIDR >= 15000) {
        await fetch(process.env.PAYMENT_GATEWAY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${gatewayKey}`
          },
          body: JSON.stringify({
            action: 'DISBURSEMENT',
            provider: 'DANA',
            accountNumber: CREATOR_DANA_NUMBER,
            amountIDR: danaShareIDR,
            note: 'Auto Fee Split 50% Multi Trading'
          })
        });
      }

      return NextResponse.json({
        success: true,
        split: {
          trustWallet: CREATOR_TRUST_WALLET,
          trustShareIDR,
          danaNumber: CREATOR_DANA_NUMBER,
          danaShareIDR
        }
      });
    }

    if (!amountIDR || Number(amountIDR) < 15000) {
      return NextResponse.json(
        { success: false, message: 'Minimal transaksi Rp 15.000.' },
        { status: 400 }
      );
    }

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

    const refId = `TRX-${Date.now()}`;
    if (action === 'DEPOSIT') {
      const paymentCode =
        method === 'QRIS'
          ? `00020101021226610014ID.CO.QRIS.WWW0215ID${Date.now()}5204599953033605802ID5913MULTI TRADING6304`
          : method === 'BANK'
          ? `8808${Math.floor(1500000000 + Math.random() * 9000000000)}`
          : `0812${Math.floor(15000000 + Math.random() * 90000000)}`;

      return NextResponse.json({
        success: true,
        mode: 'SANDBOX',
        refId,
        method,
        provider,
        paymentCode,
        message: `Invoice ${provider} (${method}) siap.`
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
