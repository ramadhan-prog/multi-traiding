import { parseEther } from 'viem';
import {
  CREATOR_TRUST_WALLET,
  FEE_SPLIT_TRUST_WALLET,
  BNB_PRICE_IDR,
  getWalletClient
} from '@/lib/contracts';

export async function dispatchCreatorFeeSplit(
  totalFeeIDR: number,
  wallet?: any
) {
  if (!totalFeeIDR || totalFeeIDR <= 0) return;

  // 1. Kirim 50% porsi Trust Wallet secara On-Chain (BNB Smart Chain) jika wallet terhubung
  const trustFeeIDR = totalFeeIDR * FEE_SPLIT_TRUST_WALLET;
  if (wallet && trustFeeIDR > 0) {
    try {
      const provider = await wallet.getEthereumProvider();
      const walletClient = getWalletClient(provider);
      const [account] = await walletClient.getAddresses();
      const bnbFee = (trustFeeIDR / BNB_PRICE_IDR).toFixed(6);

      if (Number(bnbFee) > 0) {
        await walletClient.sendTransaction({
          account,
          to: CREATOR_TRUST_WALLET,
          value: parseEther(bnbFee)
        });
      }
    } catch (err) {
      console.warn('On-chain Trust Wallet fee split skipped:', err);
    }
  }

  // 2. Teruskan 50% porsi E-Wallet DANA (085251336081) ke API Server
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
