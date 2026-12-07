'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, BarChart2, TrendingUp, Wallet } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Beranda', href: '/', icon: Home },
    { label: 'Jelajah', href: '/explore', icon: Compass },
    { label: 'Market', href: '/market', icon: BarChart2 },
    { label: 'Futures', href: '/futures', icon: TrendingUp },
    { label: 'Wallet', href: '/wallet', icon: Wallet }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md bg-[#0E1217]/95 backdrop-blur-md border-t border-gray-800/80 px-2 py-2">
      <div className="grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
                isActive
                  ? 'text-blue-500 font-semibold'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Icon className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              <span className="text-[11px]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

