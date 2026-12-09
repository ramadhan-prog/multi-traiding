import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface HoldingItem {
  symbol: string;
  name: string;
  category: 'dev' | 'crypto' | 'stock';
  qty: number;
  avgBuyPriceIDR: number;
}

export interface TransactionHistory {
  id: string;
  type: 'BUY' | 'SELL' | 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER' | 'FUTURES' | 'DCA';
  asset: string;
  amount: number;
  totalIDR: number;
  feeIDR: number;
  realizedPnLIDR?: number;
  timestamp: string;
}

export interface LimitOrderItem {
  id: string;
  symbol: string;
  name: string;
  category: "dev" | "crypto" | "stock";
  side: "BUY" | "SELL";
  targetPriceIDR: number;
  amountIDR: number;
  qty: number;
  createdAt: string;
}

export interface DcaScheduleItem {
  id: string;
  symbol: string;
  name: string;
  category: "dev" | "crypto" | "stock";
  amountIDR: number;
  frequency: "HARIAN" | "MINGGUAN" | "BULANAN";
  nextRun: string;
  active: boolean;
}

export interface CryptoStakeItem {
  id: string;
  symbol: string;
  qty: number;
  apy: number;
  stakedAt: string;
}

export interface FuturesPosition {
  id: string;
  pair: string;
  side: 'LONG' | 'SHORT';
  leverage: number;
  marginIDR: number;
  entryPrice: number;
  liquidationPrice: number;
  takeProfitPrice?: number;
  stopLossPrice?: number;
  timestamp: string;
}

export interface PriceAlertItem {
  id: string;
  symbol: string;
  targetPriceIDR: number;
  condition: 'ABOVE' | 'BELOW';
  active: boolean;
}

interface AppState {
  hideBalance: boolean;
  toggleHideBalance: () => void;
  userPin: string | null;
  setUserPin: (pin: string) => void;
  idrBalance: number;
  usdtBalance: number;
  bnbBalance: number;
  earnBalanceIDR: number;
  holdings: Record<string, HoldingItem>;
  transactions: TransactionHistory[];
  futuresPositions: FuturesPosition[];
  kycStatus: "UNVERIFIED" | "PENDING" | "VERIFIED";
  referralCode: string;
  claimedReferral: boolean;
  lastCheckInDate: string;
  streakDays: number;
  copiedTraders: { id: string; name: string; pair: string; allocatedIDR: number; roiPct: number }[];
  submitKyc: (fullName: string, nik: string) => void;
  approveKyc: () => void;
  claimDailyCheckIn: () => { success: boolean; message: string };
  redeemReferralCode: (code: string) => { success: boolean; message: string };
  followProTrader: (id: string, name: string, pair: string, amountIDR: number, roiPct: number) => { success: boolean; message: string };
  payDigitalBill: (service: string, targetNumber: string, amountIDR: number) => { success: boolean; message: string };

  limitOrders: LimitOrderItem[];
  dcaSchedules: DcaScheduleItem[];
  cryptoStakes: CryptoStakeItem[];
  swapAsset: (fromSymbol: string, toSymbol: string, fromAmount: number, fromPriceIDR: number, toPriceIDR: number) => { success: boolean; message: string };
  placeLimitOrder: (order: Omit<LimitOrderItem, "id" | "createdAt">) => { success: boolean; message: string };
  cancelLimitOrder: (id: string) => void;
  addDcaSchedule: (item: Omit<DcaScheduleItem, "id" | "active">) => void;
  toggleDcaSchedule: (id: string) => void;
  stakeCrypto: (symbol: string, qty: number, apy: number) => { success: boolean; message: string };
  unstakeCrypto: (id: string) => { success: boolean; message: string };
  processMarketTick: (livePricesIDR: Record<string, number>) => void;

  priceAlerts: PriceAlertItem[];
  treasuryPools: Record<string, number>;
  treasuryResetCount: number;

