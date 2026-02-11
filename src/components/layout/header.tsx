"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { LogOut, Plus, ShieldCheck } from 'lucide-react';
import { AddAccountDialog } from '@/components/auth/add-account-dialog';
import { ExportAccounts } from '@/components/auth/export-accounts';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface AppHeaderProps {
  onSignOut: () => void;
}

export function AppHeader({ onSignOut }: AppHeaderProps) {
  const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-7 text-primary" />
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            SecurePass
          </h1>
        </div>
        <div className="flex items-center gap-2">
           <Tooltip>
              <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Add new account" onClick={() => setIsAddAccountOpen(true)}>
                    <Plus className="size-5" />
                  </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Add new account</p>
              </TooltipContent>
            </Tooltip>
          <AddAccountDialog isOpen={isAddAccountOpen} onOpenChange={setIsAddAccountOpen} />
          <ExportAccounts />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onSignOut}
                aria-label="Sign out"
              >
                <LogOut className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Sign out</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}
