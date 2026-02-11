"use client";

import type { Account } from '@/lib/types';
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import { TOTP } from 'otpauth';

const thirtySeconds = 30;

interface TotpContextType {
  accounts: Account[];
  addAccount: (accountData: Partial<Omit<Account, 'id'>>) => void;
  updateAccount: (accountId: string, data: Partial<Account>) => void;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  progress: number;
  isLoading: boolean;
}

const TotpContext = createContext<TotpContextType | undefined>(undefined);

export function TotpProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const firestore = useFirestore();

  const accountsQuery = useMemoFirebase(() => {
    if (!user || !firestore) {
      return null;
    }
    return query(
      collection(firestore, `users/${user.uid}/accounts`),
      orderBy('issuer', 'asc')
    );
  }, [user, firestore]);

  const { data: accounts, isLoading } = useCollection<Account>(accountsQuery);

  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState(0);

  const generateAllCodes = useCallback(() => {
    if (!accounts) return;
    const newCodes: Record<string, string> = {};
    accounts.forEach(acc => {
      try {
        const totp = new TOTP({
          issuer: acc.issuer,
          label: acc.issuer,
          algorithm: acc.algorithm || 'SHA1',
          digits: acc.digits || 6,
          period: acc.period || 30,
          secret: acc.secret,
        });
        newCodes[acc.id] = totp.generate();
      } catch (e) {
        console.error(`Failed to generate code for ${acc.issuer}:`, e);
        newCodes[acc.id] = 'Error';
      }
    });
    setCodes(newCodes);
  }, [accounts]);

  useEffect(() => {
    if (accounts) {
      generateAllCodes();
    }
  }, [accounts, generateAllCodes]);

  useEffect(() => {
    const timer = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      const currentPeriod = accounts?.[0]?.period || thirtySeconds;
      const remaining = currentPeriod - (epoch % currentPeriod);
      setProgress((remaining / currentPeriod) * 100);

      if (remaining === currentPeriod) {
        if (accounts) {
          generateAllCodes();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [accounts, generateAllCodes]);

  const addAccount = useCallback(
    (accountData: Partial<Omit<Account, 'id'>>) => {
      if (!user || !firestore || !accountData.issuer || !accountData.secret) return;
      
      const isDuplicate = accounts?.some(
        acc => acc.issuer === accountData.issuer && acc.secret === accountData.secret
      );

      if (isDuplicate) {
          console.log(`Skipping duplicate account: ${accountData.issuer}`);
          return;
      }

      const accountsColRef = collection(firestore, `users/${user.uid}/accounts`);
      
      const newAccount: Omit<Account, 'id'> = {
        issuer: accountData.issuer,
        secret: accountData.secret,
        algorithm: accountData.algorithm || 'SHA1',
        digits: (accountData.digits === 6 || accountData.digits === 8) ? accountData.digits : 6,
        period: (accountData.period === 30 || accountData.period === 60) ? accountData.period : 30,
      };

      const docRef = doc(accountsColRef);
      const finalAccount = { ...newAccount, id: docRef.id };

      setDocumentNonBlocking(docRef, finalAccount, {});
    },
    [user, firestore, accounts]
  );
  
  const updateAccount = useCallback(
    (accountId: string, data: Partial<Account>) => {
      if (!user || !firestore) return;
      const docRef = doc(firestore, `users/${user.uid}/accounts`, accountId);
      updateDocumentNonBlocking(docRef, data);
    },
    [user, firestore]
  );

  const deleteAccount = useCallback(
    (accountId: string) => {
      if (!user || !firestore) return;
      const docRef = doc(firestore, `users/${user.uid}/accounts`, accountId);
      deleteDocumentNonBlocking(docRef);
    },
    [user, firestore]
  );

  const getAccountCode = useCallback((accountId: string) => codes[accountId], [codes]);

  const value = useMemo(() => ({
    accounts: accounts || [],
    addAccount,
    updateAccount,
    deleteAccount,
    getAccountCode,
    progress,
    isLoading,
  }), [accounts, addAccount, updateAccount, deleteAccount, getAccountCode, progress, isLoading]);

  return <TotpContext.Provider value={value}>{children}</TotpContext.Provider>;
}

export function useTotp() {
  const context = useContext(TotpContext);
  if (context === undefined) {
    throw new Error('useTotp must be used within a TotpProvider');
  }
  return context;
}