  addToTreasury: (poolName: string, feeIDR: number) => void;
  buyAsset: (
    symbol: string,
    name: string,
    category: 'dev' | 'crypto' | 'stock',
    qty: number,
    priceIDR: number,
    payWith: 'IDR' | 'USDT' | 'BNB',
    feeRate: number,
    isDCA?: boolean
  ) => { success: boolean; message: string };
  sellAsset: (
    symbol: string,
    qty: number,
    priceIDR: number,
    receiveIn: 'IDR' | 'USDT' | 'BNB',
    feeRate: number
  ) => { success: boolean; message: string };
  depositIDR: (amountIDR: number) => void;
  withdrawIDR: (amountIDR: number) => { success: boolean; message: string };
  transferAsset: (toAddress: string, amountIDR: number) => { success: boolean; message: string };
  stakeToEarn: (amountIDR: number) => { success: boolean; message: string };
  unstakeFromEarn: (amountIDR: number) => { success: boolean; message: string };
  openFuturesPosition: (
    pair: string,
    side: 'LONG' | 'SHORT',
    leverage: number,
    marginIDR: number,
    entryPrice: number
  ) => { success: boolean; message: string };
  closeFuturesPosition: (id: string, currentPrice: number) => void;
  addPriceAlert: (symbol: string, targetPriceIDR: number, condition: 'ABOVE' | 'BELOW') => void;
  removePriceAlert: (id: string) => void;
}

