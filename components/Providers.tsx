'use client';

import React from 'react';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { bsc } from 'viem/chains';
import { PRIVY_APP_ID } from '@/lib/contracts';

function AccountStorageSync() {
  const { ready, authenticated, user } = usePrivy();

  useEffect(() => {
    if (!ready) return;
    const storageKey =
      authenticated && user?.id
        ? `multi-trading-user-${user.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
        : 'multi-trading-guest';

    useAppStore.persist.setOptions({ name: storageKey });
    useAppStore.persist.rehydrate();
  }, [ready, authenticated, user?.id]);

  return null;
}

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
        loginMethods: ['google', 'email', 'wallet'],
        defaultChain: bsc,
        supportedChains: [bsc],
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'users-without-wallets'
          }
        }
      }}
    >
      <AccountStorageSync />
      {children}
    </PrivyProvider>
  );
}
