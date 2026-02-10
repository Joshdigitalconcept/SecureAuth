"use client";

import type { Account } from '@/lib/types';
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

const thirtySeconds = 30;

interface TotpContextType {
  accounts: Account[];
  addAccount: (account: Omit<Account, 'id'>) => void;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  progress: number;
}

const TotpContext = createContext<TotpContextType | undefined>(undefined);

const generateFakeTotp = () => {
  return Math.floor(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
};

const initialAccounts: Account[] = [
    { id: '1', issuer: 'GitHub', name: 'user@example.com', secret: 'SUPERSECRET1' },
    { id: '2', issuer: 'Google', name: 'my-gmail-account', secret: 'SUPERSECRET2' },
    { id: '3', issuer: 'OpenAI', name: 'developer.api', secret: 'SUPERSECRET3' },
];

export function TotpProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let storedAccounts: Account[] = [];
    try {
      const item = window.localStorage.getItem('securepass-accounts');
      storedAccounts = item ? JSON.parse(item) : [];
       if (storedAccounts.length === 0) {
        storedAccounts = initialAccounts;
        window.localStorage.setItem('securepass-accounts', JSON.stringify(storedAccounts));
      }
    } catch (error) {
      console.error('Failed to parse accounts from localStorage', error);
      storedAccounts = initialAccounts;
    }
    setAccounts(storedAccounts);
  }, []);

  const generateAllCodes = useCallback((currentAccounts: Account[]) => {
    const newCodes: Record<string, string> = {};
    currentAccounts.forEach(acc => {
      newCodes[acc.id] = generateFakeTotp();
    });
    setCodes(newCodes);
  }, []);

  useEffect(() => {
    if (accounts.length > 0) {
      generateAllCodes(accounts);
    }
  }, [accounts, generateAllCodes]);
  
  useEffect(() => {
    const timer = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      const remaining = thirtySeconds - (epoch % thirtySeconds);
      setProgress((remaining / thirtySeconds) * 100);

      if (remaining === thirtySeconds) {
        generateAllCodes(accounts);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [accounts, generateAllCodes]);

  const addAccount = useCallback((accountData: Omit<Account, 'id'>) => {
    const newAccount: Account = { ...accountData, id: crypto.randomUUID() };
    setAccounts(prev => {
        const updatedAccounts = [...prev, newAccount];
        window.localStorage.setItem('securepass-accounts', JSON.stringify(updatedAccounts));
        return updatedAccounts;
    });
  }, []);

  const deleteAccount = useCallback((accountId: string) => {
    setAccounts(prev => {
        const updatedAccounts = prev.filter(acc => acc.id !== accountId);
        window.localStorage.setItem('securepass-accounts', JSON.stringify(updatedAccounts));
        return updatedAccounts;
    });
    setCodes(prev => {
      const newCodes = { ...prev };
      delete newCodes[accountId];
      return newCodes;
    });
  }, []);

  const getAccountCode = (accountId: string) => codes[accountId];

  const value = {
    accounts,
    addAccount,
    deleteAccount,
    getAccountCode,
    progress,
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
