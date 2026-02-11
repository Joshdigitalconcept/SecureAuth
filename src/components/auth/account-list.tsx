"use client";

import React from 'react';
import { useTotp } from '@/contexts/totp-context';
import { AccountCard } from './account-card';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { KeyRound, Search } from 'lucide-react';
import { AddAccountDialog } from './add-account-dialog';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { Input } from '../ui/input';

export function AccountList() {
  const { accounts, isLoading } = useTotp();
  const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredAccounts = accounts.filter(account =>
    account.issuer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-lg space-y-4">
        <Skeleton className="mb-4 h-12 w-full" />
        <Skeleton className="h-[148px] w-full rounded-lg" />
        <Skeleton className="h-[148px] w-full rounded-lg" />
        <Skeleton className="h-[148px] w-full rounded-lg" />
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="container mx-auto max-w-lg">
        <Card className="text-center border-dashed shadow-none py-12">
          <CardHeader>
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-muted">
              <KeyRound className="size-8 text-primary" />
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
    <div className="container mx-auto max-w-lg space-y-6">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search accounts..."
          className="w-full pl-12 h-12 text-base"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>
      {filteredAccounts.length > 0 ? (
        <div className="space-y-4">
          {filteredAccounts.map(account => (
            <AccountCard key={account.id} account={account} />
          ))}
        </div>
      ) : (
        <Card className="text-center border-dashed shadow-none py-12">
          <CardHeader>
            <CardTitle>No Results Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Your search for "{searchTerm}" did not match any accounts.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
