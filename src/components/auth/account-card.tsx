"use client";

import React from 'react';
import { useTotp } from '@/contexts/totp-context';
import type { Account } from '@/lib/types';
import { formatTotpCode } from '@/lib/utils';
import {
  Card,
  CardContent,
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
} from '@/components/ui/alert-dialog';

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

  if (normalizedIssuer.includes('heroku')) {
    return (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="size-full fill-current">
        <path d="M20.61 18.06c-.4 1.34-1.3 2.5-2.73 3.03-1.42.52-2.88.39-4.14-.02-1.25-.4-2.2-1.32-2.9-2.28-.7-1-1.12-2.2-1.1-3.48l.05-2.12c.04-1.9.7-3.69 1.9-5.1 1.2-1.43 2.64-2.27 4.3-2.47 1.66-.2 3.25.1 4.58.9 1.34.8 2.3 2.1 2.7 3.56.23.8.3 1.63.2 2.44-.1 1.02-.45 1.98-1.03 2.8-.58.82-1.34 1.5-2.27 1.96-1.1.53-2.3.68-3.5.42-.87-.2-1.66-.6-2.3-1.2-.66-.6-1.1-1.4-1.35-2.28-.1-.4-.14-.8-.1-1.2l.08-1.07c.07-.6.28-1.16.63-1.63.35-.48.8-1.04 1.4-1.23.6-.2 1.2-.14 1.76.08.56.22 1.05.62 1.4 1.1.25.3.4.7.5 1.1l.08.5c.03.8.5 1.5.9 2s.6 1 .6 1.6c0 .4-.1.8-.24 1.2-.14.4-.33.7-.6.96-.25.26-.56.46-.9.6-.35.13-.7.2-1.1.2-.4 0-.8-.06-1.1-.2-.3-.13-.5-.3-.7-.5s-.3-.4-.4-.6c-.08-.23-.1-.4-.1-.6 0-.4.2-.8.5-1.1.3-.3.7-.6 1.1-.8.2-.08.4-.1.6-.1h.3c.03 0 .05.01.08.02l.18.1.1.1c.1.1.1.2.1.3 0 .1 0 .2-.08.3s-.18.13-.3.13c-.1 0-.2 0-.3-.02-.1-.03-.2-.05-.2-.1s-.1-.1-.1-.2l-.1-.1c-.1-.1-.1-.2-.1-.3v-.1h-1.2l-.04.6c0 .4.06.8.2 1.1.13.3.3.6.5.8s.45.4.7.5c.25.1.5.15.8.15.5 0 1-.1 1.4-.3.4-.2.7-.5 1-1 .25-.3.4-.7.5-1.1s.14-.9.08-1.3c-.06-.5-.2-.9-.4-1.3-.2-.4-.5-.7-.8-.9s-.6-.4-.9-.5c-.3-.08-.7-.1-1-.1l-2.06.07c-.4.02-.8.1-1.1.22-.35.13-.6.3-.8.6-.2.2-.3.5-.4.8-.05.3-.07.6-.07.9l-.07 1.06c0 .8.2 1.6.6 2.3.4.7.9 1.3 1.6 1.7s1.4.6 2.2.6c.8 0 1.5-.15 2.2-.45.7-.3 1.3-.7 1.7-1.3.4-.6.7-1.3.8-2 .1-.8 0-1.6-.3-2.3-.3-.8-.8-1.5-1.4-2.1-.6-.6-1.4-1-2.2-1.2-.8-.2-1.7-.2-2.5 0-.8.2-1.5.5-2.1.9-.6.5-1.1 1-1.5 1.7s-.6 1.4-.7 2.2c-.05.8 0 1.6.2 2.3.2.7.5 1.4.9 2 .4.6.9 1.1 1.5 1.4.6.3 1.2.5 1.9.6.7.08 1.3 0 1.9-.2.6-.2 1.2-.5 1.7-.9.5-.4.9-.9 1.2-1.5.3-.6.5-1.2.6-1.9.1-.7.1-1.4 0-2.1l-.2-.7h-3.4v-1.2h4.6l.2.6c.1.7.1 1.4 0 2.1zM3.39 5.94v12.12h1.17l.1-3.9h3.25v3.9h1.18V5.94H7.92v3.9H4.67V5.94H3.39z"/>
      </svg>
    );
  }

  if (normalizedIssuer.includes('openai')) {
    return (
        <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="size-full fill-current">
            <path d="M22.2819 12.0227C22.2819 11.6307 22.1339 11.2386 21.8379 10.9426L19.2329 8.32954C18.9459 8.04261 18.5449 7.89431 18.1439 7.89431C17.7429 7.89431 17.3419 8.04261 17.0549 8.32954L14.4499 10.9426C14.1539 11.2386 14.0059 11.6307 14.0059 12.0227C14.0059 12.4148 14.1539 12.8068 14.4499 13.1028L17.0549 15.7159C17.3419 16.0028 17.7429 16.1511 18.1439 16.1511C18.5449 16.1511 18.9459 16.0028 19.2329 15.7159L21.8379 13.1028C22.1339 12.8068 22.2819 12.4148 22.2819 12.0227ZM18.1439 14.3926L15.7689 12.0227L18.1439 9.65284L20.5189 12.0227L18.1439 14.3926ZM2.16213 13.1028L4.76713 15.7159C5.05413 16.0028 5.45513 16.1511 5.85613 16.1511C6.25713 16.1511 6.65813 16.0028 6.94513 15.7159L9.55013 13.1028C9.84613 12.8068 9.99413 12.4148 9.99413 12.0227C9.99413 11.6307 9.84613 11.2386 9.55013 10.9426L6.94513 8.32954C6.65813 8.04261 6.25713 7.89431 5.85613 7.89431C5.45513 7.89431 5.05413 8.04261 4.76713 8.32954L2.16213 10.9426C1.86613 11.2386 1.71813 11.6307 1.71813 12.0227C1.71813 12.4148 1.86613 12.8068 2.16213 13.1028ZM5.85613 9.65284L8.23113 12.0227L5.85613 14.3926L3.48113 12.0227L5.85613 9.65284ZM12.2275 22.2824C12.6195 22.2824 13.0115 22.1344 13.3075 21.8384L15.9125 19.2254C16.2085 18.9294 16.3565 18.5374 16.3565 18.1454C16.3565 17.7534 16.2085 17.3614 15.9125 17.0654L13.3075 14.4524C13.0115 14.1564 12.6195 14.0084 12.2275 14.0084C11.8355 14.0084 11.4435 14.1564 11.1475 14.4524L8.5425 17.0654C8.2465 17.3614 8.0985 17.7534 8.0985 18.1454C8.0985 18.5374 8.2465 18.9294 8.5425 19.2254L11.1475 21.8384C11.4435 22.1344 11.8355 22.2824 12.2275 22.2824ZM12.2275 20.1224L9.8525 17.7524L12.2275 15.3824L14.6025 17.7524L12.2275 20.1224ZM13.101 9.55057L10.941 11.1466C11.434 11.4426 11.835 11.8436 12.131 12.3366L14.448 10.9426C14.152 10.6466 13.856 10.3506 13.56 10.0546L13.101 9.55057ZM12.3344 1.71761C11.8324 1.81761 11.3534 2.00961 10.9414 2.16161L8.54238 3.55504C8.24638 3.85104 8.09838 4.24304 8.09838 4.63504C8.09838 5.02704 8.24638 5.41904 8.54238 5.71504L11.1474 8.32804C11.4434 8.62404 11.8354 8.77204 12.2274 8.77204C12.6194 8.77204 13.0114 8.62404 13.3074 8.32804L15.9124 5.71504C16.2084 5.41904 16.3564 5.02704 16.3564 4.63504C16.3564 4.24304 16.2084 3.85104 15.9124 3.55504L13.5134 2.16161C13.0114 1.90961 12.6194 1.71761 12.3344 1.71761ZM12.2274 6.55604L9.85238 4.18604L12.2274 2.99204L14.6024 4.18604L12.2274 6.55604ZM4.63521 8.09886C4.24321 8.09886 3.85121 8.24686 3.55521 8.54286L2.16121 10.9419C1.90921 11.4439 1.71721 11.8359 1.71721 12.2279C1.81721 12.7199 2.00921 13.2079 2.16121 13.5139L3.55421 15.9129C3.85021 16.2089 4.24221 16.3569 4.63421 16.3569C5.02621 16.3569 5.41821 16.2089 5.71421 15.9129L8.32721 13.3079C8.62321 13.0119 8.77121 12.6199 8.77121 12.2279C8.77121 11.8359 8.62321 11.4439 8.32721 11.1479L5.71421 8.53486C5.41821 8.23886 5.02621 8.09886 4.63421 8.09886H4.63521ZM4.18621 14.6039L2.99221 12.2279L4.18621 9.85286L6.55621 12.2279L4.18621 14.6039ZM19.2248 8.54286C18.9288 8.24686 18.5368 8.09886 18.1448 8.09886C17.7528 8.09886 17.3608 8.24686 17.0648 8.54286L14.4518 11.1479C14.1558 11.4439 14.0078 11.8359 14.0078 12.2279C14.0078 12.6199 14.1558 13.0119 14.4518 13.3079L17.0648 15.9129C17.3608 16.2089 17.7528 16.3569 18.1448 16.3569C18.5368 16.3569 18.9288 16.2089 19.2248 15.9129L20.6188 13.5139C20.8708 13.0119 21.0628 12.6199 21.0628 12.2279C20.9628 11.7359 20.7708 11.2489 20.6188 10.9419L19.2248 8.54286ZM19.8378 12.2279L17.4628 9.85286L18.6568 7.47786L21.0318 9.85286L19.8378 12.2279Z"/>
        </svg>
    );
  }

  return <KeyRound className="size-6 text-muted-foreground" />;
};

