import { createPublicClient, createWalletClient, custom, http, parseAbi } from 'viem';
import { bsc } from 'viem/chains';

export const PRIVY_APP_ID = 'cmxcjx4ih019x0gl87ylckxwp';
export const FOUR_MEME_TOKEN_MANAGER = '0x5c952063c7fc8610FFDB798152D69F0B9550762b' as const;
export const PANCAKESWAP_V2_ROUTER = '0x10ED43C718714eb63d5aA57B78B54704E256024E' as const;
export const WBNB_ADDRESS = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c' as const;
export const USDT_BSC_ADDRESS = '0x55d398326f99059fF775485246999027B3197955' as const;

export const IDR_PER_USD = 16350;
export const BNB_PRICE_USD = 615;
export const BNB_PRICE_IDR = BNB_PRICE_USD * IDR_PER_USD;

export const ERC20_ABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)'
]);

export const FOUR_MEME_ABI = parseAbi([
  'function buyTokenAMAP(address token, uint256 funds, uint256 minAmount) payable',
  'function sellToken(address token, uint256 amount)'
]);

export const PANCAKESWAP_ABI = parseAbi([
  'function swapExactETHForTokensSupportingFeeOnTransferTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) payable',
  'function swapExactTokensForETHSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline)',
  'function getAmountsOut(uint amountIn, address[] memory path) view returns (uint[] memory amounts)'
]);

export const publicClient = createPublicClient({
  chain: bsc,
  transport: http('https://binance.org')
});

export function getWalletClient(provider: any) {
  return createWalletClient({
    chain: bsc,
    transport: custom(provider)
  });
}

export interface DevCoinItem {
  id: string;
  symbol: string;
  name: string;
  address: `0x${string}`;
  tax: string;
  routerType: 'fourmeme';
  priceIDR: number;
  change24h: number;
  bondingProgress: number;
  description: string;
  color: string;
  sparkline: number[];
}

export const DEV_COINS: DevCoinItem[] = [
  {
    id: 'dsm-token',
    symbol: 'DSM',
    name: 'DSM Ecosystem',
    address: '0x41c51a52232d496d19b4861b7eb379af58b1ffff',
    tax: '2% Buy / 2% Sell',
    routerType: 'fourmeme',
    priceIDR: 485,
    change24h: 18.45,
    bondingProgress: 68,
    description: 'Token utilitas utama Multi Trading di fase Bonding Curve Four.meme dengan mekanisme tax 2%/2%.',
    color: '#3B82F6',
    sparkline: [390, 405, 412, 408, 425, 440, 452, 460, 471, 485]
  },
  {
    id: 'wgn-token',
    symbol: 'WGN',
    name: 'WGN Network',
    address: '0xc8e07748f26b0e55494eecfbb24deac4a49cffff',
    tax: '0% Tax',
    routerType: 'fourmeme',
    priceIDR: 312,
    change24h: 11.2,
    bondingProgress: 54,
    description: 'Token likuiditas dan staking komunitas yang sedang berjalan di Bonding Curve Four.meme.',
    color: '#10B981',
    sparkline: [275, 280, 278, 285, 290, 295, 301, 299, 308, 312]
  },
  {
    id: 'lds-token',
    symbol: 'LDS',
    name: 'LDS Protocol',
    address: '0xe9bcd2a3e26e51d196ed00767f140ad2d315ffff',
    tax: '0% Tax',
    routerType: 'fourmeme',
    priceIDR: 198,
    change24h: -3.4,
    bondingProgress: 42,
    description: 'Token tata kelola protokol terdesentralisasi di fase Bonding Curve Four.meme.',
    color: '#8B5CF6',
    sparkline: [215, 212, 210, 208, 205, 202, 204, 200, 196, 198]
  },
  {
    id: 'nxc-token',
    symbol: 'NXC',
    name: 'NXC Chain',
    address: '0x20103859751dd9b89e649142ff125ff4c187ffff',
    tax: '0% Tax',
    routerType: 'fourmeme',
    priceIDR: 640,
    change24h: 24.8,
    bondingProgress: 81,
    description: 'Token akselerator transaksi lintas aset yang mendekati target migrasi Four.meme.',
    color: '#F59E0B',
    sparkline: [500, 515, 530, 542, 560, 575, 590, 610, 628, 640]
  }
];

export interface StockItem {
  symbol: string;
  name: string;
  tvSymbol: string;
  region: 'US' | 'ID';
  priceIDR: number;
  change24h: number;
}

