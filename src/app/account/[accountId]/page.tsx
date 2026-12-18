'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTotp } from '@/contexts/totp-context';
import { usePrivacy } from '@/contexts/privacy-context';
import { formatTotpCode, cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CountdownCircle } from '@/components/auth/countdown-circle';
import {
  Copy,
  Pencil,
  Trash2,
  ArrowLeft,
  KeyRound,
  Eye,
  EyeOff,
  Info,
  Calendar,
  Clock,
  Notebook,
  Tag,
  AlertCircle,
  Settings2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EditAccountDialog } from '@/components/auth/edit-account-dialog';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';

export default function AccountDetailPage() {
  const params = useParams();
  const router = useRouter();
  const accountId = params.accountId as string;

  const { accounts, getAccountCode, progress, deleteAccount, isLoading, recordUsage } = useTotp();
  const { hideAccountNames, tapToReveal } = usePrivacy();
  const { toast } = useToast();

  const [isRevealed, setIsRevealed] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  const account = React.useMemo(() => accounts.find(acc => acc.id === accountId), [accounts, accountId]);
  const code = getAccountCode(accountId);

  React.useEffect(() => {
    setIsRevealed(!tapToReveal);
  }, [tapToReveal]);

  React.useEffect(() => {
    if (isRevealed && tapToReveal) {
      const timer = setTimeout(() => setIsRevealed(false), 30000);
      return () => clearTimeout(timer);
    }
  }, [isRevealed, tapToReveal]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
          <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-10" />
              <Skeleton className="h-7 w-40" />
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6">
          <div className="container mx-auto max-w-lg space-y-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </main>
      </div>
    );
  }

  if (!account) {
    return (
        <div className="flex min-h-screen flex-col bg-background">
         <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
            <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
                <div className="flex items-center gap-2">
                    <Button asChild variant="ghost" size="icon" aria-label="Go back">
                        <Link href="/">
                            <ArrowLeft className="size-5" />
                        </Link>
                    </Button>
                </div>
            </div>
        </header>
         <main className="flex-1 px-4 py-8 sm:px-6">
            <div className="container mx-auto max-w-lg">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Account Not Found</AlertTitle>
                    <AlertDescription>
                        The account you are looking for could not be found. It may have been deleted.
                    </AlertDescription>
                </Alert>
            </div>
        </main>
    </div>
    );
  }
  
  const handleCopy = () => {
    if (code && code !== 'Error') {
      navigator.clipboard.writeText(code.replace(/\s/g, ''));
      recordUsage(account.id);
      toast({
        title: 'Code Copied!',
        description: `The code for ${account.issuer} has been copied to your clipboard.`,
      });
    }
  };

  const handleDelete = () => {
    deleteAccount(account.id);
    toast({
        title: 'Account Deleted',
        description: `The account for ${account.issuer} has been removed.`,
    });
    setIsDeleteDialogOpen(false);
    router.push('/');
  };

  const handleRevealToggle = () => {
    if (canBeRevealed) {
        if (!isRevealed) {
            recordUsage(account.id);
        }
        setIsRevealed(!isRevealed);
    }
  };

  const displayCode = isRevealed ? formatTotpCode(code) : '••• •••';
  const canBeRevealed = tapToReveal && code !== 'Error';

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
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl truncate">
                        {hideAccountNames ? '••••••••••' : account.issuer}
                    </h1>
                    {!hideAccountNames && account.accountName && (
                      <p className="truncate text-sm text-muted-foreground">{account.accountName}</p>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-2">
                 <Button variant="ghost" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                    <Pencil className="size-5" />
                 </Button>
                 <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setIsDeleteDialogOpen(true)}>
                    <Trash2 className="size-5" />
                 </Button>
            </div>
        </div>
      </header>
      <main className="flex-1 px-4 py-8 sm:px-6">
        <div className="container mx-auto max-w-lg space-y-6">
            <Card className="overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                        <div 
                            className={cn("flex flex-col gap-2", canBeRevealed && "cursor-pointer")}
                            onClick={handleRevealToggle}
                            role={canBeRevealed ? "button" : undefined}
                            aria-label={isRevealed ? `Current code is ${formatTotpCode(code)}` : "Tap to reveal code"}
                        >
                            <span className="text-sm text-muted-foreground">One-time code</span>
                            <div className="flex items-center gap-2">
                                <span className={cn("font-mono text-4xl font-bold tracking-widest", isRevealed ? "text-primary" : "text-muted-foreground")}>
                                    {displayCode}
                                </span>
                                {canBeRevealed && (
                                    isRevealed ? <EyeOff className="size-5 text-muted-foreground" /> : <Eye className="size-5 text-muted-foreground" />
                                )}
                            </div>
                        </div>
                        <div className="flex flex-col items-center justify-between gap-2">
                             <CountdownCircle progress={progress[accountId] ?? 0} />
                              <Button variant="ghost" size="icon" onClick={handleCopy} aria-label="Copy code">
                                <Copy className="size-5 text-muted-foreground" />
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg"><Info className="size-5" /> Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4 text-sm">
                        {account.category && (
                            <div className="flex items-start gap-4">
                                <Tag className="size-5 mt-0.5 text-muted-foreground"/>
                                <div>
                                    <p className="font-medium">Category</p>
                                    <p className="text-muted-foreground">{account.category}</p>
                                </div>
                            </div>
                        )}
                        <div className="flex items-start gap-4">
                            <Settings2 className="size-5 mt-0.5 text-muted-foreground"/>
                            <div>
                                <p className="font-medium">TOTP settings</p>
                                <p className="text-muted-foreground">
                                    {account.algorithm?.replace('SHA', 'SHA-') || 'SHA-1'} · {account.digits || 6} digits · {account.period || 30} seconds
                                </p>
                            </div>
                        </div>
                        {account.createdAt && (
                            <div className="flex items-start gap-4">
                                <Calendar className="size-5 mt-0.5 text-muted-foreground"/>
                                <div>
                                    <p className="font-medium">Created</p>
                                    <p className="text-muted-foreground">{formatDistanceToNow(new Date(account.createdAt), { addSuffix: true })}</p>
                                </div>
                            </div>
                        )}
                        {account.lastUsed && (
                             <div className="flex items-start gap-4">
                                <Clock className="size-5 mt-0.5 text-muted-foreground"/>
                                <div>
                                    <p className="font-medium">Last Used</p>
                                    <p className="text-muted-foreground">{formatDistanceToNow(new Date(account.lastUsed), { addSuffix: true })}</p>
                                </div>
                            </div>
                        )}
                        {account.notes && (
                            <div className="flex items-start gap-4">
                                <Notebook className="size-5 mt-0.5 text-muted-foreground"/>
                                <div>
                                    <p className="font-medium">Notes</p>
                                    <p className="text-muted-foreground whitespace-pre-wrap">{account.notes}</p>
                                </div>
                            </div>
                        )}
                         {!account.notes && (
                             <div className="flex items-start gap-4">
                                <Notebook className="size-5 mt-0.5 text-muted-foreground"/>
                                <div>
                                    <p className="font-medium">Notes</p>
                                    <p className="text-muted-foreground italic">No notes for this account.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
    
     <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete your
                account for <span className="font-semibold">{account.issuer}</span>.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                Delete
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    <EditAccountDialog isOpen={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} account={account} />
    </>
  );
}