export function AccountCard({ account }: AccountCardProps) {
  const { getAccountCode, progress, deleteAccount } = useTotp();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const { toast } = useToast();

  const code = getAccountCode(account.id);

  const handleCopy = () => {
    if (code && code !== 'Error') {
      navigator.clipboard.writeText(code.replace(/\s/g, ''));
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

  return (
    <Card className="overflow-hidden shadow-lg transition-all hover:shadow-xl dark:bg-card">
      <div className="flex items-stretch">
        <div className="flex flex-1 flex-col p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted p-1.5 text-foreground">
              <AccountIcon issuer={account.issuer} />
            </div>
            <CardTitle className="text-xl font-semibold">{account.issuer}</CardTitle>
          </div>
          <CardContent className="flex flex-1 items-center justify-between p-0 pt-6">
            <span
              className="font-mono text-4xl font-bold tracking-widest text-primary cursor-pointer"
              aria-label={`Current code is ${formatTotpCode(code)}`}
              onClick={handleCopy}
            >
              {formatTotpCode(code)}
            </span>
            <Button variant="ghost" size="icon" onClick={handleCopy} aria-label="Copy code">
              <Copy className="size-5 text-muted-foreground" />
            </Button>
          </CardContent>
        </div>
        <div className="relative flex flex-col items-center justify-between border-l bg-muted/30 px-3 py-4">
          <CountdownCircle progress={progress} />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="More options">
                <MoreVertical className="size-5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                onSelect={(e) => {
                  e.preventDefault();
                  setIsDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="mr-2 size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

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
        </div>
      </div>
    </Card>
  );
}
