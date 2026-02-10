"use client";

import { Button } from '@/components/ui/button';
import { LogOut, Plus, ShieldCheck } from 'lucide-react';
import { AddAccountDialog } from '@/components/auth/add-account-dialog';
import { ExportAccounts } from '@/components/auth/export-accounts';

interface AppHeaderProps {
  onSignOut: () => void;
}

export function AppHeader({ onSignOut }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-7 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            SecurePass
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <AddAccountDialog>
            <Button variant="ghost" size="icon" aria-label="Add new account">
              <Plus className="size-5" />
            </Button>
          </AddAccountDialog>
          <ExportAccounts />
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
