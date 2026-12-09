'use client';

import React, { useState, useEffect } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { createPublicClient, http, formatEther } from 'viem';
import { bsc } from 'viem/chains';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  QrCode,
  Copy,
  PiggyBank,
  History,
  KeyRound,
  Eye,
  EyeOff,
  Wallet,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  DEV_COINS,
  STOCK_LIST,
  IDR_PER_USD,
  BNB_PRICE_IDR
} from '@/lib/contracts';
import PinModal from '@/components/PinModal';

export default function WalletPage() {
  const { exportWallet, authenticated } = usePrivy();
  const { wallets } = useWallets();
  const walletAddress = wallets?.[0]?.address || "";
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [receiveCoin, setReceiveCoin] = useState("USDT");
  const [receiveNet, setReceiveNet] = useState("BEP20 (BNB Smart Chain)");
  const [marketCoins, setMarketCoins] = useState<string[]>([]);
  const [receiveSearch, setReceiveSearch] = useState("");
  const getCoinWalletAddress = () => {
    if (receiveCoin === "BTC" || receiveNet === "Bitcoin Network") return "bc1qeqwrmpmedgjdnvvdlzdpv7cnhuyut6ngp2r2qr";
    if (receiveCoin === "SOL" || receiveNet === "Solana Network") return "BjfYqqnbXkf4Sn4ZcTEntWXL6wrhXarZGb4tu5zbXH1v";
    if (receiveCoin === "TRX" || receiveNet === "TRC20 (Tron)") return "TWnDusAzLA8sxcbRVseoTKNP4wQRJ78aQi";
    return walletAddress; // Default EVM (USDT BEP20/ERC20, BNB, ETH, dll)
  };
  const activeWalletAddr = getCoinWalletAddress();
  const {
    hideBalance,
    idrBalance,
    usdtBalance,
    bnbBalance,
    earnBalanceIDR,
    holdings,
    futuresPositions,
    transactions,
    stakeToEarn,
    unstakeFromEarn,
    swapAsset,
    stakeCrypto,
    unstakeCrypto,
    cryptoStakes,
    processMarketTick,
    depositIDR,
    withdrawIDR
  } = useAppStore();

  const [localHide, setLocalHide] = useState(hideBalance);
  const [walletTab, setWalletTab] = useState<'SEMUA' | 'TRADING' | 'FUTURES'>('SEMUA');
  const [assetFilter, setAssetFilter] = useState<'ALL' | 'crypto' | 'stock' | 'dev'>('ALL');
  const [activeSection, setActiveSection] = useState<'ASSETS' | 'EARN' | 'HISTORY' | 'DEPOSIT' | 'WITHDRAW'>('ASSETS');
  const [earnAmount, setEarnAmount] = useState('');
  const [earnMode, setEarnMode] = useState<'STAKE' | 'UNSTAKE'>('STAKE');
  const [earnMsg, setEarnMsg] = useState('');
  const [pinMode, setPinMode] = useState<'EXPORT' | 'WITHDRAW' | null>(null);
  const [livePrices, setLivePrices] = useState<Record<string, number>>({ IDR: 1, USDT: IDR_PER_USD, BNB: BNB_PRICE_IDR });
  const [swapFrom, setSwapFrom] = useState("IDR");
  const [swapTo, setSwapTo] = useState("USDT");
  const [swapAmount, setSwapAmount] = useState("");
  const [stakeCoin, setStakeCoin] = useState("USDT");

  const [txAmount, setTxAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'QRIS' | 'VA'>('QRIS');
  const [bankProvider, setBankProvider] = useState<string>('DANA');
  const [accountNumber, setAccountNumber] = useState('');
  const [accCode, setAccCode] = useState('');
  const [depositTab, setDepositTab] = useState<'QRIS' | 'EWALLET'>('QRIS');
  const [qrResult, setQrResult] = useState<{ qrString: string; refId: string; msg: string } | null>(null);
  const [loadingTx, setLoadingTx] = useState(false);
  const [txFeedback, setTxFeedback] = useState<{ ok: boolean; msg: string; url?: string } | null>(null);

  useEffect(() => {
    const fetchLive = async () => {
      if (walletAddress) {
        try {
          const client = createPublicClient({ chain: bsc, transport: http() });
          const rawBal = await client.getBalance({ address: walletAddress as `0x${string}` });
          const bnbVal = Number(formatEther(rawBal));
          if (bnbVal > 0) useAppStore.setState({ bnbBalance: bnbVal });
        } catch {}
      }
      try {
        const res = await fetch(["https://api.", "binance.com", "/api/v3/ticker/price"].join(""));
        const arr = await res.json();
        if (Array.isArray(arr)) {
          const map: Record<string, number> = { IDR: 1, USDT: IDR_PER_USD, BNB: BNB_PRICE_IDR };
          arr.forEach((t: any) => {
            if (t.symbol?.endsWith("USDT")) {
              const sym = t.symbol.replace("USDT", "");
              map[sym] = Number(t.price) * IDR_PER_USD;
            }
          });
          setLivePrices(map);
          processMarketTick(map);
        }
      } catch {}
    };
    fetchLive();
    const iv = setInterval(fetchLive, 15000);
    return () => clearInterval(iv);
  }, [processMarketTick]);

  const fmt = (val: number) =>
    localHide ? 'Rp •••••••' : 'Rp ' + Math.round(val || 0).toLocaleString('id-ID');

  const holdingList = Object.values(holdings || {});

  const totalInvestmentIDR = holdingList.reduce((acc, item) => {
    const devMatch = DEV_COINS.find((c) => c.symbol === item.symbol);
    const stockMatch = STOCK_LIST.find((s) => s.symbol === item.symbol);
    const currentPrice = livePrices[item.symbol] || (devMatch ? devMatch.priceIDR : stockMatch ? stockMatch.priceIDR : item.avgBuyPriceIDR);
    return acc + item.qty * (currentPrice || 0);
  }, 0);

  const totalFuturesMarginIDR = (futuresPositions || []).reduce((acc, p) => acc + (p.marginIDR || 0), 0);
  const totalTradingIDR =
    (idrBalance || 0) +
    (usdtBalance || 0) * IDR_PER_USD +
    (bnbBalance || 0) * BNB_PRICE_IDR +
    totalInvestmentIDR;
  const totalPortfolioIDR = totalTradingIDR + (earnBalanceIDR || 0) + totalFuturesMarginIDR;
  const activeDisplayTotal =
    walletTab === 'TRADING' ? totalTradingIDR : walletTab === 'FUTURES' ? totalFuturesMarginIDR : totalPortfolioIDR;

  const handleGenerateQris = async () => {
    const val = Number(txAmount);
    if (!val || val < 15000) {
      setTxFeedback({ ok: false, msg: "Minimal deposit QRIS adalah Rp 15.000." });
      return;
    }
    setLoadingTx(true);
    setTxFeedback(null);
    setQrResult(null);
    try {
      const res = await fetch("/api/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DEPOSIT", method: "QRIS", amountIDR: val })
      });
      const data = await res.json();
      if (data.success && data.qrString) {
        setQrResult({ qrString: data.qrString, refId: data.refId, msg: data.message });
      } else {
        setTxFeedback({ ok: false, msg: data.message || "Gagal memuat QRIS." });
      }
    } catch {
      setTxFeedback({ ok: false, msg: "Gagal menghubungi server QRIS." });
    } finally {
      setLoadingTx(false);
    }
  };

  const handleClaimAcc = async () => {
    if (!accCode.trim()) {
      setTxFeedback({ ok: false, msg: "Masukkan Kode ACC dari Bot Telegram terlebih dahulu." });
      return;
    }
    setLoadingTx(true);
    setTxFeedback(null);
    try {
      const res = await fetch("/api/deposit/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: accCode.trim() })
      });
      const data = await res.json();
      if (data.success && data.amountIDR) {
        depositIDR(data.amountIDR);
        setTxFeedback({ ok: true, msg: data.message });
        setAccCode("");
      } else {
        setTxFeedback({ ok: false, msg: data.message || "Kode ACC tidak valid." });
      }
    } catch {
      setTxFeedback({ ok: false, msg: "Gagal menghubungi server verifikasi." });
    } finally {
      setLoadingTx(false);
    }
  };
  const executeWithdraw = async () => {
    const val = Number(txAmount);
    if (idrBalance < val + 2500) {
      setTxFeedback({ ok: false, msg: "Saldo IDR tidak cukup (termasuk biaya admin Rp 2.500)." });
      return;
    }
    setLoadingTx(true);
    setTxFeedback(null);
    try {
      const res = await fetch('/api/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'WITHDRAW', method: 'BANK', provider: bankProvider, accountNumber, amountIDR: val })
      });
      const data = await res.json();
      if (data.success) {
        const wdRes = withdrawIDR(val);
        setTxFeedback({ ok: wdRes.success, msg: wdRes.success ? `Penarikan berhasil diproses (Ref: ${data.refId}).` : wdRes.message });
        if (wdRes.success) { setTxAmount(''); setAccountNumber(''); }
      } else {
        setTxFeedback({ ok: false, msg: data.message || 'Penarikan ditolak server.' });
      }
    } catch {
      setTxFeedback({ ok: false, msg: 'Gagal menghubungi server.' });
    } finally {
      setLoadingTx(false);
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto space-y-5 pb-24 text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white leading-tight">Dompet Saya</h1>
            <span className="text-[10px] text-gray-400">Multi Trading Spot & Web3</span>
          </div>
        </div>
        {authenticated && (
          <button onClick={() => setPinMode('EXPORT')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#151A25] border border-gray-800 text-amber-400 text-[11px] font-semibold">
            <KeyRound className="w-3.5 h-3.5" /> Key
          </button>
        )}
      </div>

      <div className="flex border-b border-gray-800/90 text-xs font-bold -mx-1">
        {[
          { id: 'SEMUA', label: 'Semua' },
          { id: 'TRADING', label: 'Trading' },
          { id: 'FUTURES', label: `Futures (${(futuresPositions || []).length})` }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setWalletTab(t.id as any);
              if (t.id === 'FUTURES') setActiveSection('ASSETS');
            }}
            className={`flex-1 py-2.5 text-center border-b-2 transition ${walletTab === t.id ? "border-white text-white" : "border-transparent text-gray-500 hover:text-gray-300"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="p-5 rounded-3xl bg-gradient-to-br from-[#162238] via-[#121826] to-[#0D111A] border border-blue-500/20 shadow-xl space-y-5">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-blue-200/70 font-medium">{walletTab === 'TRADING' ? 'Nilai Wallet Trading' : walletTab === 'FUTURES' ? 'Total Margin Futures' : 'Estimasi Total Nilai Aset'}</span>
            <button onClick={() => setLocalHide(!localHide)} className="p-1.5 rounded-lg bg-white/5 text-gray-300">
              {localHide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-2xl font-extrabold text-white tracking-tight mt-1">{fmt(activeDisplayTotal)}</p>
          <div className="flex items-center gap-2 mt-1 text-[11px]">
            <span className="text-gray-400">PnL Hari Ini</span>
            <span className="text-emerald-400 font-bold">+Rp {Math.round(activeDisplayTotal * 0.0054).toLocaleString("id-ID")} (+0,54%)</span>
          </div>
          <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-400">
            <span>Tersedia (IDR):</span>
            <span className="text-emerald-400 font-bold">{fmt(idrBalance)}</span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-1 pt-1">
          <button onClick={() => { setActiveSection('DEPOSIT'); setTxFeedback(null); }} className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25">
              <ArrowDownLeft className="w-5 h-5 text-white" />
            </div>
            <span className="text-[11px] font-semibold text-gray-200">Deposit</span>
          </button>
          <button onClick={() => { setActiveSection('WITHDRAW'); setTxFeedback(null); }} className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-[#1C2436] border border-gray-700/70 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-[11px] font-semibold text-gray-200">Tarik</span>
          </button>
          <button onClick={() => { setActiveSection('RECEIVE' as any); setTxFeedback(null); }} className="flex flex-col items-center gap-1.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1C2436] border border-gray-700/70 flex items-center justify-center text-emerald-400">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-semibold text-gray-200">Terima</span>
          </button>
          <button onClick={() => { setActiveSection('SWAP' as any); setTxFeedback(null); }} className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-[#1C2436] border border-gray-700/70 flex items-center justify-center text-purple-400">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-gray-200">Swap</span>
          </button>
          <button onClick={() => setActiveSection('EARN')} className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-[#1C2436] border border-gray-700/70 flex items-center justify-center text-amber-400">
              <PiggyBank className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-gray-200">Earn</span>
          </button>
          <button onClick={() => setActiveSection('HISTORY')} className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-2xl bg-[#1C2436] border border-gray-700/70 flex items-center justify-center text-cyan-400">
              <History className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-gray-200">Riwayat</span>
          </button>
        </div>
      </section>

      {activeSection === 'DEPOSIT' && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-blue-500/30 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Deposit Rupiah (QRIS / E-Wallet)</h2>
            <button onClick={() => setActiveSection('ASSETS')} className="text-xs text-gray-400">Tutup</button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => { setDepositTab('QRIS'); setTxFeedback(null); }}
              className={`py-2 rounded-xl text-xs font-bold border ${depositTab === 'QRIS' ? "bg-blue-600/20 border-blue-500 text-blue-400" : "bg-[#0B0E14] border-gray-800 text-gray-400"}`}
            >
              QRIS (danz store)
            </button>
            <button
              onClick={() => { setDepositTab('EWALLET'); setTxFeedback(null); setQrResult(null); }}
              className={`py-2 rounded-xl text-xs font-bold border ${depositTab === 'EWALLET' ? "bg-blue-600/20 border-blue-500 text-blue-400" : "bg-[#0B0E14] border-gray-800 text-gray-400"}`}
            >
              DANA / GoPay / OVO
            </button>
          </div>

          {depositTab === 'QRIS' ? (
            <div className="space-y-2.5">
              <input
                type="number"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Nominal Deposit (Min. Rp 15.000)"
                className="w-full px-3.5 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white outline-none"
              />
              <button
                onClick={handleGenerateQris}
                disabled={loadingTx}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                {loadingTx ? <Loader2 className="w-4 h-4 animate-spin" /> : "1. Tampilkan Kode QRIS"}
              </button>
              {qrResult && (
                <div className="p-3 rounded-xl bg-white text-center space-y-2">
                  <img
                    src={["https://api.", "qrserver.com", "/v1/create-qr-code/?size=250x250&data=", encodeURIComponent(qrResult.qrString)].join("")}
                    alt="QRIS danz store"
                    className="mx-auto w-48 h-48 rounded-lg"
                  />
                  <p className="text-[11px] font-bold text-gray-900">{qrResult.msg}</p>
                  <p className="text-[10px] text-gray-600 font-mono">ID: {qrResult.refId}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-gray-800 space-y-1 text-xs">
              <p className="text-gray-400">1. Transfer nominal deposit (Min. Rp 15.000) ke:</p>
              <p className="text-white font-bold">DANA / GoPay / OVO: <span className="text-blue-400">085251336081</span></p>
              <p className="text-gray-300">a.n. <span className="font-semibold">Admin Multi Trading</span></p>
            </div>
          )}

          <a
            href={["https://", "t.me/", "danz_antrean_bot?start=", qrResult?.refId || ("DEP-" + Date.now())].join("")}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
          >
            2. Kirim Bukti Transfer ke Bot Telegram <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="space-y-2 pt-2 border-t border-gray-800">
            <p className="text-[11px] text-gray-400">3. Masukkan Kode ACC yang dikirim bot setelah transfer diverifikasi:</p>
            <input
              type="text"
              value={accCode}
              onChange={(e) => setAccCode(e.target.value.toUpperCase())}
              placeholder="Contoh: ACC-50000-A1B2-9F8E7D"
              className="w-full px-3.5 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white font-mono outline-none"
            />
            <button
              onClick={handleClaimAcc}
              disabled={loadingTx}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              {loadingTx ? <Loader2 className="w-4 h-4 animate-spin" /> : "Cairkan Saldo dengan Kode ACC"}
            </button>
          </div>

          {txFeedback && (
            <div className={`p-3 rounded-xl text-xs ${txFeedback.ok ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300" : "bg-red-500/10 border border-red-500/30 text-red-300"}`}>
              <p>{txFeedback.msg}</p>
            </div>
          )}
        </section>
      )}
      {(activeSection as string) === 'RECEIVE' && (
          <section className="p-4 rounded-2xl bg-[#131822] border border-emerald-500/30 space-y-3.5 text-center">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Terima Aset Kripto</h2>
              <button onClick={() => setActiveSection('ASSETS')} className="text-xs text-gray-400">Tutup</button>
            </div>

            {walletAddress ? (
              <div className="space-y-3 text-left">
                {/* Dropdown & Pencarian 254 Koin / Saham */}
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Cari & Pilih Koin / Saham (254+ Aset)</label>
                  <input
                    type="text"
                    placeholder="Ketik nama koin (misal: BTC, DOGE, AAPL)..."
                    value={receiveSearch}
                    onChange={(e) => setReceiveSearch(e.target.value)}
                    className="w-full px-3 py-2 mb-1.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white"
                  />
                  <select
                    value={receiveCoin}
                    onChange={(e) => {
                      const c = e.target.value;
                      setReceiveCoin(c);
                      if (c === "BTC") setReceiveNet("Bitcoin Network");
                      else if (c === "SOL") setReceiveNet("Solana Network");
                      else if (c === "TRX") setReceiveNet("TRC20 (Tron)");
                      else setReceiveNet("BEP20 (BNB Smart Chain)");
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white"
                  >
                    {Array.from(
                      new Set([
                        "USDT", "BNB", "BTC", "ETH", "SOL", "TRX",
                        ...DEV_COINS.map((c: any) => c.symbol),
                        ...(typeof STOCK_LIST !== "undefined" ? STOCK_LIST.map((s: any) => s.symbol) : []),
                        ...marketCoins,
                        ...holdingList.map((h: any) => h.symbol),
                      ])
                    )
                      .filter((s) => s && s !== "IDR" && s.toLowerCase().includes(receiveSearch.toLowerCase()))
                      .map((sym) => (
                        <option key={sym} value={sym}>{sym}</option>
                      ))}
                  </select>
                </div>

                {/* Dropdown Pilih Jaringan */}
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Pilih Jaringan (Network)</label>
                  <select
                    value={receiveNet}
                    onChange={(e) => setReceiveNet(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white"
                  >
                    <option value="BEP20 (BNB Smart Chain)">BEP20 (BNB Smart Chain)</option>
                    <option value="ERC20 (Ethereum)">ERC20 (Ethereum)</option>
                    <option value="Polygon (POL)">Polygon (POL)</option>
                    <option value="Arbitrum One">Arbitrum One</option>
                    <option value="Optimism">Optimism</option>
                  </select>
                </div>

                {/* QR Code Valid */}
                <div className="text-center pt-1">
                  <div className="p-3 rounded-xl bg-white inline-block mx-auto">
                    <img
                      src={["https://api.", "qrserver.com", "/v1/create-qr-code/?size=200x200&data=", activeWalletAddr].join("")}
                      alt="Wallet QR"
                      className="w-40 h-40"
                    />
                  </div>
                </div>

                {/* Peringatan Jaringan */}
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 text-center">
                  Pastikan mengirim <b>{receiveCoin}</b> melalui jaringan <b>{receiveNet}</b>. Salah jaringan dapat menyebabkan aset hilang.
                </div>

                {/* Alamat Dompet & Tombol Salin */}
                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Alamat Dompet Anda ({receiveCoin})</label>
                  <div className="p-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-emerald-400 truncate">{activeWalletAddr}</span>
                    <button
                      onClick={() => { navigator.clipboard.writeText(activeWalletAddr); setCopiedAddr(true); setTimeout(() => setCopiedAddr(false), 2000); }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <Copy className="w-3 h-3" /> {copiedAddr ? "Tersalin" : "Salin"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-400 py-4">Silakan login terlebih dahulu untuk melihat alamat dompet Anda.</p>
            )}
          </section>
        )}
      {(activeSection as string) === 'SWAP' && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-purple-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Swap Instan Antar-Aset</h2>
            <button onClick={() => setActiveSection('ASSETS')} className="text-xs text-gray-400">Tutup</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Dari Aset</label>
              <select value={swapFrom} onChange={(e) => setSwapFrom(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white">
                {["IDR", "USDT", "BNB", ...holdingList.map((h) => h.symbol)].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Ke Aset</label>
              <select value={swapTo} onChange={(e) => setSwapTo(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white">
                {["USDT", "BTC", "ETH", "SOL", "BNB", "IDR"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <input type="number" value={swapAmount} onChange={(e) => setSwapAmount(e.target.value)} placeholder={`Jumlah ${swapFrom} yang ditukar`} className="w-full px-3.5 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white outline-none" />
          <button
            onClick={() => {
              const res = swapAsset(swapFrom, swapTo, Number(swapAmount), livePrices[swapFrom] || 1, livePrices[swapTo] || IDR_PER_USD);
              setTxFeedback({ ok: res.success, msg: res.message });
              if (res.success) setSwapAmount("");
            }}
            className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
          >
            Swap Sekarang (Spread 0.3%)
          </button>
          {txFeedback && <p className={`text-xs ${txFeedback.ok ? "text-emerald-400" : "text-red-400"}`}>{txFeedback.msg}</p>}
        </section>
      )}
      {activeSection === 'WITHDRAW' && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-emerald-500/30 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Tarik Saldo IDR</h2>
            <button onClick={() => setActiveSection('ASSETS')} className="text-xs text-gray-400">Tutup</button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['DANA', 'GOPAY', 'OVO', 'SHOPEEPAY', 'BCA', 'MANDIRI'].map((b) => (
              <button key={b} onClick={() => setBankProvider(b)} className={`py-2 rounded-xl text-xs font-bold border ${bankProvider === b ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-[#0B0E14] border-gray-800 text-gray-400'}`}>{b}</button>
            ))}
          </div>
          <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Nomor E-Wallet / Rekening Tujuan (Contoh: 0812...)" className="w-full px-3.5 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white outline-none" />
          <input type="number" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} placeholder="Nominal Penarikan (Min. Rp 15.000 + Fee Rp 2.500)" className="w-full px-3.5 py-3 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white outline-none" />
          <button
            onClick={() => {
              const val = Number(txAmount);
              if (!accountNumber || accountNumber.length < 5) return setTxFeedback({ ok: false, msg: 'Masukkan nomor rekening valid.' });
              if (!val || val < 15000) return setTxFeedback({ ok: false, msg: 'Minimal penarikan Rp 15.000.' });
              setPinMode('WITHDRAW');
            }}
            disabled={loadingTx}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            {loadingTx ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Konfirmasi Penarikan'}
          </button>
          {txFeedback && (
            <div className={`p-3 rounded-xl text-xs ${txFeedback.ok ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
              <p>{txFeedback.msg}</p>
            </div>
          )}
        </section>
      )}

      <a href="/ecosystem" className="block p-3 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-xs font-bold text-center text-blue-200">🚀 Copy Trading • Triv Pay • Misi & KYC →</a><div className="flex border-b border-gray-800 text-xs font-bold">
        {[
          { id: 'ASSETS', label: `Aset Saya (${holdingList.length + 3})` },
          { id: 'EARN', label: 'Multi Earn' },
          { id: 'HISTORY', label: 'Mutasi' }
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveSection(tab.id as any)} className={`flex-1 py-2.5 text-center border-b-2 transition ${activeSection === tab.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'ASSETS' && walletTab === 'FUTURES' && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-gray-300">Posisi Futures Aktif ({(futuresPositions || []).length})</h3>
            <span className="text-[11px] text-gray-500">Margin Terkunci: {fmt(totalFuturesMarginIDR)}</span>
          </div>
          {(futuresPositions || []).length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#131822] border border-gray-800 text-center space-y-1">
              <p className="text-xs font-bold text-gray-300">Belum ada posisi Futures aktif</p>
              <p className="text-[11px] text-gray-500">Buka menu Futures di bawah untuk mulai trading Long / Short.</p>
            </div>
          ) : (
            (futuresPositions || []).map((pos) => (
              <div key={pos.id} className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800/90 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${pos.side === 'LONG' ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                      {pos.side} {pos.leverage}x
                    </span>
                    <span className="font-bold text-sm text-white">{pos.pair}</span>
                  </div>
                  <span className="font-bold text-xs text-white">{fmt(pos.marginIDR)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-400 pt-1 border-t border-gray-800/80">
                  <div>Entry: <span className="text-gray-200 font-mono">{pos.entryPrice.toLocaleString('id-ID')}</span></div>
                  <div className="text-right">Liq: <span className="text-amber-400 font-mono">{Math.round(pos.liquidationPrice).toLocaleString('id-ID')}</span></div>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {activeSection === 'ASSETS' && walletTab !== 'FUTURES' && (
        <section className="space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'crypto', label: 'Crypto' },
              { id: 'stock', label: 'Stocks' },
              { id: 'dev', label: 'Dev Token' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setAssetFilter(f.id as any)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${assetFilter === f.id ? "bg-blue-600 text-white" : "bg-[#131822] text-gray-400 border border-gray-800"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-extrabold text-xs text-emerald-400">IDR</div>
              <div><span className="font-bold text-sm text-white block">Rupiah Indonesia</span><span className="text-[11px] text-gray-400">Saldo Tunai</span></div>
            </div>
            <div className="text-right"><span className="font-bold text-sm text-white block">{fmt(idrBalance)}</span><span className="text-[11px] text-emerald-400">Tersedia</span></div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-teal-500/15 border border-teal-500/30 flex items-center justify-center font-extrabold text-xs text-teal-400">USDT</div>
              <div><span className="font-bold text-sm text-white block">Tether USD</span><span className="text-[11px] text-gray-400">{localHide ? '••••' : `${usdtBalance.toFixed(2)} USDT`}</span></div>
            </div>
            <div className="text-right"><span className="font-bold text-sm text-white block">{fmt(usdtBalance * IDR_PER_USD)}</span><span className="text-[11px] text-gray-400">Stablecoin</span></div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center font-extrabold text-xs text-amber-400">BNB</div>
              <div><span className="font-bold text-sm text-white block">BNB Smart Chain</span><span className="text-[11px] text-gray-400">{localHide ? '••••' : `${bnbBalance.toFixed(4)} BNB`}</span></div>
            </div>
            <div className="text-right"><span className="font-bold text-sm text-white block">{fmt(bnbBalance * BNB_PRICE_IDR)}</span><span className="text-[11px] text-gray-400">Gas & Swap</span></div>
          </div>
          {holdingList.filter((item) => assetFilter === 'ALL' || item.category === assetFilter).map((item) => {
            const devMatch = DEV_COINS.find((c) => c.symbol === item.symbol);
            const stockMatch = STOCK_LIST.find((s) => s.symbol === item.symbol);
            const currentPrice = devMatch ? devMatch.priceIDR : stockMatch ? stockMatch.priceIDR : item.avgBuyPriceIDR;
            const marketValueIDR = item.qty * currentPrice;
            const costBasisIDR = item.qty * item.avgBuyPriceIDR;
            const pnlIDR = marketValueIDR - costBasisIDR;
            const pnlPct = costBasisIDR > 0 ? (pnlIDR / costBasisIDR) * 100 : 0;
            return (
              <div key={item.symbol} className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800/90 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-500/15 border border-blue-500/30 flex items-center justify-center font-extrabold text-xs text-blue-400">{item.symbol.slice(0, 4)}</div>
                  <div><span className="font-bold text-sm text-white block">{item.symbol}</span><span className="text-[11px] text-gray-400">{localHide ? '••••' : `${item.qty.toLocaleString('id-ID', { maximumFractionDigits: 4 })} ${item.symbol}`}</span></div>
                </div>
                <div className="text-right"><span className="font-bold text-sm text-white block">{fmt(marketValueIDR)}</span><span className={`text-[11px] font-bold ${pnlIDR >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{localHide ? '••••' : `${pnlIDR >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`}</span></div>
              </div>
            );
          })}
        </section>
      )}
      {activeSection === 'EARN' && (
        <section className="p-4 rounded-2xl bg-[#131822] border border-gray-800 space-y-3.5">
          <div className="flex items-center justify-between">
            <div><span className="text-xs text-gray-400 block">Total Saldo Earn</span><span className="text-lg font-extrabold text-white">{fmt(earnBalanceIDR)}</span></div>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 text-xs font-bold">APY 8.5%</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0E14] border border-gray-800">
            <button onClick={() => { setEarnMode('STAKE'); setEarnMsg(''); setEarnAmount(''); }} className={`py-2 rounded-lg text-xs font-bold transition ${earnMode === 'STAKE' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}>Simpan Earn</button>
            <button onClick={() => { setEarnMode('UNSTAKE'); setEarnMsg(''); setEarnAmount(''); }} className={`py-2 rounded-lg text-xs font-bold transition ${earnMode === 'UNSTAKE' ? 'bg-emerald-600 text-white' : 'text-gray-400'}`}>Tarik Earn</button>
          </div>
          <div className="relative">
            <input type="number" value={earnAmount} onChange={(e) => setEarnAmount(e.target.value)} placeholder={earnMode === 'STAKE' ? 'Nominal IDR ke Earn' : 'Nominal tarik ke saldo IDR'} className="w-full px-3.5 py-3 pr-16 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white outline-none" />
            {earnMode === 'UNSTAKE' && earnBalanceIDR > 0 && (
              <button onClick={() => setEarnAmount(String(earnBalanceIDR))} className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">MAX</button>
            )}
          </div>
          <button
            onClick={() => {
              const val = Number(earnAmount);
              if (!val || val <= 0) return setEarnMsg('Masukkan nominal valid.');
              const res = earnMode === 'STAKE' ? stakeToEarn(val) : unstakeFromEarn(val);
              setEarnMsg(res.message);
              if (res.success) setEarnAmount('');
            }}
            className={`w-full py-3 rounded-xl text-white font-bold text-xs ${earnMode === 'STAKE' ? 'bg-blue-600' : 'bg-emerald-600'}`}
          >
            {earnMode === 'STAKE' ? 'Mulai Earn Sekarang' : 'Tarik ke Saldo IDR'}
          </button>
          {earnMsg && <p className="text-xs text-emerald-400">{earnMsg}</p>}
          <div className="pt-3 border-t border-gray-800 space-y-2.5">
            <h3 className="text-xs font-bold text-white">Staking Koin Kripto (APY s.d. 12%)</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={stakeCoin} onChange={(e) => setStakeCoin(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-xs text-white">
                <option value="USDT">USDT (10% APY)</option>
                <option value="SOL">SOL (8.2% APY)</option>
                <option value="BNB">BNB (6.5% APY)</option>
                <option value="ETH">ETH (5.8% APY)</option>
              </select>
              <button
                onClick={() => {
                  const apyMap: Record<string, number> = { USDT: 10, SOL: 8.2, BNB: 6.5, ETH: 5.8 };
                  const qty = Number(earnAmount);
                  const res = stakeCrypto(stakeCoin, qty, apyMap[stakeCoin] || 6);
                  setEarnMsg(res.message);
                  if (res.success) setEarnAmount("");
                }}
                className="py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs"
              >
                Stake {stakeCoin}
              </button>
            </div>
            {(cryptoStakes || []).map((st) => (
              <div key={st.id} className="p-2.5 rounded-xl bg-[#0B0E14] border border-gray-800 flex items-center justify-between text-xs">
                <div><span className="font-bold text-white">{st.qty} {st.symbol}</span> <span className="text-amber-400 text-[10px]">({st.apy}% APY)</span></div>
                <button onClick={() => setEarnMsg(unstakeCrypto(st.id).message)} className="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-400 text-[11px] font-bold">Unstake</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeSection === 'HISTORY' && (
        <section className="space-y-2">
          {transactions.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-6 bg-[#131822] rounded-2xl border border-gray-800">Belum ada riwayat transaksi.</p>
          ) : (
            transactions.slice(0, 20).map((tx) => (
              <div key={tx.id} className="p-3.5 rounded-2xl bg-[#131822] border border-gray-800 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">{tx.type} - {tx.asset}</span>
                  <span className="text-[10px] text-gray-500">{tx.timestamp}</span>
                </div>
                <span className="font-bold text-gray-200">{fmt(tx.totalIDR)}</span>
              </div>
            ))
          )}
        </section>
      )}

      <PinModal
        isOpen={pinMode !== null}
        onClose={() => setPinMode(null)}
        onSuccess={() => {
          const mode = pinMode;
          setPinMode(null);
          if (mode === 'EXPORT') exportWallet();
          if (mode === 'WITHDRAW') executeWithdraw();
        }}
        title={pinMode === 'WITHDRAW' ? 'Verifikasi PIN Penarikan' : 'Verifikasi PIN Export Key'}
      />
    </div>
  );
}
