'use client';

import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Calculator, Newspaper, Gauge } from 'lucide-react';
import { DEV_COINS } from '@/lib/contracts';

export default function ExplorePage() {
  const [fearGreedScore] = useState(68);
  const [simAsset, setSimAsset] = useState('DSM');
  const [simMonthlyIDR, setSimMonthlyIDR] = useState(500000);
  const [simMonths, setSimMonths] = useState(12);
  const [copiedCA, setCopiedCA] = useState<string | null>(null);

  const annualGrowthMap: Record<string, number> = {
    DSM: 1.85,
    WGN: 1.45,
    LDS: 1.25,
    NXC: 2.1,
    BTC: 0.65,
    NVDA: 0.45
  };

  const totalInvested = simMonthlyIDR * simMonths;
  const growthRate = annualGrowthMap[simAsset] || 0.5;
  const projectedValue = totalInvested * (1 + growthRate * (simMonths / 12));
  const projectedProfit = projectedValue - totalInvested;

  const handleCopy = (ca: string) => {
    navigator.clipboard.writeText(ca);
    setCopiedCA(ca);
    setTimeout(() => setCopiedCA(null), 2000);
  };

  const newsItems = [
    {
      title: 'Ekosistem BNB Chain & Four.meme Catat Lonjakan Volume Token Baru',
      source: 'Multi Trading Insight',
      time: '2 jam lalu'
    },
    {
      title: 'Saham Teknologi AI & Semikonduktor (NVDA, AMD) Pimpin Penguatan Pasar AS',
      source: 'Global Market Desk',
      time: '5 jam lalu'
    },
    {
      title: 'Strategi Nabung Rutin (DCA) Terbukti Redam Volatilitas Aset Kripto',
      source: 'Akademi Multi Trading',
      time: '1 hari lalu'
    }
  ];

  return (
    <div className="p-4 space-y-5">
      <h1 className="text-lg font-extrabold text-white">Jelajah & Edukasi Pasar</h1>

      {/* CRYPTO FEAR & GREED INDEX */}
      <section className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Crypto Fear & Greed Index</h2>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-xs font-bold">
            Greed ({fearGreedScore}/100)
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="w-full h-3.5 rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500 relative">
            <div
              className="w-4 h-4 rounded-full bg-white border-2 border-black shadow absolute -top-0.5 transition-all"
              style={{ left: `calc(${fearGreedScore}% - 8px)` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>0 • Extreme Fear</span>
            <span>50 • Netral</span>
            <span>100 • Extreme Greed</span>
          </div>
        </div>
      </section>

      {/* KALKULATOR SIMULASI INVESTASI (WHAT-IF CALCULATOR) */}
      <section className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-3.5">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-bold text-white">Simulasi Investasi (What-If)</h2>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['DSM', 'WGN', 'LDS', 'NXC', 'BTC', 'NVDA'].map((sym) => (
            <button
              key={sym}
              onClick={() => setSimAsset(sym)}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                simAsset === sym ? 'bg-blue-600 text-white' : 'bg-[#1D2430] text-gray-400'
              }`}
            >
              {sym}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Investasi Rutin / Bulan</span>
            <span className="font-bold text-white">Rp {simMonthlyIDR.toLocaleString('id-ID')}</span>
          </div>
          <input
            type="range"
            min={100000}
            max={10000000}
            step={100000}
            value={simMonthlyIDR}
            onChange={(e) => setSimMonthlyIDR(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Jangka Waktu</span>
            <span className="font-bold text-white">{simMonths} Bulan</span>
          </div>
          <input
            type="range"
            min={1}
            max={36}
            value={simMonths}
            onChange={(e) => setSimMonths(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="p-3 rounded-xl bg-[#0E1217] border border-gray-800 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-gray-400 block text-[10px]">Total Modal</span>
            <span className="font-bold text-white">Rp {totalInvested.toLocaleString('id-ID')}</span>
          </div>
          <div>
            <span className="text-gray-400 block text-[10px]">Estimasi Nilai Akhir</span>
            <span className="font-bold text-emerald-400">
              Rp {Math.round(projectedValue).toLocaleString('id-ID')} (+
              {Math.round((projectedProfit / totalInvested) * 100)}%)
            </span>
          </div>
        </div>
      </section>

      {/* PROFIL & KONTRAK PINTAR 4 KOIN DEV (FOUR.MEME) */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-white">Profil 4 Koin Ekosistem (Four.meme)</h2>
        {DEV_COINS.map((coin) => (
          <div key={coin.symbol} className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-white">{coin.symbol}</span>
                <span className="text-xs text-gray-400 ml-2">{coin.name}</span>
              </div>
              <a
                href={`https://four.meme{coin.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 flex items-center gap-1"
              >
                Four.meme <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">{coin.description}</p>
            <div className="flex items-center justify-between p-2 rounded-xl bg-[#0E1217] text-[11px]">
              <span className="font-mono text-gray-300 truncate max-w-[210px]">{coin.address}</span>
              <button
                onClick={() => handleCopy(coin.address)}
                className="flex items-center gap-1 text-blue-400 font-semibold"
              >
                {copiedCA === coin.address ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCA === coin.address ? 'Tersalin' : 'Salin CA'}
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* BERITA PASAR */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold text-white">Berita Pasar Terkini</h2>
        </div>
        {newsItems.map((n, i) => (
          <div key={i} className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 space-y-1">
            <p className="text-xs font-bold text-white leading-snug">{n.title}</p>
            <p className="text-[11px] text-gray-400">
              {n.source} • {n.time}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}

