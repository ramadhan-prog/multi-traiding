'use client';

import React, { useState } from 'react';
import { TrendingUp, TrendingDown, XCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const PAIRS = [
  { pair: 'BTC/USDT', tv: 'BINANCE:BTCUSDT', price: 96500 },
  { pair: 'ETH/USDT', tv: 'BINANCE:ETHUSDT', price: 3420 },
  { pair: 'BNB/USDT', tv: 'BINANCE:BNBUSDT', price: 615 },
  { pair: 'SOL/USDT', tv: 'BINANCE:SOLUSDT', price: 215 }
];

export default function FuturesPage() {
  const { idrBalance, futuresPositions, openFuturesPosition, closeFuturesPosition } = useAppStore();
  const [selectedPair, setSelectedPair] = useState(PAIRS[0]);
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [leverage, setLeverage] = useState(10);
  const [marginInput, setMarginInput] = useState('');
  const [tpInput, setTpInput] = useState('');
  const [slInput, setSlInput] = useState('');
  const [msg, setMsg] = useState('');

  const handleOpen = () => {
    const margin = Number(marginInput);
    if (!margin || margin < 10000) {
      setMsg('Minimal margin Rp 10.000');
      return;
    }
    const res = openFuturesPosition(selectedPair.pair, side, leverage, margin, selectedPair.price);
    if (res.success && (Number(tpInput) > 0 || Number(slInput) > 0)) {
      useAppStore.setState((prev) => ({
        futuresPositions: prev.futuresPositions.map((p, idx) =>
          idx === 0 ? { ...p, takeProfitPrice: Number(tpInput) || undefined, stopLossPrice: Number(slInput) || undefined } : p
        )
      }));
    }
    if (res.success) { setTpInput(""); setSlInput(""); }
    setMsg(res.message);
    if (res.success) setMarginInput('');
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-extrabold text-white">Futures Perpetual</h1>
        <span className="text-xs text-gray-400">
          Saldo: <strong className="text-white">Rp {Math.round(idrBalance).toLocaleString('id-ID')}</strong>
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {PAIRS.map((p) => (
          <button
            key={p.pair}
            onClick={() => setSelectedPair(p)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
              selectedPair.pair === p.pair
                ? 'bg-blue-600 text-white'
                : 'bg-[#151A22] text-gray-400 border border-gray-800'
            }`}
          >
            {p.pair} (${p.price.toLocaleString()})
          </button>
        ))}
      </div>

      <div className="rounded-2xl overflow-hidden border border-gray-800 h-[250px] bg-[#151A22]">
        <iframe
          src={`https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(
            selectedPair.tv
          )}&interval=15&theme=dark&style=1&locale=id`}
          className="w-full h-full border-0"
          title="Futures Chart"
        />
      </div>

      <div className="p-4 rounded-2xl bg-[#151A22] border border-gray-800 space-y-3">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0E1217]">
          <button
            onClick={() => setSide('LONG')}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
              side === 'LONG' ? 'bg-emerald-600 text-white' : 'text-gray-400'
            }`}
          >
            <TrendingUp className="w-4 h-4" /> Long (Naik)
          </button>
          <button
            onClick={() => setSide('SHORT')}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
              side === 'SHORT' ? 'bg-red-600 text-white' : 'text-gray-400'
            }`}
          >
            <TrendingDown className="w-4 h-4" /> Short (Turun)
          </button>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">Leverage</span>
            <span className="font-bold text-blue-400">{leverage}x</span>
          </div>
          <input
            type="range"
            min={1}
            max={50}
            value={leverage}
            onChange={(e) => setLeverage(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">Margin (IDR)</label>
          <input
            type="number"
            value={marginInput}
            onChange={(e) => setMarginInput(e.target.value)}
            placeholder="Contoh: 100000"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1217] border border-gray-700 text-sm text-white outline-none"
          />
          <p className="text-[11px] text-gray-400 mt-1">Biaya pembukaan posisi: 0,05% (otomatis ke Treasury)</p>
        </div>

        {msg && <p className="text-xs text-blue-400 font-medium">{msg}</p>}

        <button
          onClick={handleOpen}
          className={`w-full py-3 rounded-xl font-bold text-sm text-white ${
            side === 'LONG' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
          }`}
        >
          Buka Posisi {side} {leverage}x
        </button>
      </div>

      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-white">Posisi Aktif ({futuresPositions.length})</h2>
        {futuresPositions.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">Belum ada posisi Futures aktif.</p>
        ) : (
          futuresPositions.map((pos) => {
            const currentP = PAIRS.find((p) => p.pair === pos.pair)?.price || pos.entryPrice * 1.015;
            const diff =
              pos.side === 'LONG'
                ? (currentP - pos.entryPrice) / pos.entryPrice
                : (pos.entryPrice - currentP) / pos.entryPrice;
            const pnl = pos.marginIDR * pos.leverage * diff;

            return (
              <div key={pos.id} className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        pos.side === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {pos.side} {pos.leverage}x
                    </span>
                    <span className="font-bold text-xs text-white">{pos.pair}</span>
                  </div>
                  <button
                    onClick={() => closeFuturesPosition(pos.id, currentP)}
                    className="flex items-center gap-1 text-xs text-amber-400 font-semibold"
                  >
                    <XCircle className="w-4 h-4" /> Tutup
                  </button>
                </div>
                <div className="grid grid-cols-3 text-[11px] text-gray-400">
                  <div>
                    Margin: <span className="text-white block">Rp {pos.marginIDR.toLocaleString('id-ID')}</span>
                  </div>
                  <div>
                    Entry: <span className="text-white block">${pos.entryPrice.toLocaleString()}</span>
                  </div>
                  <div>
                    PnL:{' '}
                    <span className={`font-bold block ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {pnl >= 0 ? '+' : ''}Rp {Math.round(pnl).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

