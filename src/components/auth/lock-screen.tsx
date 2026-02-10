"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Fingerprint, ShieldCheck } from 'lucide-react';

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="items-center text-center">
            <ShieldCheck className="size-12 text-primary" />
          <CardTitle className="text-2xl font-bold">SecurePass</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          <p className="text-muted-foreground">Unlock to view your codes</p>
          <button
            onClick={onUnlock}
            className="group flex flex-col items-center gap-2 focus:outline-none"
          >
            <div className="rounded-full border-4 border-transparent p-4 transition-colors group-hover:border-primary/20 group-focus:border-primary/20">
              <Fingerprint className="size-16 text-primary transition-transform group-hover:scale-110" />
            </div>
            <span className="text-sm font-medium text-primary">
              Tap to Unlock
            </span>
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
