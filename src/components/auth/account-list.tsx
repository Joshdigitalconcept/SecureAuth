"use client";

import React from 'react';
import { useTotp } from '@/contexts/totp-context';
import { AccountCard } from './account-card';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { KeyRound } from 'lucide-react';
import { AddAccountDialog } from './add-account-dialog';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';

export function AccountList() {
  const { accounts, isLoading } = useTotp();
  const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-lg space-y-4">
        <Skeleton className="h-[152px] w-full rounded-lg" />
        <Skeleton className="h-[152px] w-full rounded-lg" />
        <Skeleton className="h-[152px] w-full rounded-lg" />
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="container mx-auto max-w-lg">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
              <KeyRound className="size-6 text-muted-foreground" />
            </div>
            <CardTitle>No Accounts Yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-muted-foreground">
              Add your first account to get started.
            </p>
            <Button onClick={() => setIsAddAccountOpen(true)}>Add Account</Button>
            <AddAccountDialog isOpen={isAddAccountOpen} onOpenChange={setIsAddAccountOpen} />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-lg space-y-4">
      {accounts.map(account => (
        <AccountCard key={account.id} account={account} />
      ))}
    </div>
  );
}