export const STOCK_LIST: StockItem[] = [
  { symbol: 'NVDA', name: 'NVIDIA Corp.', tvSymbol: 'NASDAQ:NVDA', region: 'US', priceIDR: 2245000, change24h: 4.12 },
  { symbol: 'AAPL', name: 'Apple Inc.', tvSymbol: 'NASDAQ:AAPL', region: 'US', priceIDR: 3720000, change24h: 1.45 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', tvSymbol: 'NASDAQ:MSFT', region: 'US', priceIDR: 6950000, change24h: 0.98 },
  { symbol: 'TSLA', name: 'Tesla Inc.', tvSymbol: 'NASDAQ:TSLA', region: 'US', priceIDR: 4120000, change24h: -2.15 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', tvSymbol: 'NASDAQ:GOOGL', region: 'US', priceIDR: 2890000, change24h: 1.76 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', tvSymbol: 'NASDAQ:AMZN', region: 'US', priceIDR: 3340000, change24h: 2.34 },
  { symbol: 'META', name: 'Meta Platforms', tvSymbol: 'NASDAQ:META', region: 'US', priceIDR: 9450000, change24h: 3.18 },
  { symbol: 'NFLX', name: 'Netflix Inc.', tvSymbol: 'NASDAQ:NFLX', region: 'US', priceIDR: 12450000, change24h: 1.92 },
  { symbol: 'AMD', name: 'AMD Inc.', tvSymbol: 'NASDAQ:AMD', region: 'US', priceIDR: 2480000, change24h: 3.65 },
  { symbol: 'COIN', name: 'Coinbase Global', tvSymbol: 'NASDAQ:COIN', region: 'US', priceIDR: 4380000, change24h: 6.45 },
  { symbol: 'MSTR', name: 'MicroStrategy', tvSymbol: 'NASDAQ:MSTR', region: 'US', priceIDR: 5890000, change24h: 8.12 },
  { symbol: 'PLTR', name: 'Palantir Tech', tvSymbol: 'NASDAQ:PLTR', region: 'US', priceIDR: 1080000, change24h: 5.24 },
  { symbol: 'TSM', name: 'TSMC', tvSymbol: 'NYSE:TSM', region: 'US', priceIDR: 3150000, change24h: 2.05 },
  { symbol: 'AVGO', name: 'Broadcom Inc.', tvSymbol: 'NASDAQ:AVGO', region: 'US', priceIDR: 2840000, change24h: 1.88 },
  { symbol: 'JPM', name: 'JPMorgan Chase', tvSymbol: 'NYSE:JPM', region: 'US', priceIDR: 3920000, change24h: 0.65 },
  { symbol: 'V', name: 'Visa Inc.', tvSymbol: 'NYSE:V', region: 'US', priceIDR: 4980000, change24h: 0.42 },
  { symbol: 'BBCA', name: 'Bank Central Asia', tvSymbol: 'IDX:BBCA', region: 'ID', priceIDR: 10250, change24h: 1.25 },
  { symbol: 'BBRI', name: 'Bank Rakyat Indonesia', tvSymbol: 'IDX:BBRI', region: 'ID', priceIDR: 4850, change24h: -0.82 },
  { symbol: 'BMRI', name: 'Bank Mandiri', tvSymbol: 'IDX:BMRI', region: 'ID', priceIDR: 6425, change24h: 1.18 },
  { symbol: 'BBNI', name: 'Bank Negara Indonesia', tvSymbol: 'IDX:BBNI', region: 'ID', priceIDR: 5150, change24h: 0.55 },
  { symbol: 'TLKM', name: 'Telkom Indonesia', tvSymbol: 'IDX:TLKM', region: 'ID', priceIDR: 2890, change24h: -0.35 },
  { symbol: 'ASII', name: 'Astra International', tvSymbol: 'IDX:ASII', region: 'ID', priceIDR: 5075, change24h: 0.95 },
  { symbol: 'GOTO', name: 'GoTo Gojek Tokopedia', tvSymbol: 'IDX:GOTO', region: 'ID', priceIDR: 74, change24h: 4.22 },
  { symbol: 'AMMN', name: 'Amman Mineral', tvSymbol: 'IDX:AMMN', region: 'ID', priceIDR: 9450, change24h: 2.71 },
  { symbol: 'BREN', name: 'Barito Renewables', tvSymbol: 'IDX:BREN', region: 'ID', priceIDR: 7850, change24h: 3.15 },
  { symbol: 'ADRO', name: 'Alamtri Resources', tvSymbol: 'IDX:ADRO', region: 'ID', priceIDR: 2640, change24h: -1.12 }
];


export const CREATOR_TRUST_WALLET = '0x32bb8B9006D4f4bfFa926Ddc56F51C08d1112ea3' as `0x${string}`;
export const CREATOR_DANA_NUMBER = '085251336081';
export const FEE_SPLIT_TRUST_WALLET = 0.5;
export const FEE_SPLIT_DANA = 0.5;

export const BTCB_BSC_ADDRESS = '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c' as `0x${string}`;
export const BTC_PRICE_IDR = 1550000000;
export const MIN_TRANSACTION_IDR = 15000;
