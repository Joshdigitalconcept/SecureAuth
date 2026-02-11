"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { LogOut, Plus, HelpCircle } from 'lucide-react';
import { AddAccountDialog } from '@/components/auth/add-account-dialog';
import { ExportAccounts } from '@/components/auth/export-accounts';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '../theme-toggle';

interface AppHeaderProps {
  onSignOut: () => void;
}

export function AppHeader({ onSignOut }: AppHeaderProps) {
  const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Secure Authenticator Logo" width={32} height={32} />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Secure Authenticator
          </h1>
        </div>
        <div className="flex items-center">
          <Button variant="ghost" size="icon" aria-label="Add new account" onClick={() => setIsAddAccountOpen(true)}>
            <Plus className="size-5" />
          </Button>
          <AddAccountDialog isOpen={isAddAccountOpen} onOpenChange={setIsAddAccountOpen} />
          <ExportAccounts />
          <Button asChild variant="ghost" size="icon" aria-label="Help">
            <Link href="/help">
              <HelpCircle className="size-5" />
            </Link>
          </Button>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={onSignOut}
            aria-label="Sign out"
          >
            <LogOut className="size-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
