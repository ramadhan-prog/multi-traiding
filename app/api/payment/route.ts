import { NextResponse } from "next/server";

const BSC_RPC = "https://bsc-dataseed.binance.org";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, method, provider, amountIDR, accountNumber, txHash } = body;

    const myWallet = (process.env.MY_BSC_WALLET || "").toLowerCase();

    // 1. DEPOSIT OTOMATIS VIA KRIPTO (VERIFIKASI ON-CHAIN BSC)
    if (action === "DEPOSIT_CRYPTO") {
      if (!txHash || !txHash.startsWith("0x")) {
        return NextResponse.json(
          { success: false, message: "Masukkan Transaction Hash (0x...) yang valid." },
          { status: 400 }
        );
      }

      const rpcRes = await fetch(BSC_RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getTransactionReceipt",
          params: [txHash],
          id: 1
        })
      });

      const rpcData = await rpcRes.json();
      const receipt = rpcData.result;

      if (!receipt || receipt.status !== "0x1") {
        return NextResponse.json(
          { success: false, message: "Transaksi belum dikonfirmasi atau gagal di jaringan BSC." },
          { status: 400 }
        );
      }

      const isToMyWallet =
        receipt.to?.toLowerCase() === myWallet ||
        receipt.logs?.some((log: any) =>
          log.topics?.[2]?.toLowerCase().includes(myWallet.replace("0x", ""))
        );

      if (!isToMyWallet) {
        return NextResponse.json(
          { success: false, message: "Alamat tujuan transaksi bukan dompet resmi platform." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        mode: "CRYPTO_VERIFIED",
        refId: txHash,
        message: "Deposit kripto terverifikasi otomatis oleh jaringan BSC!"
      });
    }

    // 2. DEPOSIT MANUAL VIA QRIS / E-WALLET
    if (action === "DEPOSIT") {
      const refId = "DEP-" + Date.now();

      if (method === "QRIS") {
        const qrisString = process.env.MY_QRIS_STRING;
        if (!qrisString) {
          return NextResponse.json(
            { success: false, message: "Kode QRIS admin belum diatur." },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          mode: "MANUAL_QRIS",
          refId,
          qrString: qrisString,
          message: `Scan QRIS (danz store) dan transfer tepat Rp ${Number(amountIDR).toLocaleString("id-ID")}`
        });
      }

      const nomorTujuan =
        provider === "GoPay"
          ? process.env.MY_GOPAY_NUMBER
          : process.env.MY_DANA_NUMBER;

      if (!nomorTujuan) {
        return NextResponse.json(
          { success: false, message: "Nomor E-Wallet admin belum diatur." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        mode: "MANUAL_EWALLET",
        refId,
        paymentCode: nomorTujuan,
        message: `Transfer Rp ${Number(amountIDR).toLocaleString("id-ID")} ke ${provider}: ${nomorTujuan}`
      });
    }

    // 3. WITHDRAW MANUAL KE E-WALLET / BANK
    if (action === "WITHDRAW") {
      if (!accountNumber || !provider) {
        return NextResponse.json(
          { success: false, message: "Nomor tujuan dan jenis E-Wallet/Bank wajib diisi." },
          { status: 400 }
        );
      }

      const refId = "WD-" + Date.now();

      return NextResponse.json({
        success: true,
        mode: "MANUAL_WITHDRAW",
        refId,
        message: `Penarikan Rp ${Number(amountIDR).toLocaleString("id-ID")} ke ${provider} (${accountNumber}) dicatat dengan ID ${refId}.`
      });
    }

    return NextResponse.json(
      { success: false, message: "Aksi pembayaran tidak dikenali." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
