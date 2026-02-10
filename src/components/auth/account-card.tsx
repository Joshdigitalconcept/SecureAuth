"use client";

import React from 'react';
import { useTotp } from '@/contexts/totp-context';
import type { Account } from '@/lib/types';
import { formatTotpCode } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, KeyRound, MoreVertical, Trash2 } from 'lucide-react';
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface AccountCardProps {
  account: Account;
}

const AccountIcon = ({ issuer }: { issuer: string }) => {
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
  const { getAccountCode, progress, deleteAccount } = useTotp();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const { toast } = useToast();

  const code = getAccountCode(account.id);

  const handleCopy = () => {
    if (code) {
      navigator.clipboard.writeText(code.replace(' ', ''));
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
        description: `The account ${account.issuer} (${account.accountName}) has been removed.`,
    });
    setIsDeleteDialogOpen(false);
  }

  return (
    <Card className="overflow-hidden shadow-md transition-shadow hover:shadow-lg">
      <div className="flex items-center">
        <div className="flex-1">
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="flex size-10 items-center justify-center rounded-lg bg-muted p-1 text-foreground">
                <AccountIcon issuer={account.issuer} />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl">{account.issuer}</CardTitle>
                <CardDescription>{account.accountName}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span
              className="font-mono text-3xl font-bold tracking-wider text-primary sm:text-4xl"
              aria-label={`Current code is ${formatTotpCode(code)}`}
            >
              {formatTotpCode(code)}
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleCopy}>
                  <Copy className="size-5 text-muted-foreground" />
                  <span className="sr-only">Copy code</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Copy code</p>
              </TooltipContent>
            </Tooltip>
          </CardContent>
        </div>
        <div className="relative flex h-full flex-col items-center justify-between self-stretch border-l bg-muted/50 px-4 py-4">
          <CountdownCircle progress={progress} />
           <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="size-5 text-muted-foreground" />
                      <span className="sr-only">More options</span>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p>More options</p>
                </TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end">
                <AlertDialogTrigger asChild>
                   <DropdownMenuItem
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onSelect={(e) => e.preventDefault()}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Delete
                  </DropdownMenuItem>
                </AlertDialogTrigger>
              </DropdownMenuContent>
            </DropdownMenu>
             <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete your
                  account for <span className="font-semibold">{account.issuer} ({account.accountName})</span>.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  );
}
