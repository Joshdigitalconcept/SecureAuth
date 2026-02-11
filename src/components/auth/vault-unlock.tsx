'use client';

import React, { useState } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import Image from 'next/image';
import { Info, LogOut } from 'lucide-react';
import { useAuth } from '@/firebase';

export function VaultUnlock() {
    const { unlockVault, isUnlocking, vaultError } = useTotp();
    const [password, setPassword] = useState('');
    const auth = useAuth();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        unlockVault(password);
    };

    const handleSignOut = () => {
        auth.signOut();
    };

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md shadow-2xl border-0">
                 <CardHeader className="items-center text-center space-y-4">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-primary/10">
                        <Image src="/logo.png" alt="Secure Authenticator Logo" width={80} height={80} />
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-3xl font-bold">Unlock Your Secure Vault</CardTitle>
                        <CardDescription className="text-base text-muted-foreground">
                            Enter your master password to decrypt your accounts.
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent>
                    <Alert className="mb-6 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 [&>svg]:text-blue-600">
                        <Info className="size-4" />
                        <AlertTitle className="font-semibold text-blue-800 dark:text-blue-300">What is a Master Password?</AlertTitle>
                        <AlertDescription className="text-blue-700 dark:text-blue-400">
                            Your master password adds a vital layer of security. It encrypts your account secrets locally on your device, so only you can access them.
                            <br/><br/>
                            This password is <strong className="font-semibold">different from your login password</strong> and is never sent to any server. This means even if your main account was compromised, your secrets would remain safe.
                        </AlertDescription>
                    </Alert>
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
                                <AlertDescription>
                                    {vaultError} If you've forgotten your password, your encrypted data cannot be recovered. You can sign out to start over.
                                </AlertDescription>
                            </Alert>
                        )}
                        <Button type="submit" className="w-full" disabled={isUnlocking}>
                            {isUnlocking ? 'Unlocking...' : 'Unlock Vault'}
                        </Button>
                    </form>
                    <div className="mt-4 flex justify-center">
                        <Button variant="link" className="text-muted-foreground" onClick={handleSignOut}>
                            <LogOut className="mr-2 size-4" />
                            Sign Out
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
