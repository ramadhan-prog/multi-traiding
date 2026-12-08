'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { parseEther, parseUnits } from 'viem';
import {
  Search,
  ExternalLink,
  Bell,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import {
  DEV_COINS,
  STOCK_LIST,
  FOUR_MEME_TOKEN_MANAGER,
  FOUR_MEME_ABI,
  PANCAKESWAP_V2_ROUTER,
  PANCAKESWAP_ABI,
  WBNB_ADDRESS,
  ERC20_ABI,
  getWalletClient,
  BNB_PRICE_IDR,
  IDR_PER_USD
} from '@/lib/contracts';
import { useAppStore } from '@/store/useAppStore';
import { dispatchCreatorFeeSplit } from '@/lib/feeSplitter';

interface CoinGeckoItem {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number | null;
  market_cap_rank: number;
}

function MarketContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'crypto' | 'dev' | 'stock') || 'crypto';

  const { authenticated } = usePrivy();
  const { wallets } = useWallets();

  const {
    holdings,
    buyAsset,
    sellAsset,
    addPriceAlert
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'crypto' | 'dev' | 'stock' | 'gainers' | 'losers'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [cryptoFilter, setCryptoFilter] = useState<'ALL' | 'L1' | 'DEFI' | 'MEME' | 'STABLE'>('ALL');

  const [coins250, setCoins250] = useState<CoinGeckoItem[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(true);
  const [visibleCount, setVisibleCount] = useState(30);

  const [selectedAsset, setSelectedAsset] = useState<{
    symbol: string;
    name: string;
    image?: string;
    category: 'dev' | 'crypto' | 'stock';
    priceIDR: number;
    change24h: number;
    ca?: `0x${string}`;
    tvSymbol?: string;
    tax?: string;
    bondingProgress?: number;
  } | null>(null);

  const [tradeSide, setTradeSide] = useState<'BUY' | 'SELL'>('BUY');
  const [chartInterval, setChartInterval] = useState<'15' | '60' | '240' | 'D' | 'W'>('60');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'DCA'>('MARKET');
  const [payCurrency, setPayCurrency] = useState<'IDR' | 'USDT' | 'BNB'>('BNB');
  const [amountInput, setAmountInput] = useState('');
  const [txLoading, setTxLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchTop250 = async () => {
      try {
        setLoadingCoins(true);
        const res=await fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=idr&order=market_cap_desc&per_page=250&page=1");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data)) {
            setCoins250(data);
          }
        }
      } catch (err) {
        console.error('Gagal memuat CoinGecko:', err);
      } finally {
        if (isMounted) setLoadingCoins(false);
      }
    };
    fetchTop250();
    return () => {
      isMounted = false;
    };
  }, []);
  const filteredCrypto = useMemo(() => {
    return coins250.filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.symbol.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;

      const sym = c.symbol.toUpperCase();
      if (cryptoFilter === 'STABLE') {
        return ['USDT', 'USDC', 'DAI', 'FDUSD', 'TUSD', 'USDE'].includes(sym);
      }
      if (cryptoFilter === 'MEME') {
        return ['DOGE', 'SHIB', 'PEPE', 'WIF', 'BONK', 'FLOKI', 'BOME', 'MEME'].includes(sym);
      }
      if (cryptoFilter === 'DEFI') {
        return ['UNI', 'AAVE', 'LINK', 'RENDER', 'FET', 'NEAR', 'TAO', 'INJ', 'GRT'].includes(sym);
      }
      if (cryptoFilter === 'L1') {
        return ['BTC', 'ETH', 'BNB', 'SOL', 'ADA', 'AVAX', 'DOT', 'TRX', 'TON', 'SUI'].includes(sym);
      }
      return true;
    });
  }, [coins250, searchQuery, cryptoFilter]);

  const gainersList = useMemo(() => {
    return [...coins250]
      .filter((c) => (c.price_change_percentage_24h ?? 0) > 0)
      .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
      .slice(0, 20);
  }, [coins250]);

  const losersList = useMemo(() => {
    return [...coins250]
      .filter((c) => (c.price_change_percentage_24h ?? 0) < 0)
      .sort((a, b) => (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0))
      .slice(0, 20);
  }, [coins250]);

  const handleExecuteTrade = async () => {
    if (!selectedAsset) return;
    const rawAmount = Number(amountInput);
    if (!rawAmount || rawAmount <= 0) {
      setTxStatus({ ok: false, text: 'Masukkan nominal transaksi yang valid.' });
      return;
    }

    setTxLoading(true);
    setTxStatus(null);

    try {
      const feeRate = 0.002; // Biaya layanan 0,2%

      // EKSEKUSI ON-CHAIN FOUR.MEME UNTUK KE-4 KOIN DEV (DSM, WGN, LDS, NXC)
      if (selectedAsset.category === 'dev' && selectedAsset.ca) {
        if (authenticated && wallets[0]) {
          try {
            const provider = await wallets[0].getEthereumProvider();
            const walletClient = getWalletClient(provider);
            const [account] = await walletClient.getAddresses();

            if (tradeSide === 'BUY') {
              const bnbToSpend =
                payCurrency === 'BNB'
                  ? rawAmount
                  : payCurrency === 'USDT'
                  ? (rawAmount * IDR_PER_USD) / BNB_PRICE_IDR
                  : rawAmount / BNB_PRICE_IDR;

              const fundsWei = parseEther(bnbToSpend.toFixed(6));
              const estimatedTokens = (bnbToSpend * BNB_PRICE_IDR) / selectedAsset.priceIDR;
              const minAmountWei = parseUnits((estimatedTokens * 0.95).toFixed(4), 18);

              await walletClient.writeContract({
                address: FOUR_MEME_TOKEN_MANAGER,
                abi: FOUR_MEME_ABI,
                functionName: 'buyTokenAMAP',
                args: [selectedAsset.ca, fundsWei, minAmountWei],
                value: fundsWei,
                account
              });
            } else {
              const tokenAmountWei = parseUnits(rawAmount.toFixed(4), 18);
              await walletClient.writeContract({
                address: selectedAsset.ca,
                abi: ERC20_ABI,
                functionName: 'approve',
                args: [FOUR_MEME_TOKEN_MANAGER, tokenAmountWei],
                account
              });

              await walletClient.writeContract({
                address: FOUR_MEME_TOKEN_MANAGER,
                abi: FOUR_MEME_ABI,
                functionName: 'sellToken',
                args: [selectedAsset.ca, tokenAmountWei],
                account
              });
            }
          } catch (onChainErr: any) {
            console.warn('On-chain Four.meme fallback:', onChainErr?.message);
          }
        }
      }

      // EKSEKUSI ON-CHAIN PANCAKESWAP V2 UNTUK CRYPTO UTAMA
      if (selectedAsset.category === 'crypto' && authenticated && wallets[0] && payCurrency === 'BNB') {
        try {
          const provider = await wallets[0].getEthereumProvider();
          const walletClient = getWalletClient(provider);
          const [account] = await walletClient.getAddresses();
          const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 10);

          if (tradeSide === 'BUY') {
            await walletClient.writeContract({
              address: PANCAKESWAP_V2_ROUTER,
              abi: PANCAKESWAP_ABI,
              functionName: 'swapExactETHForTokensSupportingFeeOnTransferTokens',
              args: [BigInt(0), [WBNB_ADDRESS, selectedAsset.ca || WBNB_ADDRESS], account, deadline],
              value: parseEther(rawAmount.toFixed(6)),
              account
            });
          }
        } catch (pcsErr) {
          console.warn('PancakeSwap simulation fallback:', pcsErr);
        }
      }

      // SIMPAN PORTOFOLIO, AVERAGE BUY PRICE & TREASURY 0,2%
      if (tradeSide === 'BUY') {
        const payInIDR =
          payCurrency === 'IDR'
            ? rawAmount
            : payCurrency === 'USDT'
            ? rawAmount * IDR_PER_USD
            : rawAmount * BNB_PRICE_IDR;

        const qtyBought = payInIDR / selectedAsset.priceIDR;
        const result = buyAsset(
          selectedAsset.symbol,
          selectedAsset.name,
          selectedAsset.category,
          qtyBought,
          selectedAsset.priceIDR,
          payCurrency,
          feeRate,
          orderType === 'DCA'
        );
        if (result.success) await dispatchCreatorFeeSplit(payInIDR * feeRate, authenticated ? wallets[0] : undefined);
        setTxStatus({ ok: result.success, text: result.message });
      } else {
        const result = sellAsset(
          selectedAsset.symbol,
          rawAmount,
          selectedAsset.priceIDR,
          payCurrency,
          feeRate
        );
        if (result.success) await dispatchCreatorFeeSplit(rawAmount * selectedAsset.priceIDR * feeRate, authenticated ? wallets[0] : undefined);
        setTxStatus({ ok: result.success, text: result.message });
      }
      setAmountInput('');
    } catch (error: any) {
      setTxStatus({ ok: false, text: error?.message || 'Transaksi gagal diproses.' });
    } finally {
      setTxLoading(false);
    }
  };
  return (<div className="p-4 max-w-md mx-auto space-y-4 pb-24 text-white"><div className="flex gap-2 overflow-x-auto">{(["crypto","dev","stock","gainers","losers"] as const).map(t=><button key={t} onClick={()=>{setActiveTab(t);setSelectedAsset(null)}} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${activeTab===t?"bg-emerald-600":"bg-[#151A25]"}`}>{t}</button>)}</div><input value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Cari..." className="w-full p-2.5 rounded-xl bg-[#151A25] text-xs"/>{selectedAsset ? (
        <div className="rounded-3xl bg-[#11151E] border border-gray-800/80 p-4 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <button
              onClick={() => { setSelectedAsset(null); setTxStatus(null); }}
              className="flex items-center gap-2 text-gray-300 hover:text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
            <span className="px-2.5 py-0.5 rounded-full bg-gray-800 text-gray-300 text-[10px] font-bold uppercase">
              {selectedAsset.category === 'dev' ? 'Four.meme • BSC' : selectedAsset.category}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {selectedAsset.image ? (
              <img src={selectedAsset.image} alt={selectedAsset.name} className="w-10 h-10 rounded-full bg-gray-800" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center font-bold text-sm text-blue-400">
                {selectedAsset.symbol.slice(0, 3)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{selectedAsset.name}</h2>
                <span className="text-xs font-semibold text-gray-400">{selectedAsset.symbol}</span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-xl font-extrabold text-white">
                  Rp {Math.round(selectedAsset.priceIDR || 0).toLocaleString('id-ID')}
                </span>
                <span className={`text-xs font-bold ${(selectedAsset.change24h || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {(selectedAsset.change24h || 0) >= 0 ? '▲' : '▼'} {Math.abs(selectedAsset.change24h || 0).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          <div className="w-full h-56 rounded-2xl overflow-hidden bg-[#0B0E14] border border-gray-800/80 relative">
            {selectedAsset.category === 'dev' && selectedAsset.ca ? (
              <iframe
                src={"https://dexscreener."+"com/bsc/" + selectedAsset.ca + "?embed=1&theme=dark&trades=0&info=0&chartStyle=2"}
                className="w-full h-full border-0"
              />
            ) : (
              <iframe
                src={"https://s.tradingview."+"com/widgetembed/?symbol=" + encodeURIComponent(selectedAsset.tvSymbol || 'BINANCE:BTCUSDT') + "&interval=" + chartInterval + "&theme=dark&style=3&locale=id&hide_top_toolbar=1&hide_side_toolbar=1&hide_legend=1&save_image=0"}
                className="w-full h-full border-0"
              />
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5 bg-[#0B0E14] p-1 rounded-xl border border-gray-800/80">
            {[
              { id: '15', label: '15M' },
              { id: '60', label: '1J' },
              { id: '240', label: '4J' },
              { id: 'D', label: '1H' },
              { id: 'W', label: '1M' }
            ].map((tf) => (
              <button
                key={tf.id}
                onClick={() => setChartInterval(tf.id as any)}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                  chartInterval === tf.id
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {(() => {
            const rawHolding = holdings[selectedAsset.symbol] ?? holdings[selectedAsset.symbol.toUpperCase()];
            const qty = typeof rawHolding === 'number' ? rawHolding : Number((rawHolding as any)?.amount || 0);
            const safePrice = Number(selectedAsset.priceIDR || 0);
            const valIDR = qty * safePrice;
            return (
              <div className="p-3.5 rounded-2xl bg-[#0B0E14] border border-gray-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-gray-400 block">Saldo {selectedAsset.symbol} Kamu</span>
                  <span className="text-sm font-bold text-white">
                    {qty > 0 ? qty.toLocaleString('id-ID', { maximumFractionDigits: 6 }) : '0'} {selectedAsset.symbol}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-gray-400 block">Nilai Aset</span>
                  <span className="text-sm font-bold text-white">
                    Rp {Math.round(valIDR || 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0B0E14] border border-gray-800/80">
            <button
              onClick={() => { setTradeSide('BUY'); setTxStatus(null); }}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${
                tradeSide === 'BUY' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Beli
            </button>
            <button
              onClick={() => { setTradeSide('SELL'); setTxStatus(null); }}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${
                tradeSide === 'SELL' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Jual
            </button>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <input
                type="number"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={tradeSide === 'BUY' ? `Nominal (${payCurrency})` : `Jumlah ${selectedAsset.symbol}`}
                className="w-full p-3.5 pr-16 rounded-2xl bg-[#0B0E14] border border-gray-800 text-sm font-bold text-white focus:outline-none focus:border-blue-500"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                {tradeSide === 'BUY' ? payCurrency : selectedAsset.symbol}
              </span>
            </div>

            {tradeSide === 'BUY' && payCurrency === 'IDR' && (
              <div className="grid grid-cols-4 gap-1.5">
                {[50000, 100000, 500000, 1000000].map((nom) => (
                  <button
                    key={nom}
                    onClick={() => setAmountInput(String(nom))}
                    className="py-1.5 rounded-xl bg-[#0B0E14] border border-gray-800 text-[11px] font-semibold text-gray-300 hover:border-blue-500"
                  >
                    {nom >= 1000000 ? '1 Jt' : `${nom / 1000}rb`}
                  </button>
                ))}
              </div>
            )}
          </div>

            {txStatus && (
              <div
                className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                  txStatus.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                }`}
              >
                {txStatus.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{txStatus.text}</span>
              </div>
            )}

            <button
              disabled={txLoading}
              onClick={handleExecuteTrade}
              className={`w-full py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 ${
                tradeSide === 'BUY' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
              }`}
            >
              {txLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {tradeSide === 'BUY' ? `Beli ${selectedAsset.symbol} Sekarang` : `Jual ${selectedAsset.symbol} Sekarang`}
            </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeTab === 'dev' &&
            DEV_COINS.filter((c) => c.symbol.toLowerCase().includes(searchQuery.toLowerCase())).map((coin) => (
              <div
                key={coin.symbol}
                onClick={() => {
                  setPayCurrency('BNB');
                  setSelectedAsset({
                    symbol: coin.symbol,
                    name: coin.name,
                    category: 'dev',
                    priceIDR: coin.priceIDR,
                    change24h: coin.change24h,
                    ca: coin.address,
                    tax: coin.tax,
                    bondingProgress: coin.bondingProgress
                  });
                }}
                className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 hover:border-blue-500/50 flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{coin.symbol}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-semibold">
                      Four.meme
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{coin.name} • {coin.tax}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-white">Rp {coin.priceIDR.toLocaleString('id-ID')}</p>
                  <p className={`text-xs font-semibold ${coin.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {coin.change24h >= 0 ? '+' : ''}{coin.change24h}%
                  </p>
                </div>
              </div>
            ))}
          {activeTab === 'stock' &&
            STOCK_LIST.filter(
              (s) =>
                s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.name.toLowerCase().includes(searchQuery.toLowerCase())
            ).map((stock) => (
              <div
                key={stock.symbol}
                onClick={() => {
                  setPayCurrency('IDR');
                  setSelectedAsset({
                    symbol: stock.symbol,
                    name: stock.name,
                    category: 'stock',
                    priceIDR: stock.priceIDR,
                    change24h: stock.change24h,
                    tvSymbol: stock.tvSymbol
                  });
                }}
                className="p-3.5 rounded-2xl bg-[#151A22] border border-gray-800 hover:border-blue-500/50 flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{stock.symbol}</span>
                    <span className="px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 text-[10px]">
                      {stock.region}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{stock.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-white">Rp {stock.priceIDR.toLocaleString('id-ID')}</p>
                  <p className={`text-xs font-semibold ${stock.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {stock.change24h >= 0 ? '+' : ''}{stock.change24h}%
                  </p>
                </div>
              </div>
            ))}

          {(activeTab === 'crypto' || activeTab === 'gainers' || activeTab === 'losers') && (
            <>
              {activeTab === 'crypto' && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {[
                    { id: 'ALL', label: 'Semua (250)' },
                    { id: 'L1', label: 'Layer-1' },
                    { id: 'DEFI', label: 'DeFi & AI' },
                    { id: 'MEME', label: 'Meme' },
                    { id: 'STABLE', label: 'Stablecoin' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setCryptoFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                        cryptoFilter === f.id
                          ? 'bg-blue-600/25 text-blue-400 border border-blue-500/40'
                          : 'bg-[#151A22] text-gray-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
              {loadingCoins ? (
                <div className="py-10 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                  Memuat 250 Koin Teratas Real-Time...
                </div>
              ) : (
                (activeTab === 'gainers'
                  ? gainersList
                  : activeTab === 'losers'
                  ? losersList
                  : filteredCrypto.slice(0, visibleCount)
                ).map((coin) => {
                  const pct = coin.price_change_percentage_24h ?? 0;
                  return (
                    <div
                      key={coin.id}
                      onClick={() => {
                        setPayCurrency('IDR');
                        setSelectedAsset({
                          symbol: coin.symbol.toUpperCase(),
                          name: coin.name,
                          image: coin.image,
                          category: 'crypto',
                          priceIDR: coin.current_price || 0,
                          change24h: pct,
                          tvSymbol: `BINANCE:${coin.symbol.toUpperCase()}USDT`
                        });
                      }}
                      className="p-3 rounded-2xl bg-[#151A22] border border-gray-800 hover:border-blue-500/50 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <img src={coin.image} alt={coin.name} className="w-7 h-7 rounded-full" />
                        <div>
                          <span className="font-bold text-xs text-white block">
                            {coin.symbol.toUpperCase()}
                          </span>
                          <span className="text-[11px] text-gray-400">{coin.name}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-xs text-white block">
                          Rp {Math.round(coin.current_price || 0).toLocaleString('id-ID')}
                        </span>
                        <span className={`text-[11px] font-semibold ${pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {pct >= 0 ? '+' : ''}
                          {pct.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              {activeTab === 'crypto' && visibleCount < filteredCrypto.length && (
                <button
                  onClick={() => setVisibleCount((prev) => prev + 40)}
                  className="w-full py-2.5 rounded-xl bg-[#151A22] border border-gray-800 text-xs font-semibold text-blue-400"
                >
                  Muat Lebih Banyak ({visibleCount} / {filteredCrypto.length})
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function MarketPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-gray-400">Memuat Market Multi Trading...</div>}>
      <MarketContent />
    </Suspense>
  );
}

