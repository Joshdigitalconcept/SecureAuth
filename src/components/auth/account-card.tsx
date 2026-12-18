"use client";

import React from 'react';
import Link from 'next/link';
import { useTotp } from '@/contexts/totp-context';
import type { Account } from '@/lib/types';
import { formatTotpCode, cn } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, KeyRound, MoreVertical, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { CountdownCircle } from './countdown-circle';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { EditAccountDialog } from './edit-account-dialog';
import { usePrivacy } from '@/contexts/privacy-context';

interface AccountCardProps {
  account: Account;
}

const AccountIcon = ({ issuer, hidden }: { issuer: string, hidden?: boolean }) => {
  if (hidden) {
    return <KeyRound className="size-6 text-muted-foreground" />;
  }

  const normalizedIssuer = issuer.toLowerCase();

  if (normalizedIssuer.includes('github')) {
    return (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="size-full fill-current">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
      </svg>
    )
  }
  
  if (normalizedIssuer.includes('google')) {
     return (
        <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="size-full fill-current">
            <path d="M22.46 12.312c0-.81-.07-1.59-.205-2.344H12v4.438h5.88c-.26.855-.63 1.61-1.093 2.25v2.875h3.69c2.15-1.98 3.38-4.88 3.38-8.22z"/>
            <path d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.69-2.875c-1.08.72-2.45.15-3.24.15-2.5 0-4.6-1.68-5.35-3.95H3.04v2.96C4.98 20.5 8.24 23 12 23z"/>
            <path d="M6.65 14.125c-.2-.59-.31-1.21-.31-1.85s.11-1.26.31-1.85V7.46H3.04C2.18 9.23 1.66 11.23 1.66 13.34c0 2.11.52 4.11 1.38 5.88l3.61-2.875z"/>
            <path d="M12 6.125c1.76 0 3.33.61 4.57 1.79l3.26-3.26C17.95 2.76 15.24 1 12 1 8.24 1 4.98 3.5 3.04 6.46l3.61 2.96c.75-2.27 2.85-3.95 5.35-3.95z"/>
        </svg>
    )
  }

  return <KeyRound className="size-6 text-muted-foreground" />;
};

export function AccountCard({ account }: AccountCardProps) {
  const { getAccountCode, progress, deleteAccount, recordUsage } = useTotp();
  const { hideAccountNames, tapToReveal } = usePrivacy();
  const [isRevealed, setIsRevealed] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const { toast } = useToast();

  const code = getAccountCode(account.id);
  
  React.useEffect(() => {
    setIsRevealed(!tapToReveal);
  }, [tapToReveal]);

  React.useEffect(() => {
    if (isRevealed && tapToReveal) {
      const timer = setTimeout(() => setIsRevealed(false), 30000);
      return () => clearTimeout(timer);
    }
  }, [isRevealed, tapToReveal]);


  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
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
  }

  const handleRevealToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (canBeRevealed) {
        if (!isRevealed) {
            recordUsage(account.id);
        }
        setIsRevealed(!isRevealed);
    }
  }

  const handleDropdownSelect = (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      e.preventDefault();
  }

  const displayName = hideAccountNames ? '••••••••••' : account.issuer;
  const displayCode = isRevealed ? formatTotpCode(code) : '••• •••';
  const canBeRevealed = tapToReveal && code !== 'Error';

  return (
    <>
      <Link href={`/account/${account.id}`} className="block transition-all hover:scale-[1.02]">
        <Card className="overflow-hidden shadow-lg dark:bg-card">
          <div className="flex items-stretch">
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted p-1.5 text-foreground">
                  <AccountIcon issuer={account.issuer} hidden={hideAccountNames} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <CardTitle className={cn("truncate text-xl font-semibold", hideAccountNames && "font-mono text-2xl tracking-widest pt-1")}>
                      {displayName}
                  </CardTitle>
                  {!hideAccountNames && account.accountName && (
                    <p className="truncate text-sm text-muted-foreground">{account.accountName}</p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    TOTP · {account.algorithm?.replace('SHA', 'SHA-') || 'SHA-1'} · {account.digits || 6} digits · {account.period || 30}s
                  </p>
                </div>
              </div>
              <CardContent className="flex flex-1 items-center justify-between p-0 pt-6">
                <div 
                    className={cn("flex items-center gap-2", canBeRevealed && "cursor-pointer")}
                    onClick={handleRevealToggle}
                    role={canBeRevealed ? "button" : undefined}
                    aria-label={isRevealed ? `Current code is ${formatTotpCode(code)}` : "Tap to reveal code"}
                >
                    <span
                        className={cn(
                            "font-mono text-4xl font-bold tracking-widest",
                            isRevealed ? "text-primary" : "text-muted-foreground"
                        )}
                    >
                        {displayCode}
                    </span>
                    {canBeRevealed && (
                        isRevealed ? <EyeOff className="size-5 text-muted-foreground" /> : <Eye className="size-5 text-muted-foreground" />
                    )}
                </div>
                <Button variant="ghost" size="icon" onClick={handleCopy} aria-label="Copy code">
                  <Copy className="size-5 text-muted-foreground" />
                </Button>
              </CardContent>
            </div>
            <div className="relative flex flex-col items-center justify-between border-l bg-muted/30 px-3 py-4">
              <CountdownCircle progress={progress[account.id] ?? 0} />
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="More options" onClick={handleDropdownSelect}>
                    <MoreVertical className="size-5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" onClick={handleDropdownSelect}>
                  <DropdownMenuItem onSelect={() => setIsEditDialogOpen(true)}>
                    <Pencil className="mr-2 size-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onSelect={() => setIsDeleteDialogOpen(true)}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </Card>
      </Link>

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
