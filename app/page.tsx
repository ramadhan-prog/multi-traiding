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
          <button
            onClick={() => setActiveModal('ALERT')}
            className="relative p-2 rounded-full bg-[#151A22] border border-gray-800 text-gray-300 hover:text-white"
          >
            <Bell className="w-4 h-4" />
            {priceAlerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500" />
            )}
          </button>
          <button
            onClick={() => setActiveModal('REFERRAL')}
            className="p-2 rounded-full bg-[#151A22] border border-gray-800 text-amber-400 hover:text-amber-300"
          >
            <Gift className="w-4 h-4" />
          </button>
          <button
            onClick={() => (authenticated ? setActiveModal('PROFILE') : login())}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-400 text-xs font-semibold hover:bg-blue-600/30"
          >
            <Wallet className="w-3.5 h-3.5" />
            {authenticated && walletAddress
              ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
              : 'Masuk'}
          </button>
        </div>
      </header>

      <section className="rounded-2xl bg-gradient-to-b from-[#161C26] to-[#11151C] border border-gray-800/80 p-4 shadow-lg">
        <div className="flex items-center justify-between mb-1">
          <Link href="/wallet" className="text-xs text-gray-400 hover:text-gray-200 flex items-center gap-1">
            Total Nilai Aset &gt;
          </Link>
          <button onClick={toggleHideBalance} className="text-gray-400 hover:text-white p-1">
            {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="text-2xl font-extrabold tracking-tight text-white mb-1.5">
          {formatIDR(totalPortfolioIDR)}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-gray-400">Keuntungan (PnL):</span>
          <span
            className={`font-semibold px-2 py-0.5 rounded-md ${
              totalUnrealizedPnLIDR >= 0
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-red-500/15 text-red-400'
            }`}
          >
            {hideBalance
              ? '••••••'
              : `${totalUnrealizedPnLIDR >= 0 ? '+' : ''}Rp ${Math.round(
                  totalUnrealizedPnLIDR
                ).toLocaleString('id-ID')} (${
                  totalUnrealizedPnLPercent >= 0 ? '+' : ''
                }${totalUnrealizedPnLPercent.toFixed(2)}%)`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-4">
          <button
            onClick={() => {
              setFeedbackMsg('');
              setAmountInput('');
              setActiveModal('DEPOSIT');
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/20"
          >
            <ArrowDownLeft className="w-4 h-4" />
            Deposit
          </button>
          <button
            onClick={() => {
              setFeedbackMsg('');
              setAmountInput('');
              setActiveModal('WITHDRAW');
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1E2530] hover:bg-gray-800 text-gray-200 font-semibold text-xs border border-gray-700/60 transition"
          >
            <ArrowUpRight className="w-4 h-4" />
            Tarik
          </button>
          <button
            onClick={() => {
              setFeedbackMsg('');
              setAmountInput('');
              setTransferTo('');
              setActiveModal('TRANSFER');
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1E2530] hover:bg-gray-800 text-gray-200 font-semibold text-xs border border-gray-700/60 transition"
          >
            <Send className="w-4 h-4" />
            Transfer
          </button>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-y-4 gap-x-2 py-1">
        {quickMenus.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              onClick={m.action}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#151A22] border border-gray-800/90 group-hover:border-gray-700 flex items-center justify-center transition">
                <Icon className={`w-5 h-5 ${m.color}`} />
              </div>
              <span className="text-[11px] text-gray-300 font-medium text-center leading-tight">
                {m.label}
              </span>
            </button>
          );
        })}
      </section>
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Koin Ekosistem Utama</h2>
          <Link href="/market?tab=dev" className="text-xs text-blue-400 font-medium">
            Lihat Semua &gt;
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {DEV_COINS[0] && (
            <div
              onClick={() => router.push(`/market?tab=dev&coin=${DEV_COINS[0].symbol}`)}
              className="rounded-2xl bg-[#151A22] border border-gray-800/90 hover:border-blue-500/50 p-3.5 flex flex-col justify-between cursor-pointer transition"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 text-[10px] font-bold">
                    {DEV_COINS[0].symbol}
                  </span>
                  <span className="text-[10px] text-gray-400">Four.meme</span>
                </div>
                <p className="text-xs text-gray-400">{DEV_COINS[0].name}</p>
                <p className="text-base font-extrabold text-white mt-0.5">
                  Rp {DEV_COINS[0].priceIDR.toLocaleString('id-ID')}
                </p>
              </div>

              <div className="my-3">
                {renderMiniSparkline(DEV_COINS[0].sparkline, DEV_COINS[0].change24h >= 0)}
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-emerald-400 font-semibold">
                  +{DEV_COINS[0].change24h}%
                </span>
                <span className="text-gray-400">BC {DEV_COINS[0].bondingProgress}%</span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {DEV_COINS.slice(1, 4).map((coin) => {
              const isPos = coin.change24h >= 0;
              return (
                <div
                  key={coin.symbol}
                  onClick={() => router.push(`/market?tab=dev&coin=${coin.symbol}`)}
                  className="rounded-2xl bg-[#151A22] border border-gray-800/90 hover:border-blue-500/50 p-2.5 flex items-center justify-between cursor-pointer transition"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{coin.symbol}</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          isPos ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {isPos ? '+' : ''}
                        {coin.change24h}%
                      </span>
                    </div>
                    <p className="text-xs font-bold text-gray-200 mt-0.5">
                      Rp {coin.priceIDR.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="scale-75 origin-right">
                    {renderMiniSparkline(coin.sparkline, isPos)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {activeModal === 'PROFILE' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl bg-[#12161C] border-t border-gray-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Dompet Multi Trading</h3>
              <button onClick={() => setActiveModal(null)} className="p-1.5 rounded-full bg-gray-800 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#181E27] border border-gray-800 space-y-2">
              <p className="text-xs text-gray-400">Alamat Wallet (BSC / BEP-20)</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-gray-200 truncate">
                  {walletAddress || 'Belum terhubung'}
                </span>
                <button
                  onClick={handleCopyAddress}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-400 text-xs font-medium"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Tersalin' : 'Salin'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                onClick={() => connectWallet()}
                className="w-full py-3 rounded-xl bg-[#1C232E] hover:bg-gray-800 text-sm font-semibold text-white flex items-center justify-center gap-2 border border-gray-700"
              >
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                Hubungkan Trust Wallet / Eksternal
              </button>

              <button
                onClick={() => {
                  setActiveModal(null);
                  requirePinThen(() => exportWallet());
                }}
                className="w-full py-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-sm font-semibold text-amber-400 flex items-center justify-center gap-2 border border-amber-500/30"
              >
                <KeyRound className="w-4 h-4" />
                Export Private Key (Wajib PIN)
              </button>

              <button
                onClick={() => {
                  logout();
                  setActiveModal(null);
                }}
                className="w-full py-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-sm font-semibold text-red-400 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )}
      {(activeModal === 'DEPOSIT' || activeModal === 'WITHDRAW' || activeModal === 'TRANSFER') && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl bg-[#12161C] border-t border-gray-800 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">
                {activeModal === 'DEPOSIT'
                  ? 'Deposit Saldo IDR'
                  : activeModal === 'WITHDRAW'
                  ? 'Tarik Dana (Bank & E-Wallet)'
                  : 'Kirim Kripto ke Dompet Lain (BSC)'}
              </h3>
              <button
                onClick={() => {
                  setActiveModal(null);
                  setTxHashLink('');
                  setFeedbackMsg('');
                }}
                className="p-1.5 rounded-full bg-gray-800 text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'DEPOSIT' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B0E14] border border-gray-800">
                  {[
                    { id: 'QRIS', label: 'QRIS', def: 'QRIS Instan' },
                    { id: 'EWALLET', label: 'E-Wallet', def: 'DANA' },
                    { id: 'CRYPTO', label: 'Kripto BSC', def: 'USDT/BNB (BEP20)' }
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => {
                        setPayChannel(ch.id as any);
                        setPayProvider(ch.def);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold transition ${
                        payChannel === ch.id ? 'bg-blue-600 text-white' : 'text-gray-400'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>

                {payChannel === 'BANK' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {['BCA', 'BRI', 'Mandiri', 'BNI'].map((bank) => (
                      <button
                        key={bank}
                        onClick={() => setPayProvider(`${bank} Virtual Account`)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          payProvider.startsWith(bank)
                            ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                            : 'bg-[#181E27] border-gray-800 text-gray-300'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                )}

                {payChannel === 'CRYPTO' && (
                  <div className="p-3 rounded-xl bg-[#181E27] border border-amber-500/40 space-y-2">
                    <div className="text-[11px] text-amber-400 font-semibold">Kirim USDT / BNB (Jaringan BSC BEP-20) ke:</div>
                    <div className="p-2 rounded-lg bg-black/50 text-[11px] font-mono text-white break-all select-all">
                      0x32bb8B9006D4f4bfFa926Ddc56F51C08d1112ea3
                    </div>
                    <input
                      type="text"
                      value={cryptoTxHash}
                      onChange={(e) => setCryptoTxHash(e.target.value)}
                      placeholder="Tempel Transaction Hash (0x...) di sini"
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-gray-700 text-xs text-white outline-none"
                    />
                  </div>
                )}

                {payChannel === 'EWALLET' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {['DANA', 'GoPay'].map((ew) => (
                      <button
                        key={ew}
                        onClick={() => setPayProvider(ew)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          payProvider === ew
                            ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                            : 'bg-[#181E27] border-gray-800 text-gray-300'
                        }`}
                      >
                        {ew}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {activeModal === 'WITHDRAW' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-1.5">Pilih Bank / E-Wallet Tujuan</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {['BCA', 'BRI', 'Mandiri', 'BNI', 'DANA', 'OVO', 'GoPay', 'ShopeePay'].map((dest) => (
                      <button
                        key={dest}
                        onClick={() => setPayProvider(dest)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          payProvider === dest
                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                            : 'bg-[#181E27] border-gray-800 text-gray-300'
                        }`}
                      >
                        {dest}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Nomor Rekening / Nomor HP E-Wallet</label>
                  <input
                    type="text"
                    value={destAccount}
                    onChange={(e) => setDestAccount(e.target.value)}
                    placeholder="Contoh: 081234567890 atau 1234567890"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E27] border border-gray-700 text-sm text-white outline-none"
                  />
                </div>
              </div>
            )}

            {activeModal === 'TRANSFER' && (
              <div>
                <label className="text-xs text-gray-400 block mb-1">Alamat Dompet Tujuan (BEP-20 / 0x...)</label>
                <input
                  type="text"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E27] border border-gray-700 text-sm text-white outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-xs text-gray-400 block mb-1">Nominal (IDR)</label>
              <input
                type="number"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Contoh: 100000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E27] border border-gray-700 text-sm text-white outline-none"
              />
                    {(activeModal === 'DEPOSIT' || activeModal === 'WITHDRAW') && (
                      <div className="grid grid-cols-3 gap-2 mt-2.5">
                        {(activeModal === 'DEPOSIT'
                          ? [15000, 30000, 50000, 100000, 250000, 500000]
                          : [20000, 50000, 100000, 250000, 500000, 1000000]
                        ).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAmountInput(String(val))}
                            className={`py-2 px-2 rounded-lg text-xs font-medium border transition ${
                              Number(amountInput) === val
                                ? "bg-blue-600 border-blue-500 text-white"
                                : "bg-[#181E27] border-gray-700 text-gray-300 hover:border-gray-500"
                            }`}
                          >
                            Rp {val.toLocaleString("id-ID")}
                          </button>
                        ))}
                      </div>
                    )}
                    {activeModal === 'TRANSFER' && (
                <p className="text-[11px] text-gray-400 mt-1">
                  Estimasi kirim: {(Number(amountInput || 0) / BNB_PRICE_IDR).toFixed(5)} BNB (On-Chain BSC)
                </p>
              )}
              {activeModal === 'WITHDRAW' && (
                <p className="text-[11px] text-gray-400 mt-1">Biaya admin penarikan: Rp 2.500</p>
              )}
            </div>

            {paymentDetail && activeModal === 'DEPOSIT' && (
                  <div className="p-4 rounded-xl bg-[#181E27] border border-emerald-500/40 space-y-3 text-center">
                    <div className="text-xs font-semibold text-emerald-400">
                      Menunggu Pembayaran • {paymentDetail.channel} ({paymentDetail.provider})
                    </div>
                    {paymentDetail.qrString && (
                      <div className="bg-white p-3 rounded-xl inline-block mx-auto">
                        <img
                          src={"https://" + "api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + encodeURIComponent(paymentDetail.qrString)}
                          alt="QRIS Code"
                          className="w-44 h-44 mx-auto"
                        />
                      </div>
                    )}
                    {paymentDetail.vaNumber && (
                      <div className="p-2.5 rounded-lg bg-black/40 border border-gray-700">
                        <div className="text-[11px] text-gray-400">Nomor Virtual Account</div>
                        <div className="text-base font-mono font-bold text-white tracking-wider select-all mt-0.5">
                          {paymentDetail.vaNumber}
                        </div>
                      </div>
                    )}
                    {paymentDetail.paymentUrl && (
                      <a
                        href={paymentDetail.paymentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                      >
                        Buka Halaman Pembayaran ({paymentDetail.provider}) ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setFeedbackMsg('Mengecek status pembayaran ke Duitku...');
                        try {
                          const res = await fetch('/api/payment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'CHECK_STATUS', refId: paymentDetail.refId })
                          });
                          const data = await res.json();
                          if (data.success && data.paid) {
                            depositIDR(Number(paymentDetail.amount));
                            setFeedbackMsg(`Pembayaran Rp ${Number(paymentDetail.amount).toLocaleString("id-ID")} terverifikasi! Saldo masuk.`);
                            setPaymentDetail(null);
                            setTimeout(() => setActiveModal(null), 1500);
                          } else {
                            setFeedbackMsg(`Status: ${data.message || 'Menunggu pembayaran masuk...'}`);
                          }
                        } catch {
                          setFeedbackMsg('Gagal mengecek status pembayaran.');
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                    >
                      Cek Status Pembayaran ↻
                    </button>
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
                      setPaymentDetail({
                        channel: payChannel,
                        provider: payProvider,
                        amount: nominal,
                        refId: data.refId,
                        qrString: data.qrString,
                        vaNumber: data.paymentCode,
                        paymentUrl: waUrl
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

