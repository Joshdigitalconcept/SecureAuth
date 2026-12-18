'use client';

import React, { useState, useEffect } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import Image from 'next/image';
import { Info, LogOut } from 'lucide-react';
import { useAuth } from '@/firebase';

interface VaultUnlockProps {
  isCreateMode: boolean;
}

export function VaultUnlock({ isCreateMode }: VaultUnlockProps) {
    const { unlockVault, isUnlocking, vaultError, isVaultLocked, lockVault } = useTotp();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const auth = useAuth();
    
    // Reset local state if the vault is unlocked elsewhere or mode changes
    useEffect(() => {
        if (!isVaultLocked) {
            setPassword('');
            setConfirmPassword('');
            setLocalError(null);
        }
    }, [isVaultLocked]);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);
        
        if (isCreateMode) {
            if (password.length < 12) {
                setLocalError("Password must be at least 12 characters long.");
                return;
            }
            if (password !== confirmPassword) {
                setLocalError("Passwords do not match.");
                return;
            }
        }
        unlockVault(password);
    };

    const handleSignOut = () => {
        lockVault();
        void auth.signOut();
    };

    const errorToDisplay = localError || vaultError;

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md shadow-2xl border-0">
                 <CardHeader className="items-center text-center space-y-4">
                    <div className="relative h-28 w-28 overflow-hidden rounded-full bg-primary/10">
                        <Image src="/logo.png" alt="Secure Authenticator Logo" fill className="object-cover" />
                    </div>
                    <div className="space-y-1">
                        <CardTitle className="text-3xl font-bold">{isCreateMode ? 'Create Your Secure Vault' : 'Unlock Your Secure Vault'}</CardTitle>
                        <CardDescription className="text-base text-muted-foreground">
                            {isCreateMode ? 'Set a strong master password to encrypt your accounts.' : 'Enter your master password to decrypt your accounts.'}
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
                            <Label htmlFor="master-password">{isCreateMode ? 'New Master Password' : 'Master Password'}</Label>
                            <Input
                                id="master-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter a strong password"
                                required
                                autoFocus
                            />
                            {isCreateMode && <p className="text-xs text-muted-foreground">Minimum 12 characters. A unique passphrase is recommended.</p>}
                        </div>
                        
                        {isCreateMode && (
                             <div className="space-y-2">
                                <Label htmlFor="confirm-master-password">Confirm Master Password</Label>
                                <Input
                                    id="confirm-master-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm your password"
                                    required
                                />
                            </div>
                        )}
                        
                        {errorToDisplay && (
                            <Alert variant="destructive">
                                <AlertTitle>{localError ? 'Invalid Input' : 'Unlock Failed'}</AlertTitle>
                                <AlertDescription>
                                    {errorToDisplay}
                                    {!localError && vaultError && " If you've forgotten your password, your encrypted data cannot be recovered. You can sign out to start over."}
                                </AlertDescription>
                            </Alert>
                        )}
                        <Button type="submit" className="w-full" disabled={isUnlocking}>
                            {isUnlocking ? (isCreateMode ? 'Creating Vault...' : 'Unlocking...') : (isCreateMode ? 'Create Vault' : 'Unlock Vault')}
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
