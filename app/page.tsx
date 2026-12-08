'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { parseEther } from 'viem';
import {
  Bell,
  Gift,
  Wallet,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Coins,
  Briefcase,
  PiggyBank,
  Repeat,
  History,
  Calculator,
  Copy,
  Check,
  KeyRound,
  LogOut,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  DEV_COINS,
  STOCK_LIST,
  IDR_PER_USD,
  BNB_PRICE_IDR,
  getWalletClient
} from '@/lib/contracts';
import PinModal from '@/components/PinModal';
import { dispatchCreatorFeeSplit } from '@/lib/feeSplitter';

export default function HomePage() {
  const router = useRouter();
  const { login, logout, authenticated, user, exportWallet, connectWallet } = usePrivy();
  const { wallets } = useWallets();

  const {
    hideBalance,
    toggleHideBalance,
    idrBalance,
    usdtBalance,
    bnbBalance,
    earnBalanceIDR,
    holdings,
    priceAlerts,
    addPriceAlert,
    removePriceAlert,
    depositIDR,
    withdrawIDR,
    transferAsset
  } = useAppStore();

  const [copied, setCopied] = useState(false);
  const [activeModal, setActiveModal] = useState<
    null | 'PROFILE' | 'ALERT' | 'REFERRAL' | 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER'
  >(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<null | (() => void)>(null);

  const [amountInput, setAmountInput] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [payChannel, setPayChannel] = useState<'QRIS' | 'BANK' | 'EWALLET' | 'CRYPTO'>('QRIS');
  const [payProvider, setPayProvider] = useState('QRIS Instan');
  const [destAccount, setDestAccount] = useState('');
  const [cryptoTxHash, setCryptoTxHash] = useState('');
  const [accInput, setAccInput] = useState('');
  const [paymentDetail, setPaymentDetail] = useState<any>(null);
  useEffect(() => {
    if (!paymentDetail || activeModal !== 'DEPOSIT') return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'CHECK_STATUS', refId: paymentDetail.refId })
        });
        const data = await res.json();
        if (data.success && data.paid) {
          clearInterval(interval);
          depositIDR(Number(paymentDetail.amount));
          setFeedbackMsg(`Pembayaran Rp ${Number(paymentDetail.amount).toLocaleString('id-ID')} otomatis terverifikasi!`);
          setPaymentDetail(null);
          setTimeout(() => setActiveModal(null), 1800);
        }
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, [paymentDetail, activeModal]);

  const [txHashLink, setTxHashLink] = useState('');
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [alertSymbol, setAlertSymbol] = useState('DSM');
  const [alertPrice, setAlertPrice] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const activeWallet = wallets[0];
  const walletAddress = activeWallet?.address || user?.wallet?.address || '';

  const handleCopyAddress = () => {
    if (!walletAddress) return;
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatIDR = (val: number) => {
    if (hideBalance) return 'Rp ••••••';
    return 'Rp ' + Math.round(val).toLocaleString('id-ID');
  };

  const { totalPortfolioIDR, totalUnrealizedPnLIDR, totalUnrealizedPnLPercent } = useMemo(() => {
    const cashAndEarn =
      idrBalance +
      usdtBalance * IDR_PER_USD +
      bnbBalance * BNB_PRICE_IDR +
      earnBalanceIDR;

    let currentHoldingsValue = 0;
    let totalCostBasis = 0;

    Object.values(holdings).forEach((item) => {
      const devMatch = DEV_COINS.find((c) => c.symbol === item.symbol);
      const stockMatch = STOCK_LIST.find((s) => s.symbol === item.symbol);
      const currentPrice = devMatch
        ? devMatch.priceIDR
        : stockMatch
        ? stockMatch.priceIDR
        : item.avgBuyPriceIDR;

      currentHoldingsValue += item.qty * currentPrice;
      totalCostBasis += item.qty * item.avgBuyPriceIDR;
    });

    const totalAll = cashAndEarn + currentHoldingsValue;
    const pnlIDR = currentHoldingsValue - totalCostBasis;
    const pnlPct = totalCostBasis > 0 ? (pnlIDR / totalCostBasis) * 100 : 0;

    return {
      totalPortfolioIDR: totalAll,
      totalUnrealizedPnLIDR: pnlIDR,
      totalUnrealizedPnLPercent: pnlPct
    };
  }, [idrBalance, usdtBalance, bnbBalance, earnBalanceIDR, holdings]);

  const requirePinThen = (action: () => void) => {
    setPendingAction(() => action);
    setPinOpen(true);
  };

  const quickMenus = [
    { label: 'Koin Dev', icon: Coins, color: 'text-blue-400', action: () => router.push('/market?tab=dev') },
    { label: 'Saham', icon: Briefcase, color: 'text-emerald-400', action: () => router.push('/market?tab=stock') },
    { label: 'Earn', icon: PiggyBank, color: 'text-amber-400', action: () => router.push('/wallet') },
    { label: 'Nabung Rutin', icon: Repeat, color: 'text-purple-400', action: () => router.push('/market?tab=crypto') },
    { label: 'Riwayat', icon: History, color: 'text-cyan-400', action: () => router.push('/wallet') },
    { label: 'Simulasi', icon: Calculator, color: 'text-pink-400', action: () => router.push('/explore') },
    { label: 'Referral', icon: Gift, color: 'text-orange-400', action: () => setActiveModal('REFERRAL') },
    { label: 'Price Alert', icon: Bell, color: 'text-indigo-400', action: () => setActiveModal('ALERT') }
  ];

  const renderMiniSparkline = (points: number[], isPositive: boolean) => {
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const width = 80;
    const height = 28;
    const coords = points
      .map((p, idx) => {
        const x = (idx / (points.length - 1)) * width;
        const y = height - ((p - min) / range) * height;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke={isPositive ? '#10B981' : '#EF4444'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords}
        />
      </svg>
    );
  };
  return (
    <div className="p-4 space-y-5">
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-extrabold text-sm shadow-lg shadow-blue-500/20">
            MT
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-white">Multi Trading</span>
            <span className="block text-[10px] text-emerald-400 font-medium">BSC Mainnet • Live</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          
                    <div className="p-2.5 rounded-lg bg-black/50 border border-amber-500/40">
                        <div className="text-[11px] text-gray-400">Total Wajib Transfer (Termasuk Kode Unik)</div>
                        <div className="text-lg font-mono font-extrabold text-amber-400 select-all">
                          Rp {Number(paymentDetail.amount).toLocaleString("id-ID")}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <a
                          href={paymentDetail.adminUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center justify-center"
                        >
                          Chat Telegram Admin ↗
                        </a>
                        <a
                          href={paymentDetail.botUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center"
                        >
                          Live Chat Bot (ACC) 🤖
                        </a>
                      </div>

                      <div className="pt-2 border-t border-gray-800 space-y-2 text-left">
                        <label className="text-[11px] text-gray-300 font-semibold block">
                          Masukkan Kode ACC dari Bot / Admin:
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={accInput}
                            onChange={(e) => setAccInput(e.target.value)}
                            placeholder="Contoh: ACC-8924"
                            className="flex-1 px-3 py-2 rounded-lg bg-black/60 border border-gray-700 text-xs font-mono text-white uppercase outline-none"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!accInput) return setFeedbackMsg("Masukkan Kode ACC terlebih dahulu.");
                              setFeedbackMsg("Memverifikasi Kode ACC...");
                              try {
                                const res = await fetch("/api/payment", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    action: "VERIFY_DEPOSIT",
                                    refId: paymentDetail.refId,
                                    totalAmount: paymentDetail.amount,
                                    accCode: accInput
                                  })
                                });
                                const data = await res.json();
                                if (data.success) {
                                  depositIDR(Number(data.verifiedAmount));
                                  setFeedbackMsg("Berhasil! Saldo Rp " + Number(data.verifiedAmount).toLocaleString("id-ID") + " telah masuk.");
                                  setAccInput("");
                                  setPaymentDetail(null);
                                  setTimeout(() => setActiveModal(null), 1800);
                                } else {
                                  setFeedbackMsg(data.message);
                                }
                              } catch {
                                setFeedbackMsg("Gagal memverifikasi kode.");
                              }
                            }}
                            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                          >
                            Klaim Saldo
                          </button>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 text-left space-y-1 leading-relaxed">
                        <div>👉 <b>KETUK LIVE CHAT BOT</b> untuk mendapatkan <b>KODE ACC</b> otomatis setelah transfer.</div>
                        <div>👉 <b>KETUK TELEGRAM ADMIN</b> jika butuh bantuan konfirmasi manual.</div>
                        <div>⚠️ <b>Catatan Penting:</b> Jangan tutup halaman ini sebelum memasukkan <b>Kode ACC</b> dan menekan <b>Klaim Saldo</b>.</div>
                      </div>

                      <div className="text-[11px] text-gray-400">
                      Ref: {paymentDetail.refId} • Nominal: Rp {Number(paymentDetail.amount).toLocaleString("id-ID")}
                    </div>
                  </div>
                )}

                {feedbackMsg && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-1">
                <p className="text-xs text-blue-300 font-medium">{feedbackMsg}</p>
                {txHashLink && (
                  <a
                    href={txHashLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-emerald-400 underline block"
                  >
                    Lihat Bukti Transaksi di BscScan ↗
                  </a>
                )}
              </div>
            )}
            <button
              disabled={isProcessingPay}
              onClick={async () => {
                const nominal = Number(amountInput);
                if (!nominal || nominal <= 0) return setFeedbackMsg('Masukkan nominal yang valid.');
                    if (activeModal === 'DEPOSIT' && nominal < 15000) return setFeedbackMsg('Minimal deposit adalah Rp 15.000.');
                    if (activeModal === 'WITHDRAW' && nominal < 20000) return setFeedbackMsg('Minimal penarikan adalah Rp 20.000.');
                setTxHashLink('');

                if (activeModal === 'DEPOSIT') {
                  setIsProcessingPay(true);
                  try {
                    const isCrypto = payChannel === 'CRYPTO';
                    const res = await fetch('/api/payment', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: isCrypto ? 'DEPOSIT_CRYPTO' : 'DEPOSIT',
                        method: payChannel,
                        provider: payProvider,
                        amountIDR: nominal,
                        txHash: cryptoTxHash
                      })
                    });
                    const data = await res.json();
                    if (!data.success) {
                      setFeedbackMsg(data.message);
                    } else if (isCrypto) {
                      depositIDR(nominal);
                      setCryptoTxHash('');
                      setFeedbackMsg(`Deposit Kripto Rp ${nominal.toLocaleString('id-ID')} terverifikasi BSC & masuk!`);
                      setTimeout(() => setActiveModal(null), 2000);
                    } else {
                      const waHost = "wa" + ".me/6285251336081?text=";
                      const waUrl = "https://" + waHost + encodeURIComponent(`Halo Admin danz store, saya sudah transfer deposit Rp ${nominal.toLocaleString("id-ID")} via ${payChannel === "QRIS" ? "QRIS" : payProvider} (Ref: ${data.refId})`);
                      const botLink = ["https:", "", "t.me", "danz_antrean_bot?start=" + data.refId].join("/");
                        const adminLink = ["https:", "", "t.me", "+6285251336081"].join("/");
                        const botLink = ["https:", "", "t.me", "danz_antrean_bot?start=" + data.refId].join("/");
                        const adminLink = ["https:", "", "t.me", "+6285251336081"].join("/");
                        setPaymentDetail({
                          channel: payChannel,
                          provider: payProvider,
                          amount: data.totalAmount || nominal,
                          uniqueCode: data.uniqueCode || 0,
                          refId: data.refId,
                          qrString: data.qrString,
                          vaNumber: data.paymentCode,
                          botUrl: botLink,
                          adminUrl: adminLink
                        });
                      setFeedbackMsg(data.message);
                    }
                  } catch (err: any) {
                    setFeedbackMsg(`Error: ${err?.message || 'Gagal terhubung ke server pembayaran.'}`);
                  } finally {
                    setIsProcessingPay(false);
                  }
                } else if (activeModal === 'WITHDRAW') {
                  if (!destAccount || destAccount.length < 5) {
                    return setFeedbackMsg('Masukkan nomor rekening atau nomor E-Wallet tujuan.');
                  }
                  requirePinThen(async () => {
                    setIsProcessingPay(true);
                    try {
                      const res = withdrawIDR(nominal);
                      if (res.success) await dispatchCreatorFeeSplit(2500);
                      if (!res.success) {
                        setFeedbackMsg(res.message);
                      } else {
                        await fetch('/api/payment', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'WITHDRAW',
                            provider: payProvider,
                            accountNumber: destAccount,
                            amountIDR: nominal
                          })
                        });
                        setFeedbackMsg(`Penarikan Rp ${nominal.toLocaleString('id-ID')} ke ${payProvider} (${destAccount}) diproses!`);
                        setTimeout(() => setActiveModal(null), 1800);
                      }
                    } finally {
                      setIsProcessingPay(false);
                    }
                  });
                } else if (activeModal === 'TRANSFER') {
                  if (!transferTo.startsWith('0x') || transferTo.length < 40) {
                    return setFeedbackMsg('Alamat dompet 0x tujuan tidak valid.');
                  }
                  requirePinThen(async () => {
                    setIsProcessingPay(true);
                    try {
                      if (authenticated && wallets[0]) {
                        const provider = await wallets[0].getEthereumProvider();
                        const walletClient = getWalletClient(provider);
                        const [account] = await walletClient.getAddresses();
                        const bnbValue = (nominal / BNB_PRICE_IDR).toFixed(6);
                        const hash = await walletClient.sendTransaction({
                          account,
                          to: transferTo as `0x${string}`,
                          value: parseEther(bnbValue)
                        });
                        setTxHashLink(`${["https:", "", "bscscan.com", "tx", ""].join("/")}${hash}`);
                      }
                      const res = transferAsset(transferTo, nominal);
                      if (res.success) await dispatchCreatorFeeSplit(nominal * 0.001, authenticated ? wallets[0] : undefined);
                      setFeedbackMsg(res.message);
                    } catch (err: any) {
                      setFeedbackMsg(err?.shortMessage || err?.message || 'Transfer on-chain dibatalkan / gagal.');
                    } finally {
                      setIsProcessingPay(false);
                    }
                  });
                }
              }}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm"
            >
              {isProcessingPay ? 'Memproses...' : 'Konfirmasi Transaksi'}
            </button>
          </div>
        </div>
      )}

      {activeModal === 'ALERT' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl bg-[#12161C] border-t border-gray-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Price Alert Multi Trading</h3>
              <button onClick={() => setActiveModal(null)} className="p-1.5 rounded-full bg-gray-800 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={alertSymbol}
                onChange={(e) => setAlertSymbol(e.target.value.toUpperCase())}
                placeholder="Simbol (DSM)"
                className="w-1/3 px-3 py-2 rounded-xl bg-[#181E27] border border-gray-700 text-xs text-white"
              />
              <input
                type="number"
                value={alertPrice}
                onChange={(e) => setAlertPrice(e.target.value)}
                placeholder="Target Harga (Rp)"
                className="w-2/3 px-3 py-2 rounded-xl bg-[#181E27] border border-gray-700 text-xs text-white"
              />
            </div>
            <button
              onClick={() => {
                if (!alertSymbol || !Number(alertPrice)) return;
                addPriceAlert(alertSymbol, Number(alertPrice), 'ABOVE');
                setAlertPrice('');
              }}
              className="w-full py-2.5 rounded-xl bg-blue-600 text-xs font-bold text-white"
            >
              + Tambah Alert
            </button>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {priceAlerts.map((al) => (
                <div key={al.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#181E27] text-xs">
                  <span>
                    <strong className="text-white">{al.symbol}</strong> &gt; Rp{' '}
                    {al.targetPriceIDR.toLocaleString('id-ID')}
                  </span>
                  <button onClick={() => removePriceAlert(al.id)} className="text-red-400">
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeModal === 'REFERRAL' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl bg-[#12161C] border-t border-gray-800 p-5 space-y-4 text-center">
            <div className="flex justify-end">
              <button onClick={() => setActiveModal(null)} className="p-1.5 rounded-full bg-gray-800 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <Gift className="w-10 h-10 text-amber-400 mx-auto" />
            <h3 className="font-bold text-base text-white">Undang Teman ke Multi Trading</h3>
            <p className="text-xs text-gray-400">
              Dapatkan komisi 20% dari biaya transaksi setiap teman yang mendaftar menggunakan kode referral kamu.
            </p>
            <div className="p-3 rounded-xl bg-[#181E27] border border-dashed border-amber-500/40 font-mono text-sm font-bold text-amber-400">
              MULTITRADE2026
            </div>
          </div>
        </div>
      )}

      <PinModal
        isOpen={pinOpen}
        onClose={() => setPinOpen(false)}
        onSuccess={() => {
          if (pendingAction) pendingAction();
        }}
      />
    </div>
  );
}

