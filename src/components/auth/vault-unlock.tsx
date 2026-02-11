'use client';

import React, { useState } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import Image from 'next/image';

export function VaultUnlock() {
    const { unlockVault, isUnlocking, vaultError } = useTotp();
    const [password, setPassword] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        unlockVault(password);
    };

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md shadow-2xl border-0">
                 <CardHeader className="items-center text-center space-y-4">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-primary/10">
                        <Image src="/logo.png" alt="Secure Authenticator Logo" width={80} height={80} />
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-3xl font-bold">Vault Locked</CardTitle>
                        <CardDescription className="text-base text-muted-foreground">
                            Enter your master password to decrypt your accounts.
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="master-password">Master Password</Label>
                            <Input
                                id="master-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                                autoFocus
                            />
                        </div>
                        {vaultError && (
                            <Alert variant="destructive">
                                <AlertTitle>Unlock Failed</AlertTitle>
                                <AlertDescription>{vaultError}</AlertDescription>
                            </Alert>
                        )}
                        <Button type="submit" className="w-full" disabled={isUnlocking}>
                            {isUnlocking ? 'Unlocking...' : 'Unlock Vault'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
