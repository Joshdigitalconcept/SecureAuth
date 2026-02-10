"use client";

import type { Account } from '@/lib/types';
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';

const thirtySeconds = 30;

interface TotpContextType {
  accounts: Account[];
  addAccount: (
    account: Omit<Account, 'id' | 'algorithm' | 'digits' | 'period'>
  ) => void;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  progress: number;
  isLoading: boolean;
}

const TotpContext = createContext<TotpContextType | undefined>(undefined);

const generateFakeTotp = () => {
  return Math.floor(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
};

export function TotpProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const firestore = useFirestore();

  const accountsColPath = user ? `users/${user.uid}/accounts` : null;
  const accountsColRef = accountsColPath
    ? collection(firestore, accountsColPath)
    : null;
  const accountsQuery = accountsColRef
    ? query(accountsColRef, orderBy('issuer', 'asc'))
    : null;

  const memoizedQuery = useMemoFirebase(() => accountsQuery, [accountsQuery]);

  const { data: accounts, isLoading } = useCollection<Account>(memoizedQuery);

  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState(0);

  const generateAllCodes = useCallback((currentAccounts: Account[]) => {
    if (!currentAccounts) return;
    const newCodes: Record<string, string> = {};
    currentAccounts.forEach(acc => {
      newCodes[acc.id] = generateFakeTotp();
    });
    setCodes(newCodes);
  }, []);

  useEffect(() => {
    if (accounts) {
      generateAllCodes(accounts);
    }
  }, [accounts, generateAllCodes]);

  useEffect(() => {
    const timer = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      const remaining = thirtySeconds - (epoch % thirtySeconds);
      setProgress((remaining / thirtySeconds) * 100);

      if (remaining === thirtySeconds) {
        if (accounts) {
          generateAllCodes(accounts);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [accounts, generateAllCodes]);

  const addAccount = useCallback(
    (
      accountData: Omit<Account, 'id' | 'algorithm' | 'digits' | 'period'>
    ) => {
      if (!accountsColRef) return;

      const newAccount: Omit<Account, 'id'> = {
        ...accountData,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
      };

      const docRef = doc(accountsColRef);
      const finalAccount = { ...newAccount, id: docRef.id };

      setDocumentNonBlocking(docRef, finalAccount, {});
    },
    [accountsColRef]
  );

  const deleteAccount = useCallback(
    (accountId: string) => {
      if (!accountsColPath) return;
      const docRef = doc(firestore, accountsColPath, accountId);
      deleteDocumentNonBlocking(docRef);
    },
    [accountsColPath, firestore]
  );

  const getAccountCode = (accountId: string) => codes[accountId];

  const value = {
    accounts: accounts || [],
    addAccount,
    deleteAccount,
    getAccountCode,
    progress,
    isLoading,
  };

  return <TotpContext.Provider value={value}>{children}</TotpContext.Provider>;
}

export function useTotp() {
  const context = useContext(TotpContext);
  if (context === undefined) {
    throw new Error('useTotp must be used within a TotpProvider');
  }
  return context;
}
