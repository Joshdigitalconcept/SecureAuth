"use client";

import { useState, useEffect } from 'react';
import { TotpProvider } from '@/contexts/totp-context';
import { LockScreen } from '@/components/auth/lock-screen';
import { MainApp } from '@/components/auth/main-app';
import { Skeleton } from '@/components/ui/skeleton';

export function SecurePassApp() {
  const [isLocked, setIsLocked] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleUnlock = () => {
    setIsLocked(false);
  };

  const handleLock = () => {
    setIsLocked(true);
  };

  if (!isMounted) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="w-full max-w-sm space-y-4 p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <div className="flex gap-2">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="size-8 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <TotpProvider>
      {isLocked ? (
        <LockScreen onUnlock={handleUnlock} />
      ) : (
        <MainApp onLock={handleLock} />
      )}
    </TotpProvider>
  );
}
