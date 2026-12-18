"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { createEncryptedBackup } from '@/lib/crypto';
import { Label } from '../ui/label';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import * as bip39 from 'bip39';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Checkbox } from '../ui/checkbox';
import { Copy, Download, RefreshCw, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

type ExportStep = 'method' | 'password' | 'phrase' | 'exporting';
type ExportMethod = 'password' | 'phrase' | 'both';

interface ExportAccountsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportAccountsDialog({ isOpen, onOpenChange }: ExportAccountsDialogProps) {
  const { accounts } = useTotp();
  const { toast } = useToast();
  
  const [step, setStep] = useState<ExportStep>('method');
  const [method, setMethod] = useState<ExportMethod>('both');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryPhrase, setRecoveryPhrase] = useState('');
  const [isPhraseConfirmed, setIsPhraseConfirmed] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const generatePhrase = useCallback(() => {
    setRecoveryPhrase(bip39.generateMnemonic(256)); // 24 words
  }, []);

  // Generate phrase when dialog opens and method requires it
  useEffect(() => {
    if (isOpen) {
      generatePhrase();
    }
  }, [isOpen, generatePhrase]);

  const resetState = useCallback(() => {
    setStep('method');
    setMethod('both');
    setPassword('');
    setConfirmPassword('');
    setIsPhraseConfirmed(false);
    setIsExporting(false);
    // Keep the generated phrase, it will be re-generated on next open
  }, []);
  
  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => resetState(), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen, resetState]);


  const handleNext = () => {
    if (step === 'method') {
      if (method === 'password' || method === 'both') {
        setStep('password');
      } else { // phrase only
        setStep('phrase');
      }
    } else if (step === 'password') {
       if (password.length < 12) {
            toast({ variant: "destructive", title: "Password too short", description: "Please use a password of at least 12 characters." });
            return;
        }
        if (password !== confirmPassword) {
            toast({ variant: "destructive", title: "Passwords do not match" });
            return;
        }
       if (method === 'both') {
         setStep('phrase');
       } else { // password only
         handleExport();
       }
    }
  };

  const handleExport = async () => {
    if (accounts.length === 0) {
      toast({ variant: 'destructive', title: 'No Accounts to Export' });
      onOpenChange(false);
      return;
    }
    
    setIsExporting(true);

    try {
      const payload = JSON.stringify(accounts.map(({ id, ...rest }) => rest));
      
      const encryptedData = await createEncryptedBackup({
        payload,
        method,
        password: (method === 'password' || method === 'both') ? password : undefined,
        recoveryPhrase: (method === 'phrase' || method === 'both') ? recoveryPhrase : undefined,
      });
      
      const blob = new Blob([encryptedData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secure-authenticator-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      localStorage.setItem('lastBackupDate', new Date().toISOString());

      toast({
        title: 'Export Successful',
        description: 'Your encrypted backup file has been downloaded.',
      });
      onOpenChange(false);
    } catch (error: any) {
      console.error('Export failed', error);
      toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: error.message || 'Could not encrypt and export your data.',
      });
    } finally {
        setIsExporting(false);
    }
  };

  const renderContent = () => {
    if (isExporting) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-8 text-center">
                <div className="relative size-16">
                    <ShieldCheck className="size-16 animate-pulse text-primary" />
                </div>
                <h3 className="text-lg font-medium">Creating Secure Backup...</h3>
                <p className="text-sm text-muted-foreground">Please wait while we encrypt your data.</p>
            </div>
        )
    }
    switch (step) {
      case 'method':
        return (
          <>
            <DialogHeader>
                <DialogTitle>Export Encrypted Backup</DialogTitle>
                <DialogDescription>
                    Choose a method to secure your backup. You can use a password, a recovery phrase, or both for maximum security.
                </DialogDescription>
            </DialogHeader>
            <RadioGroup value={method} onValueChange={(v: ExportMethod) => setMethod(v)} className="space-y-3 py-4">
                <Label className="flex items-center gap-4 rounded-md border p-4 hover:bg-accent cursor-pointer has-[[data-state=checked]]:border-primary">
                    <RadioGroupItem value="password" id="r1" />
                    <div>
                        <p className="font-semibold">Password Only</p>
                        <p className="text-sm text-muted-foreground">Secure your backup with a strong password.</p>
                    </div>
                </Label>
                 <Label className="flex items-center gap-4 rounded-md border p-4 hover:bg-accent cursor-pointer has-[[data-state=checked]]:border-primary">
                    <RadioGroupItem value="phrase" id="r2" />
                     <div>
                        <p className="font-semibold">Recovery Phrase Only</p>
                        <p className="text-sm text-muted-foreground">Use a 24-word phrase as the only key.</p>
                    </div>
                </Label>
                 <Label className="flex items-center gap-4 rounded-md border p-4 hover:bg-accent cursor-pointer has-[[data-state=checked]]:border-primary">
                    <RadioGroupItem value="both" id="r3" />
                     <div>
                        <p className="font-semibold">Password + Recovery Phrase (Recommended)</p>
                        <p className="text-sm text-muted-foreground">Highest security. Use either method to restore.</p>
                    </div>
                </Label>
            </RadioGroup>
            <DialogFooter>
                 <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                 <Button onClick={handleNext}>Next</Button>
            </DialogFooter>
          </>
        );
      case 'password':
        return (
            <>
                <DialogHeader>
                    <DialogTitle>Set a Strong Password</DialogTitle>
                    <DialogDescription>
                        This password will encrypt your backup. If you lose it, you will need your recovery phrase (if set).
                    </DialogDescription>
                </DialogHeader>
                 <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="export-password">Backup Password</Label>
                        <Input id="export-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter a strong password" />
                         <p className="text-xs text-muted-foreground">Minimum 12 characters.</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm your password" />
                    </div>
                </div>
                <DialogFooter>
                     <Button variant="ghost" onClick={() => setStep('method')}>Back</Button>
                     <Button onClick={handleNext}>{method === 'both' ? 'Next' : 'Export'}</Button>
                </DialogFooter>
            </>
        )
      case 'phrase':
        return (
             <>
                <DialogHeader>
                    <DialogTitle>Save Your Recovery Phrase</DialogTitle>
                    <DialogDescription>
                       This is the ONLY time you will see this phrase. Write it down and store it in a safe place.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 rounded-lg border bg-muted p-4 font-mono text-sm">
                        {recoveryPhrase ? recoveryPhrase.split(' ').map((word, i) => (
                           <p key={i}><span className="mr-2 w-6 inline-block text-muted-foreground">{i + 1}.</span>{word}</p>
                        )) : Array.from({length: 24}).map((_, i) => <Skeleton key={i} className="h-5 w-24" />) }
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => {
                            navigator.clipboard.writeText(recoveryPhrase);
                            toast({title: "Copied to clipboard!"});
                        }}><Copy className="mr-2"/>Copy</Button>
                         <Button variant="outline" size="sm" onClick={generatePhrase}><RefreshCw className="mr-2"/>Regenerate</Button>
                    </div>
                    <Alert variant="destructive">
                        <ShieldQuestion className="size-4" />
                        <AlertTitle>Do NOT lose this phrase!</AlertTitle>
                        <AlertDescription>
                           If you don't set a password, this phrase is the ONLY way to recover your accounts. Treat it like a master key.
                        </AlertDescription>
                    </Alert>
                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox id="confirm-phrase" checked={isPhraseConfirmed} onCheckedChange={(checked) => setIsPhraseConfirmed(checked as boolean)} />
                        <label htmlFor="confirm-phrase" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            I have saved this recovery phrase securely.
                        </label>
                    </div>
                </div>
                <DialogFooter>
                     <Button variant="ghost" onClick={() => setStep(method === 'both' ? 'password' : 'method')}>Back</Button>
                     <Button onClick={handleExport} disabled={!isPhraseConfirmed}>Export</Button>
                </DialogFooter>
            </>
        )
      default:
        return null;
    }
  }

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
            {renderContent()}
        </DialogContent>
      </Dialog>
  );
}
