"use client";

import React, { useState, useEffect } from 'react';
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
import { encryptData } from '@/lib/crypto';
import { Label } from '../ui/label';

interface ExportAccountsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportAccountsDialog({ isOpen, onOpenChange }: ExportAccountsDialogProps) {
  const { accounts } = useTotp();
  const { toast } = useToast();
  const [password, setPassword] = useState('');

  const handleExport = async () => {
    if (password.length < 8) {
        toast({
            variant: "destructive",
            title: "Password too short",
            description: "Please use a password of at least 8 characters.",
        });
        return;
    }
      
    if (accounts.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Accounts to Export',
        description: 'Add an account before exporting.',
      });
      onOpenChange(false);
      return;
    }

    try {
      const json = JSON.stringify(accounts.map(({ id, ...rest }) => rest)); // Don't export the Firestore ID
      const encryptedData = await encryptData(password, json);
      
      const blob = new Blob([encryptedData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secure-authenticator-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Export Successful',
        description: 'Your encrypted backup file has been downloaded.',
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Export failed', error);
      toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: 'Could not encrypt and export your data.',
      });
    }
  };
  
  // Reset password when dialog closes
  useEffect(() => {
      if (!isOpen) {
          setPassword('');
      }
  }, [isOpen]);

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Export Encrypted Backup</DialogTitle>
            <DialogDescription>
              Create a secure, password-protected backup file of your accounts.
              Keep this password safe; it's required to restore your accounts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
              <Label htmlFor="export-password">Backup Password</Label>
              <Input
                  id="export-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter a strong password"
              />
              <p className="text-xs text-muted-foreground">Minimum 8 characters.</p>
          </div>
          <DialogFooter>
              <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleExport}>Export</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
