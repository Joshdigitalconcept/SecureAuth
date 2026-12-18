'use client';

import React, { useEffect, useState, type ReactNode } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

function FirebaseLoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <p role="status" className="text-sm text-muted-foreground">
        Loading Secure Authenticator...
      </p>
    </main>
  );
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const [firebaseServices, setFirebaseServices] =
    useState<ReturnType<typeof initializeFirebase> | null>(null);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setFirebaseServices(initializeFirebase());
    } catch (error) {
      console.error('Firebase initialization failed:', error);
      setInitializationError(
        error instanceof Error ? error.message : 'Firebase could not be initialized.'
      );
    }
  }, []);

  if (initializationError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <section role="alert" className="max-w-lg space-y-3 rounded-lg border p-6">
          <h1 className="text-lg font-semibold">Firebase configuration required</h1>
          <p className="text-sm text-muted-foreground">{initializationError}</p>
          <p className="text-sm text-muted-foreground">
            Set the Firebase web app environment variables in the deployment
            settings, then redeploy.
          </p>
        </section>
      </main>
    );
  }

  if (!firebaseServices) {
    return <FirebaseLoadingScreen />;
  }

  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}