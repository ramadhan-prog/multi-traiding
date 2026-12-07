'use client';

import React, { useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import {
  Wallet,
  PiggyBank,
  History,
  KeyRound,
  ShieldCheck,
  TrendingUp,
  Layers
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
  const {
    hideBalance,
    idrBalance,
    usdtBalance,
    bnbBalance,
    earnBalanceIDR,
    holdings,
    transactions,
    treasuryPools,
    treasuryResetCount,
    stakeToEarn
  } = useAppStore();

  const [earnAmount, setEarnAmount] = useState('');
  const [earnMsg, setEarnMsg] = useState('');
  const [pinOpen, setPinOpen] = useState(false);

  const fmt = (val: number) =>
    hideBalance ? 'Rp ••••••' : 'Rp ' + Math.round(val).toLocaleString('id-ID');

  const holdingList = Object.values(holdings);

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-extrabold text-white">Wallet Multi Trading</h1>
        {authenticated && (
          <button
            onClick={() => setPinOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold"
          >
            <KeyRound className="w-3.5 h-3.5" /> Export Key
          </button>
        )}
      </div>

      {/* SALDO TUNAI & KRIPTO UTAMA */}
      <section className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-3">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Wallet className="w-4 h-4 text-blue-400" />
          <span>Saldo Likuid & Gas Fee</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#0E1217] border border-gray-800">
            <span className="text-gray-400 block text-[10px]">Rupiah (IDR)</span>
            <span className="font-bold text-white mt-0.5 block">{fmt(idrBalance)}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0E1217] border border-gray-800">
            <span className="text-gray-400 block text-[10px]">USDT</span>
            <span className="font-bold text-white mt-0.5 block">
              {hideBalance ? '••••' : `${usdtBalance.toFixed(2)} USDT`}
            </span>
            <span className="text-[10px] text-gray-500">{fmt(usdtBalance * IDR_PER_USD)}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0E1217] border border-gray-800">
            <span className="text-gray-400 block text-[10px]">BNB (Gas)</span>
            <span className="font-bold text-white mt-0.5 block">
              {hideBalance ? '••••' : `${bnbBalance.toFixed(4)} BNB`}
            </span>
            <span className="text-[10px] text-gray-500">{fmt(bnbBalance * BNB_PRICE_IDR)}</span>
          </div>
        </div>
      </section>

      {/* PORTOFOLIO ASET (AVERAGE BUY PRICE & PNL) */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">Aset Investasi ({holdingList.length})</h2>
        </div>

        {holdingList.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4 bg-[#151A22] rounded-2xl border border-gray-800">
            Belum ada aset kripto atau saham dimiliki.
          </p>
        ) : (
          holdingList.map((item) => {
            const devMatch = DEV_COINS.find((c) => c.symbol === item.symbol);
            const stockMatch = STOCK_LIST.find((s) => s.symbol === item.symbol);
            const currentPrice = devMatch
              ? devMatch.priceIDR
              : stockMatch
              ? stockMatch.priceIDR
              : item.avgBuyPriceIDR;

            const marketValueIDR = item.qty * currentPrice;
            const costBasisIDR = item.qty * item.avgBuyPriceIDR;
            const pnlIDR = marketValueIDR - costBasisIDR;
            const pnlPct = costBasisIDR > 0 ? (pnlIDR / costBasisIDR) * 100 : 0;

            return (
              <div key={item.symbol} className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-sm text-white">{item.symbol}</span>
                    <span className="text-xs text-gray-400 ml-2">{item.name}</span>
                  </div>
                  <span className="font-bold text-sm text-white">{fmt(marketValueIDR)}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-800/80 text-[11px]">
                  <div>
                    <span className="text-gray-400 block">Harga Beli Rata2</span>
                    <span className="text-gray-200 font-semibold">
                      Rp {Math.round(item.avgBuyPriceIDR).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Harga Pasar</span>
                    <span className="text-gray-200 font-semibold">
                      Rp {Math.round(currentPrice).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400 block">Untung / Rugi</span>
                    <span className={`font-bold ${pnlIDR >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {hideBalance
                        ? '••••'
                        : `${pnlIDR >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* MULTI TRADING EARN (STAKING FLEXIBLE) */}
      <section className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Multi Trading Earn (APY 8.5%)</h2>
          </div>
          <span className="text-xs font-bold text-amber-400">{fmt(earnBalanceIDR)}</span>
        </div>

        <div className="flex gap-2">
          <input
            type="number"
            value={earnAmount}
            onChange={(e) => setEarnAmount(e.target.value)}
            placeholder="Nominal IDR ke Earn"
            className="w-2/3 px-3 py-2 rounded-xl bg-[#0E1217] border border-gray-700 text-xs text-white outline-none"
          />
          <button
            onClick={() => {
              const val = Number(earnAmount);
              if (!val || val <= 0) return setEarnMsg('Masukkan nominal valid.');
              const res = stakeToEarn(val);
              setEarnMsg(res.message);
              if (res.success) setEarnAmount('');
            }}
            className="w-1/3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs"
          >
            Simpan
          </button>
        </div>
        {earnMsg && <p className="text-[11px] text-emerald-400">{earnMsg}</p>}
      </section>

      {/* MONITOR TREASURY BIAYA LAYANAN */}
      <section className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <h2 className="text-xs font-bold text-white">Treasury Biaya Layanan (Auto-Reset Rp 10rb)</h2>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
            Siklus Reset: {treasuryResetCount}x
          </span>
        </div>
        <div className="space-y-1.5 text-xs">
          {Object.entries(treasuryPools).map(([pool, val]) => (
            <div key={pool} className="flex justify-between text-gray-400">
              <span>{pool}</span>
              <span className="text-white font-mono">Rp {Math.round(val).toLocaleString('id-ID')}</span>
            </div>
          ))}
        </div>
      </section>

      {/* RIWAYAT TRANSAKSI */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">Riwayat Transaksi</h2>
        </div>

        <div className="space-y-2">
          {transactions.slice(0, 15).map((tx) => (
            <div key={tx.id} className="p-3 rounded-xl bg-[#151A22] border border-gray-800 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-white">
                  {tx.type} • {tx.asset}
                </span>
                <span className="block text-[10px] text-gray-500 mt-0.5">{tx.timestamp}</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-gray-200 block">{fmt(tx.totalIDR)}</span>
                {tx.feeIDR > 0 && (
                  <span className="text-[10px] text-gray-400">
                    Fee: Rp {Math.round(tx.feeIDR).toLocaleString('id-ID')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <PinModal
        isOpen={pinOpen}
        onClose={() => setPinOpen(false)}
        onSuccess={() => exportWallet()}
        title="Verifikasi PIN Export Key"
      />
    </div>
  );
}