const IDR_PER_USDT = 16350;
const IDR_PER_BNB = 10055250;
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hideBalance: false,
      toggleHideBalance: () => set((state) => ({ hideBalance: !state.hideBalance })),
      userPin: null,
      setUserPin: (pin) => set({ userPin: pin }),

      idrBalance: 0,
      kycStatus: "UNVERIFIED",
      referralCode: "MTR-" + Math.random().toString(36).substring(2, 7).toUpperCase(),
      claimedReferral: false,
      lastCheckInDate: "",
      streakDays: 0,
      copiedTraders: [],

      limitOrders: [],
      dcaSchedules: [],
      cryptoStakes: [],
      usdtBalance: 0,
      bnbBalance: 0,
      earnBalanceIDR: 0,

      holdings: {},
      transactions: [],

      futuresPositions: [],
      priceAlerts: [
        { id: 'al-1', symbol: 'DSM', targetPriceIDR: 550, condition: 'ABOVE', active: true },
        { id: 'al-2', symbol: 'BTC', targetPriceIDR: 1600000000, condition: 'ABOVE', active: true }
      ],

      treasuryPools: {
        'Pool Utama USDT': 0,
        'Pool Dev Four.meme': 0,
        'Pool Saham & RWA': 0
      },
      treasuryResetCount: 0,

      addToTreasury: (poolName, feeIDR) => {
        if (feeIDR <= 0) return;
        set((state) => {
          const currentVal = (state.treasuryPools[poolName] || 0) + feeIDR;
          let resetCount = state.treasuryResetCount;
          let updatedVal = currentVal;
          if (currentVal >= 10000) {
            updatedVal = 0;
            resetCount += 1;
          }
          return {
            treasuryPools: { ...state.treasuryPools, [poolName]: updatedVal },
            treasuryResetCount: resetCount
          };
        });
      },

      buyAsset: (symbol, name, category, qty, priceIDR, payWith, feeRate, isDCA = false) => {
        const state = get();
        const subtotalIDR = qty * priceIDR;
        const feeIDR = subtotalIDR * feeRate;
        const totalCostIDR = subtotalIDR + feeIDR;

        if (payWith === 'IDR' && state.idrBalance < totalCostIDR) {
          return { success: false, message: 'Saldo IDR tidak mencukupi.' };
        }
        if (payWith === 'USDT' && state.usdtBalance * IDR_PER_USDT < totalCostIDR) {
          return { success: false, message: 'Saldo USDT tidak mencukupi.' };
        }
        if (payWith === 'BNB' && state.bnbBalance * IDR_PER_BNB < totalCostIDR) {
          return { success: false, message: 'Saldo BNB tidak mencukupi.' };
        }

        const existing = state.holdings[symbol];
        const oldQty = existing ? existing.qty : 0;
        const oldAvgPrice = existing ? existing.avgBuyPriceIDR : 0;
        const newQty = oldQty + qty;
        const newAvgPrice = ((oldQty * oldAvgPrice) + (qty * priceIDR)) / newQty;

        const poolName =
          category === 'dev'
            ? 'Pool Dev Four.meme'
            : category === 'stock'
            ? 'Pool Saham & RWA'
            : 'Pool Utama USDT';

        state.addToTreasury(poolName, feeIDR);

        set((prev) => ({
          idrBalance: payWith === 'IDR' ? prev.idrBalance - totalCostIDR : prev.idrBalance,
          usdtBalance:
            payWith === 'USDT' ? prev.usdtBalance - totalCostIDR / IDR_PER_USDT : prev.usdtBalance,
          bnbBalance:
            payWith === 'BNB' ? prev.bnbBalance - totalCostIDR / IDR_PER_BNB : prev.bnbBalance,
          holdings: {
            ...prev.holdings,
            [symbol]: {
              symbol,
              name,
              category,
              qty: newQty,
              avgBuyPriceIDR: newAvgPrice
            }
          },
          transactions: [
            {
              id: `tx-${Date.now()}`,
              type: isDCA ? 'DCA' : 'BUY',
              asset: symbol,
              amount: qty,
              totalIDR: totalCostIDR,
              feeIDR,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...prev.transactions
          ]
        }));

        return { success: true, message: `Berhasil membeli ${qty.toFixed(4)} ${symbol}` };
      },
      sellAsset: (symbol, qty, priceIDR, receiveIn, feeRate) => {
        const state = get();
        const existing = state.holdings[symbol];
        if (!existing || existing.qty < qty) {
          return { success: false, message: `Saldo ${symbol} tidak mencukupi.` };
        }

        const grossIDR = qty * priceIDR;
        const feeIDR = grossIDR * feeRate;
        const netIDR = grossIDR - feeIDR;
        const realizedPnLIDR = (priceIDR - existing.avgBuyPriceIDR) * qty - feeIDR;
        const remainingQty = existing.qty - qty;

        const poolName =
          existing.category === 'dev'
            ? 'Pool Dev Four.meme'
            : existing.category === 'stock'
            ? 'Pool Saham & RWA'
            : 'Pool Utama USDT';

        state.addToTreasury(poolName, feeIDR);

        set((prev) => {
          const updatedHoldings = { ...prev.holdings };
          if (remainingQty <= 0.0000001) {
            delete updatedHoldings[symbol];
          } else {
            updatedHoldings[symbol] = {
              ...existing,
              qty: remainingQty
            };
          }

          return {
            idrBalance: receiveIn === 'IDR' ? prev.idrBalance + netIDR : prev.idrBalance,
            usdtBalance:
              receiveIn === 'USDT' ? prev.usdtBalance + netIDR / IDR_PER_USDT : prev.usdtBalance,
            bnbBalance:
              receiveIn === 'BNB' ? prev.bnbBalance + netIDR / IDR_PER_BNB : prev.bnbBalance,
            holdings: updatedHoldings,
            transactions: [
              {
                id: `tx-${Date.now()}`,
                type: 'SELL',
                asset: symbol,
                amount: qty,
                totalIDR: netIDR,
                feeIDR,
                realizedPnLIDR,
                timestamp: new Date().toLocaleString('id-ID')
              },
              ...prev.transactions
            ]
          };
        });

        return { success: true, message: `Berhasil menjual ${qty.toFixed(4)} ${symbol}` };
      },

      depositIDR: (amountIDR) =>
        set((state) => ({
          idrBalance: state.idrBalance + amountIDR,
          transactions: [
            {
              id: `tx-${Date.now()}`,
              type: 'DEPOSIT',
              asset: 'IDR',
              amount: amountIDR,
              totalIDR: amountIDR,
              feeIDR: 0,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...state.transactions
          ]
        })),

      withdrawIDR: (amountIDR) => {
        const state = get();
        const feeIDR = 2500;
        if (state.idrBalance < amountIDR + feeIDR) {
          return { success: false, message: 'Saldo IDR tidak cukup (termasuk biaya admin Rp 2.500).' };
        }
        state.addToTreasury('Pool Utama USDT', feeIDR);
        set((prev) => ({
          idrBalance: prev.idrBalance - (amountIDR + feeIDR),
          transactions: [
            {
              id: `tx-${Date.now()}`,
              type: 'WITHDRAW',
              asset: 'IDR',
              amount: amountIDR,
              totalIDR: amountIDR,
              feeIDR,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...prev.transactions
          ]
        }));
        return { success: true, message: 'Penarikan IDR berhasil diproses.' };
      },

      transferAsset: (toAddress, amountIDR) => {
        const state = get();
        const feeIDR = amountIDR * 0.001;
        if (state.idrBalance < amountIDR + feeIDR) {
          return { success: false, message: 'Saldo tidak mencukupi untuk transfer + biaya 0,1%.' };
        }
        state.addToTreasury('Pool Utama USDT', feeIDR);
        set((prev) => ({
          idrBalance: prev.idrBalance - (amountIDR + feeIDR),
          transactions: [
            {
              id: `tx-${Date.now()}`,
              type: 'TRANSFER',
              asset: `IDR -> ${toAddress.slice(0, 6)}...`,
              amount: amountIDR,
              totalIDR: amountIDR,
              feeIDR,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...prev.transactions
          ]
        }));
        return { success: true, message: 'Transfer berhasil dikirim!' };
      },

      unstakeFromEarn: (amountIDR) => {
        const state = get();
        if (state.earnBalanceIDR < amountIDR) {
          return { success: false, message: 'Saldo Earn tidak mencukupi.' };
        }
        set((prev) => ({
          earnBalanceIDR: prev.earnBalanceIDR - amountIDR,
          idrBalance: prev.idrBalance + amountIDR
        }));
        return { success: true, message: 'Berhasil menarik dana Earn ke saldo IDR!' };
      },
      stakeToEarn: (amountIDR) => {
        const state = get();
        if (state.idrBalance < amountIDR) {
          return { success: false, message: 'Saldo IDR tidak mencukupi untuk Earn.' };
        }
        set((prev) => ({
          idrBalance: prev.idrBalance - amountIDR,
          earnBalanceIDR: prev.earnBalanceIDR + amountIDR
        }));
        return { success: true, message: 'Berhasil menempatkan dana ke Multi Trading Earn!' };
      },

      openFuturesPosition: (pair, side, leverage, marginIDR, entryPrice) => {
        const state = get();
        const feeIDR = marginIDR * leverage * 0.0005;
        if (state.idrBalance < marginIDR + feeIDR) {
          return { success: false, message: 'Margin IDR tidak cukup (termasuk fee 0,05%).' };
        }
        state.addToTreasury('Pool Utama USDT', feeIDR);
        const liqDistance = entryPrice / leverage;
        const liquidationPrice =
          side === 'LONG' ? entryPrice - liqDistance * 0.9 : entryPrice + liqDistance * 0.9;

        set((prev) => ({
          idrBalance: prev.idrBalance - (marginIDR + feeIDR),
          futuresPositions: [
            {
              id: `fut-${Date.now()}`,
              pair,
              side,
              leverage,
              marginIDR,
              entryPrice,
              liquidationPrice,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...prev.futuresPositions
          ],
          transactions: [
            {
              id: `tx-${Date.now()}`,
              type: 'FUTURES',
              asset: `${pair} (${side} ${leverage}x)`,
              amount: marginIDR,
              totalIDR: marginIDR,
              feeIDR,
              timestamp: new Date().toLocaleString('id-ID')
            },
            ...prev.transactions
          ]
        }));
        return { success: true, message: `Posisi ${side} ${pair} ${leverage}x dibuka!` };
      },

      closeFuturesPosition: (id, currentPrice) => {
        const state = get();
        const pos = state.futuresPositions.find((p) => p.id === id);
        if (!pos) return;

        const priceDiffRatio =
          pos.side === 'LONG'
            ? (currentPrice - pos.entryPrice) / pos.entryPrice
            : (pos.entryPrice - currentPrice) / pos.entryPrice;
        const pnlIDR = pos.marginIDR * pos.leverage * priceDiffRatio;
        const returnedIDR = Math.max(0, pos.marginIDR + pnlIDR);

        set((prev) => ({
          idrBalance: prev.idrBalance + returnedIDR,
          futuresPositions: prev.futuresPositions.filter((p) => p.id !== id)
        }));
      },

      addPriceAlert: (symbol, targetPriceIDR, condition) =>
        set((state) => ({
          priceAlerts: [
            {
              id: `al-${Date.now()}`,
              symbol,
              targetPriceIDR,
              condition,
              active: true
            },
            ...state.priceAlerts
          ]
        })),

      removePriceAlert: (id) =>
        set((state) => ({
          priceAlerts: state.priceAlerts.filter((a) => a.id !== id)
        }))
    }),
    {
      name: 'multi-trading-storage-v2'
    }
  )
);

