"use client";

import { MainApp } from '@/components/auth/main-app';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser, useAuth } from '@/firebase';
import { AuthScreen } from './auth-screen';
import { useTotp } from '@/contexts/totp-context';

export function SecureAuthenticatorApp() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { lockVault } = useTotp();

  const handleSignOut = () => {
    lockVault();
    void auth.signOut();
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="w-full max-w-lg space-y-4 p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <div className="flex items-center gap-2">
              <Skeleton className="size-10 rounded-md" />
              <Skeleton className="size-10 rounded-md" />
              <Skeleton className="size-10 rounded-md" />
              <Skeleton className="size-10 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-12 w-full" />
          <div className="space-y-4">
            <Skeleton className="h-[148px] w-full rounded-lg" />
            <Skeleton className="h-[148px] w-full rounded-lg" />
            <Skeleton className="h-[148px] w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  return !user ? <AuthScreen /> : <MainApp onSignOut={handleSignOut} />;
}
