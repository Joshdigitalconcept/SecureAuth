"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Fingerprint, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';

export function AuthScreen() {
    const auth = useAuth();
    
    const handleAnonymousSignIn = () => {
        initiateAnonymousSignIn(auth);
    }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="items-center text-center">
            <ShieldCheck className="size-12 text-primary" />
          <CardTitle className="text-2xl font-bold">SecurePass</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          <p className="text-muted-foreground">Sign in to sync your accounts</p>
          <button
            onClick={handleAnonymousSignIn}
            className="group flex flex-col items-center gap-2 focus:outline-none"
          >
            <div className="rounded-full border-4 border-transparent p-4 transition-colors group-hover:border-primary/20 group-focus:border-primary/20">
              <Fingerprint className="size-16 text-primary transition-transform group-hover:scale-110" />
            </div>
            <span className="text-sm font-medium text-primary">
              Sign In Anonymously
            </span>
          </button>
           <p className="px-8 text-center text-sm text-muted-foreground">
            Sign in anonymously to get started. You can link your account to an email and password later.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
