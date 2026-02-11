'use client';

import React, { useEffect, useState } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, Shield, Users, DatabaseZap, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'next/navigation';

const HIGH_RISK_KEYWORDS = [
  'google', 'github', 'amazon', 'aws', 'microsoft', 'apple', 'facebook', 
  'twitter', 'instagram', 'linkedin', 'paypal', 'stripe', 'coinbase', 
  'binance', 'bank', 'capital one', 'chase', 'wells fargo', 'citibank', 
  'npm', 'vercel', 'netlify', 'digitalocean', 'cloudflare'
];

function isHighRisk(issuer: string): boolean {
  const lowerIssuer = issuer.toLowerCase();
  return HIGH_RISK_KEYWORDS.some(keyword => lowerIssuer.includes(keyword));
}

export function SecurityDashboard() {
  const { accounts, isVaultLocked } = useTotp();
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // This runs only on the client, where localStorage is available.
    const storedDate = localStorage.getItem('lastBackupDate');
    setLastBackupDate(storedDate);
  }, []);

  const totalAccounts = accounts.length;
  const highRiskAccounts = accounts.filter(acc => isHighRisk(acc.issuer)).length;

  const renderBackupStatus = () => {
    if (isVaultLocked) {
      return (
         <div className="flex items-center gap-2">
            <AlertCircle className="size-5 text-yellow-500" />
            <span className="font-medium">Unlock vault to check</span>
        </div>
      );
    }
    if (!lastBackupDate) {
      return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <AlertCircle className="size-5 text-destructive" />
                <span className="font-medium text-destructive">Never backed up</span>
            </div>
            <Button size="sm" variant="outline" onClick={() => router.push('/settings')}>Back Up Now</Button>
        </div>
      );
    }
    return (
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-green-600" />
                <span className="font-medium">
                    Last backup: {formatDistanceToNow(new Date(lastBackupDate), { addSuffix: true })}
                </span>
            </div>
             <Button size="sm" variant="outline" onClick={() => router.push('/settings')}>Create New</Button>
        </div>
    );
  };
  
  const renderVaultStatus = () => {
      if (isVaultLocked) {
          return (
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <AlertCircle className="size-5 text-destructive" />
                    <span className="font-medium text-destructive">Vault Locked</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => router.push('/settings')}>Unlock</Button>
             </div>
          );
      }
      return (
         <div className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-green-600" />
            <span className="font-medium">Vault Unlocked & Secure</span>
        </div>
      );
  }

  return (
    <div className="container mx-auto max-w-lg space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Security Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                        <Shield className="size-6 text-primary" />
                        <p className="font-semibold">Device Protection</p>
                    </div>
                    {renderVaultStatus()}
                </div>
                 <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                        <Clock className="size-6 text-primary" />
                        <p className="font-semibold">Backup Status</p>
                    </div>
                    {renderBackupStatus()}
                </div>
            </CardContent>
        </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Accounts</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAccounts}</div>
            <p className="text-xs text-muted-foreground">
              accounts currently in your vault
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High-Risk Accounts</CardTitle>
            <DatabaseZap className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{highRiskAccounts}</div>
            <p className="text-xs text-muted-foreground">
              e.g., banking, email, cloud services
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
