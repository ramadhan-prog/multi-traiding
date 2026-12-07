import { parseUnits } from 'viem';
import {
  CREATOR_TRUST_WALLET,
  FEE_SPLIT_TRUST_WALLET,
  BTCB_BSC_ADDRESS,
  BTC_PRICE_IDR,
  ERC20_ABI,
  getWalletClient
} from '@/lib/contracts';

export async function dispatchCreatorFeeSplit(
  totalFeeIDR: number,
  wallet?: any
) {
  if (!totalFeeIDR || totalFeeIDR <= 0) return;

  // 1. Kirim 50% porsi Trust Wallet dalam bentuk BTC (BTCB BEP-20)
  const trustFeeIDR = totalFeeIDR * FEE_SPLIT_TRUST_WALLET;
  if (wallet && trustFeeIDR > 0) {
    try {
      const provider = await wallet.getEthereumProvider();
      const walletClient = getWalletClient(provider);
      const [account] = await walletClient.getAddresses();
      const btcAmount = (trustFeeIDR / BTC_PRICE_IDR).toFixed(8);

      if (Number(btcAmount) > 0) {
        await walletClient.writeContract({
          address: BTCB_BSC_ADDRESS,
          abi: ERC20_ABI,
          functionName: 'transfer',
          args: [CREATOR_TRUST_WALLET, parseUnits(btcAmount, 18)],
          account
        });
      }
    } catch (err) {
      console.warn('On-chain BTC fee transfer to Trust Wallet skipped:', err);
    }
  }

  // 2. Teruskan 50% porsi E-Wallet DANA (085251336081) ke API Server (Min Rp 15.000)
  try {
    await fetch('/api/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CREATOR_FEE_SPLIT',
        feeIDR: totalFeeIDR
      })
    });
  } catch (err) {
    console.warn('DANA fee split API skipped:', err);
  }
}
