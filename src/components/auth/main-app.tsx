"use client";

import { AppHeader } from '@/components/layout/header';
import { AccountList } from '@/components/auth/account-list';

interface MainAppProps {
  onSignOut: () => void;
}

export function MainApp({ onSignOut }: MainAppProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader onSignOut={onSignOut} />
      <main className="flex-1 px-4 py-8 sm:px-6">
        <AccountList />
      </main>
    </div>
  );
}
