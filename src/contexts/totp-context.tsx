"use client";

import type { Account, VaultMetadata } from '@/lib/types';
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, doc, getDoc } from 'firebase/firestore';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase/non-blocking-updates';
import { TOTP } from 'otpauth';
import { VaultUnlock } from '@/components/auth/vault-unlock';
import { 
    deriveKek, 
    generateDek, 
    wrapDek, 
    unwrapDek, 
    encryptSecret, 
    decryptSecret 
} from '@/lib/vault';
import { Skeleton } from '@/components/ui/skeleton';
import { normalizeBase32Secret } from '@/lib/utils';

// --- Start of Utility Functions ---
function toBase64(buffer: ArrayBuffer | Uint8Array): string {
    let binary = '';
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function fromBase64(base64String: string): Uint8Array {
    if (!base64String) return new Uint8Array(0);
    try {
        const binaryString = atob(base64String);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    } catch (e) {
        return new Uint8Array(0);
    }
}
// --- End of Utility Functions ---

const thirtySeconds = 30;

interface TotpContextType {
  accounts: Account[];
  addAccount: (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>) => void;
  updateAccount: (accountId: string, data: Partial<Account>) => void;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  recordUsage: (accountId: string) => void;
  progress: Record<string, number>;
  isLoading: boolean;
  unlockVault: (password: string) => Promise<void>;
  isUnlocking: boolean;
  vaultError: string | null;
  isVaultLocked: boolean;
}

const TotpContext = createContext<TotpContextType | undefined>(undefined);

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

  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [isVaultInitialized, setIsVaultInitialized] = useState<boolean | null>(null);
  const [isCheckingVault, setIsCheckingVault] = useState(true);

  const accountsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, `users/${user.uid}/accounts`),
      orderBy('issuer', 'asc')
    );
  }, [user, firestore]);

  const { data: accounts, isLoading } = useCollection<Account>(accountsQuery);

  useEffect(() => {
    if (!user || !firestore) {
        setIsCheckingVault(false);
        setIsVaultInitialized(null);
        return;
    }
    
    setIsCheckingVault(true);
    const vaultMetaRef = doc(firestore, `users/${user.uid}/vault`, 'metadata');
    getDoc(vaultMetaRef).then(snap => {
        setIsVaultInitialized(snap.exists());
    }).catch(err => {
        console.error("Error checking for vault", err);
        setIsVaultInitialized(null);
    }).finally(() => {
        setIsCheckingVault(false);
    });
  }, [user, firestore]);
  
  const unlockVault = useCallback(async (password: string) => {
    if (!user || !firestore || isVaultInitialized === null) {
      setVaultError("Cannot unlock vault: user or vault status is unknown.");
      return;
    }
    
    setIsUnlocking(true);
    setVaultError(null);
    
    const vaultMetaRef = doc(firestore, `users/${user.uid}/vault`, 'metadata');

    try {
      if (isVaultInitialized === false) {
        // --- CREATE MODE ---
        const kekSalt = crypto.getRandomValues(new Uint8Array(16));
        const kek = await deriveKek(password, kekSalt);
        const newDek = await generateDek();
        const { iv: dekIv, wrappedDek } = await wrapDek(newDek, kek);

        const vaultMetadata: VaultMetadata = {
            id: 'metadata',
            kekSalt: toBase64(kekSalt),
            dekIv: dekIv,
            wrappedDek: wrappedDek,
        };
        
        await setDocumentNonBlocking(vaultMetaRef, vaultMetadata, {});
        setDek(newDek);
        setIsVaultInitialized(true); // Vault is now initialized
      } else {
        // --- UNLOCK MODE ---
        const vaultMetaSnap = await getDoc(vaultMetaRef);
        if (!vaultMetaSnap.exists()) throw new Error("Vault metadata not found.");

        const vaultMetadata = vaultMetaSnap.data() as VaultMetadata;
        const kekSalt = fromBase64(vaultMetadata.kekSalt);
        const kek = await deriveKek(password, kekSalt);
        const unwrappedDek = await unwrapDek(vaultMetadata.wrappedDek, vaultMetadata.dekIv, kek);
        
        setDek(unwrappedDek);
      }
    } catch (e: any) {
      console.error("Vault unlock/create failed:", e);
      setVaultError(e.message || "Invalid password or corrupted data.");
    } finally {
      setIsUnlocking(false);
    }
  }, [user, firestore, isVaultInitialized]);


  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});

  const generateAccountCode = useCallback(async (account: Account): Promise<string> => {
    if (!dek || !account.encryptedSecret || !account.secretIv) {
      console.warn(`Account for ${account.issuer} is missing encrypted secret data.`);
      return 'Error';
    }

    const decryptedSecret = await decryptSecret(account.encryptedSecret, account.secretIv, dek);
    if (!decryptedSecret) return 'Error';

    try {
      const totp = new TOTP({
        issuer: account.issuer,
        label: account.issuer,
        algorithm: account.algorithm || 'SHA1',
        digits: account.digits || 6,
        period: account.period || thirtySeconds,
        secret: normalizeBase32Secret(decryptedSecret),
      });
      return totp.generate();
    } catch (error) {
      console.error(`Could not generate a code for ${account.issuer}:`, error);
      return 'Error';
    }
  }, [dek]);

  const generateAllCodes = useCallback(async () => {
    if (!accounts || !dek) return;

    const entries = await Promise.all(accounts.map(async account => [
      account.id,
      await generateAccountCode(account),
    ] as const));
    setCodes(Object.fromEntries(entries));
  }, [accounts, dek, generateAccountCode]);

  useEffect(() => {
    if (accounts && dek) {
      generateAllCodes();
    }
  }, [accounts, dek, generateAllCodes]);

  const lastSteps = React.useRef<Record<string, number>>({});

  useEffect(() => {
    const updateTimers = () => {
      const epoch = Math.floor(Date.now() / 1000);
      const nextProgress: Record<string, number> = {};

      for (const account of accounts || []) {
        const period = account.period || thirtySeconds;
        const step = Math.floor(epoch / period);
        const previousStep = lastSteps.current[account.id];
        nextProgress[account.id] = ((period - (epoch % period)) / period) * 100;
        lastSteps.current[account.id] = step;

        if (dek && previousStep !== undefined && previousStep !== step) {
          void generateAccountCode(account).then(code => {
            setCodes(current => ({ ...current, [account.id]: code }));
          });
        }
      }

      setProgress(nextProgress);
    };

    updateTimers();
    const timer = setInterval(updateTimers, 1000);
    return () => clearInterval(timer);
  }, [accounts, dek, generateAccountCode]);

  const addAccount = useCallback(
    async (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>) => {
      if (!user || !firestore || !dek || !accountData.issuer || !accountData.secret) {
        console.error("Cannot add account, missing required data or keys.");
        return;
      };

      const isDuplicate = accounts?.some(acc => acc.issuer === accountData.issuer);
      if (isDuplicate) {
        console.warn(`An account with the issuer "${accountData.issuer}" already exists. Skipping add.`);
        return;
      }
      
      const { encryptedSecret, iv } = await encryptSecret(
        normalizeBase32Secret(accountData.secret),
        dek
      );

      const accountsColRef = collection(firestore, `users/${user.uid}/accounts`);
      
      const newAccount: Omit<Account, 'id'> = {
        issuer: accountData.issuer,
        encryptedSecret: encryptedSecret,
        secretIv: iv,
        algorithm: accountData.algorithm || 'SHA1',
        digits: (accountData.digits === 6 || accountData.digits === 8) ? accountData.digits : 6,
        period: (accountData.period === 30 || accountData.period === 60) ? accountData.period : 30,
        createdAt: new Date().toISOString(),
      };

      const docRef = doc(accountsColRef);
      const finalAccount = { ...newAccount, id: docRef.id };

      setDocumentNonBlocking(docRef, finalAccount, {});
    },
    [user, firestore, dek, accounts]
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

  const recordUsage = useCallback(
    (accountId: string) => {
      if (!user || !firestore) return;
      const docRef = doc(firestore, `users/${user.uid}/accounts`, accountId);
      updateDocumentNonBlocking(docRef, { lastUsed: new Date().toISOString() });
    },
    [user, firestore]
  );

  const getAccountCode = useCallback((accountId: string) => codes[accountId], [codes]);

  const isVaultLocked = !!user && !dek;

  const value = useMemo(() => ({
    accounts: accounts || [],
    addAccount,
    updateAccount,
    deleteAccount,
    getAccountCode,
    recordUsage,
    progress,
    isLoading,
    unlockVault,
    isUnlocking,
    vaultError,
    isVaultLocked,
  }), [accounts, addAccount, updateAccount, deleteAccount, getAccountCode, recordUsage, progress, isLoading, unlockVault, isUnlocking, vaultError, isVaultLocked]);
  
  if (isVaultLocked) {
      if (isLoading || isCheckingVault) {
          return <VaultLoadingScreen />; 
      }
      
      const isCreateMode = isVaultInitialized === false;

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
