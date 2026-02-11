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
import { VaultUnlock } from '@/components/auth/vault-unlock';
import { deriveMasterKey, encryptSecret, decryptSecret } from '@/lib/vault';
import { Skeleton } from '@/components/ui/skeleton';

const thirtySeconds = 30;

interface TotpContextType {
  accounts: Account[];
  addAccount: (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>) => void;
  updateAccount: (accountId: string, data: Partial<Account>) => void;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  progress: number;
  isLoading: boolean;
  unlockVault: (password: string) => Promise<void>;
  isUnlocking: boolean;
  vaultError: string | null;
  isVaultLocked: boolean;
}

const TotpContext = createContext<TotpContextType | undefined>(undefined);


// A simple loading screen for the vault check
function VaultLoadingScreen() {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="w-full max-w-md space-y-4 p-4">
          <Skeleton className="mx-auto h-28 w-28 rounded-full" />
          <Skeleton className="h-10 w-3/4 mx-auto" />
          <Skeleton className="h-6 w-full mx-auto" />
           <div className="space-y-4 pt-10">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-10 w-full" />
           </div>
        </div>
      </div>
    );
}

export function TotpProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const firestore = useFirestore();

  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);

  const accountsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, `users/${user.uid}/accounts`),
      orderBy('issuer', 'asc')
    );
  }, [user, firestore]);

  const { data: accounts, isLoading } = useCollection<Account>(accountsQuery);
  
  const unlockVault = useCallback(async (password: string) => {
    if (!user) {
      setVaultError("User not authenticated.");
      return;
    }
    
    setIsUnlocking(true);
    setVaultError(null);

    try {
      const salt = new TextEncoder().encode(user.uid);
      const derivedKey = await deriveMasterKey(password, salt);
      
      const firstEncryptedAccount = accounts?.find(acc => acc.encryptedSecret && acc.secretIv);

      if (firstEncryptedAccount) {
          // This will throw if the password is wrong, which is the desired behavior
          // to validate the password. The catch block will handle the error.
          await decryptSecret(firstEncryptedAccount.encryptedSecret, firstEncryptedAccount.secretIv, derivedKey);
      }

      setMasterKey(derivedKey);
    } catch (e) {
      console.error("Vault unlock failed:", e);
      setVaultError("Invalid password or corrupted data.");
    } finally {
      setIsUnlocking(false);
    }
  }, [user, accounts]);


  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState(0);

  const generateAllCodes = useCallback(async () => {
    if (!accounts || !masterKey) return;
    
    const newCodes: Record<string, string> = {};
    for (const acc of accounts) {
        // Only try to decrypt accounts that have encrypted data.
        if (acc.encryptedSecret && acc.secretIv) {
            try {
                const decryptedSecret = await decryptSecret(acc.encryptedSecret, acc.secretIv, masterKey);
                const totp = new TOTP({
                    issuer: acc.issuer,
                    label: acc.issuer,
                    algorithm: acc.algorithm || 'SHA1',
                    digits: acc.digits || 6,
                    period: acc.period || 30,
                    secret: decryptedSecret,
                });
                newCodes[acc.id] = totp.generate();
            } catch (e) {
                console.error(`Failed to generate code for ${acc.issuer}:`, e);
                newCodes[acc.id] = 'Error';
                // Don't re-lock the vault. This indicates a corrupted account,
                // not necessarily a wrong password if unlockVault succeeded.
            }
        } else {
             // This is an old, unencrypted account. Mark it as an error.
             console.warn(`Account for ${acc.issuer} is not encrypted. Please re-add it.`);
             newCodes[acc.id] = 'Error';
        }
    }
    setCodes(newCodes);
  }, [accounts, masterKey]);

  useEffect(() => {
    if (accounts && masterKey) {
      generateAllCodes();
    }
  }, [accounts, masterKey, generateAllCodes]);

  useEffect(() => {
    const timer = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      const currentPeriod = accounts?.[0]?.period || thirtySeconds;
      const remaining = currentPeriod - (epoch % currentPeriod);
      setProgress((remaining / currentPeriod) * 100);

      if (remaining === currentPeriod && masterKey) {
          generateAllCodes();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [accounts, generateAllCodes, masterKey]);

  const addAccount = useCallback(
    async (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>) => {
      if (!user || !firestore || !masterKey || !accountData.issuer || !accountData.secret) {
        console.error("Cannot add account, missing required data or keys.");
        return;
      };

      const isDuplicate = accounts?.some(acc => acc.issuer === accountData.issuer);
      if (isDuplicate) {
        console.warn(`An account with the issuer "${accountData.issuer}" already exists. Skipping add.`);
        return;
      }
      
      const { encryptedSecret, iv } = await encryptSecret(accountData.secret, masterKey);

      const accountsColRef = collection(firestore, `users/${user.uid}/accounts`);
      
      const newAccount: Omit<Account, 'id'> = {
        issuer: accountData.issuer,
        encryptedSecret: encryptedSecret,
        secretIv: iv,
        algorithm: accountData.algorithm || 'SHA1',
        digits: (accountData.digits === 6 || accountData.digits === 8) ? accountData.digits : 6,
        period: (accountData.period === 30 || accountData.period === 60) ? accountData.period : 30,
      };

      const docRef = doc(accountsColRef);
      const finalAccount = { ...newAccount, id: docRef.id };

      setDocumentNonBlocking(docRef, finalAccount, {});
    },
    [user, firestore, masterKey, accounts]
  );
  
  const updateAccount = useCallback(
    (accountId: string, data: Partial<Omit<Account, 'secretIv' | 'encryptedSecret'>>) => {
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

  const isVaultLocked = !!user && !masterKey;

  const value = useMemo(() => ({
    accounts: accounts || [],
    addAccount,
    updateAccount,
    deleteAccount,
    getAccountCode,
    progress,
    isLoading,
    unlockVault,
    isUnlocking,
    vaultError,
    isVaultLocked,
  }), [accounts, addAccount, updateAccount, deleteAccount, getAccountCode, progress, isLoading, unlockVault, isUnlocking, vaultError, isVaultLocked]);

  if (isVaultLocked) {
      if (isLoading) {
          return <VaultLoadingScreen />; 
      }
      
      const isCreateMode = accounts?.length === 0;

      return (
          <TotpContext.Provider value={value}>
              <VaultUnlock isCreateMode={isCreateMode} />
          </TotpContext.Provider>
      );
  }

  return <TotpContext.Provider value={value}>{children}</TotpContext.Provider>;
}

export function useTotp() {
  const context = useContext(TotpContext);
  if (context === undefined) {
    throw new Error('useTotp must be used within a TotpProvider');
  }
  return context;
}
