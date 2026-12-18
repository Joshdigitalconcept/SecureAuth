'use client';

import React, { useState } from 'react';
import { useTotp } from '@/contexts/totp-context';
import { useAuth } from '@/firebase';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  HelpCircle,
  KeyRound,
  LogOut,
  Moon,
  Sun,
  UploadCloud,
  Laptop,
  AlertCircle,
  Cog,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useTheme } from '@/components/theme-provider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AddAccountDialog } from '@/components/auth/add-account-dialog';
import { ExportAccountsDialog } from '@/components/auth/export-accounts';
import { useRouter } from 'next/navigation';
import { usePrivacy } from '@/contexts/privacy-context';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

function UnlockVaultDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { unlockVault, isUnlocking, vaultError } = useTotp();
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await unlockVault(password);
  };

  React.useEffect(() => {
    if (isOpen) {
      setPassword('');
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unlock Your Secure Vault</DialogTitle>
          <DialogDescription>
            Enter your master password to decrypt your accounts.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="master-password">Master Password</Label>
            <Input
              id="master-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your master password"
              required
              autoFocus
            />
          </div>
          {vaultError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Unlock Failed</AlertTitle>
              <AlertDescription>{vaultError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isUnlocking}>
              {isUnlocking ? 'Unlocking...' : 'Unlock Vault'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SettingsPage() {
  const { isVaultLocked, lockVault } = useTotp();
  const auth = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const {
    hideAccountNames,
    setHideAccountNames,
    tapToReveal,
    setTapToReveal,
    shakeToHideEnabled,
    enableShakeToHide,
    disableShakeToHide,
  } = usePrivacy();
  const { toast } = useToast();

  const [isUnlockDialogOpen, setIsUnlockDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  const handleSignOut = () => {
    lockVault();
    void auth.signOut();
  };

  const handleShakeToggle = async (enabled: boolean) => {
    if (enabled) {
      const result = await enableShakeToHide();
      if (result === 'denied') {
        toast({
          variant: 'destructive',
          title: 'Permission Denied',
          description:
            'Please enable motion sensor access in your browser settings.',
        });
      }
    } else {
      disableShakeToHide();
    }
  };

  React.useEffect(() => {
    if (!isVaultLocked && isUnlockDialogOpen) {
      setIsUnlockDialogOpen(false);
    }
  }, [isVaultLocked, isUnlockDialogOpen]);

  return (
    <>
      <div className="flex min-h-screen flex-col bg-background">
        <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
          <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="icon" aria-label="Go back">
                <Link href="/">
                  <ArrowLeft className="size-5" />
                </Link>
              </Button>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Settings
              </h1>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6">
          <div className="container mx-auto max-w-lg space-y-6">
            {isVaultLocked && (
              <Card>
                <CardHeader>
                  <CardTitle>Security</CardTitle>
                  <CardDescription>
                    Your vault is locked. Unlock it to see your accounts.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div
                    className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-accent"
                    onClick={() => setIsUnlockDialogOpen(true)}
                    role="button"
                  >
                    <div className="flex items-center gap-4">
                      <KeyRound className="size-5 text-primary" />
                      <span className="font-medium">Unlock Vault</span>
                    </div>
                    <ChevronRight className="size-5 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Privacy</CardTitle>
                <CardDescription>
                  Control how sensitive information is displayed on the main
                  screen.
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y p-0">
                <div className="flex items-center justify-between p-4">
                  <Label
                    htmlFor="tap-to-reveal-switch"
                    className="flex flex-col gap-1 pr-4"
                  >
                    <span className="font-medium">Tap to Reveal Codes</span>
                    <span className="text-sm text-muted-foreground">
                      Hide codes by default until tapped.
                    </span>
                  </Label>
                  <Switch
                    id="tap-to-reveal-switch"
                    checked={tapToReveal}
                    onCheckedChange={setTapToReveal}
                  />
                </div>
                <div className="flex items-center justify-between p-4">
                  <Label
                    htmlFor="hide-names-switch"
                    className="flex flex-col gap-1 pr-4"
                  >
                    <span className="font-medium">Hide Account Names</span>
                    <span className="text-sm text-muted-foreground">
                      Replace names with a generic placeholder.
                    </span>
                  </Label>
                  <Switch
                    id="hide-names-switch"
                    checked={hideAccountNames}
                    onCheckedChange={setHideAccountNames}
                  />
                </div>
                <div className="flex items-center justify-between p-4">
                  <Label
                    htmlFor="shake-to-hide-switch"
                    className="flex flex-col gap-1 pr-4"
                  >
                    <span className="font-medium">Shake to Hide</span>
                    <span className="text-sm text-muted-foreground">
                      Quickly hide all names and codes by shaking your device.
                    </span>
                  </Label>
                  <Switch
                    id="shake-to-hide-switch"
                    checked={shakeToHideEnabled}
                    onCheckedChange={handleShakeToggle}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>
                  Customize the look and feel of the app.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-around rounded-lg bg-muted p-1">
                  <Button
                    variant={theme === 'light' ? 'default' : 'ghost'}
                    className="flex-1 gap-2"
                    onClick={() => setTheme('light')}
                  >
                    <Sun /> Light
                  </Button>
                  <Button
                    variant={theme === 'dark' ? 'default' : 'ghost'}
                    className="flex-1 gap-2"
                    onClick={() => setTheme('dark')}
                  >
                    <Moon /> Dark
                  </Button>
                  <Button
                    variant={theme === 'system' ? 'default' : 'ghost'}
                    className="flex-1 gap-2"
                    onClick={() => setTheme('system')}
                  >
                    <Laptop /> System
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>
                  Export your encrypted accounts or import them from a backup.
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                <div
                  className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-accent"
                  onClick={() => setIsImportDialogOpen(true)}
                  role="button"
                >
                  <div className="flex items-center gap-4">
                    <UploadCloud className="size-5 text-primary" />
                    <span className="font-medium">Import from Backup</span>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </div>
                <div
                  className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-accent"
                  onClick={() => setIsExportDialogOpen(true)}
                  role="button"
                >
                  <div className="flex items-center gap-4">
                    <Download className="size-5 text-primary" />
                    <span className="font-medium">
                      Export Encrypted Backup
                    </span>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Support</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div
                  className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-accent"
                  onClick={() => router.push('/help')}
                  role="button"
                >
                  <div className="flex items-center gap-4">
                    <HelpCircle className="size-5 text-primary" />
                    <span className="font-medium">Help Center</span>
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            <div className="pt-4 text-center">
              <Button
                variant="link"
                className="text-destructive hover:text-destructive/80"
                onClick={handleSignOut}
              >
                <LogOut className="mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </main>
      </div>
      {isVaultLocked && (
        <UnlockVaultDialog
          isOpen={isUnlockDialogOpen}
          onOpenChange={setIsUnlockDialogOpen}
        />
      )}
      <AddAccountDialog
        isOpen={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
      />
      <ExportAccountsDialog
        isOpen={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
      />
    </>
  );
}
