'use client';

import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { bsc } from 'viem/chains';
import { PRIVY_APP_ID } from '@/lib/contracts';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#2563EB',
          showWalletLoginFirst: false
        },
        loginMethods: ['google', 'email', 'apple', 'wallet'],
        defaultChain: bsc,
        supportedChains: [bsc],
        embeddedWallets: {
          createOnLogin: 'users-without-wallets'
        }
      }}
    >
      {children}
    </PrivyProvider>
  );
}

