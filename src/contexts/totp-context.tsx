"use client";

import type { Account, AccountCategory, VaultMetadata } from '@/lib/types';
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, doc, getDoc, setDoc, updateDoc, deleteField } from 'firebase/firestore';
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
import {
  accountIdentityKey,
  normalizeBase32Secret,
  normalizeTotpDigits,
  normalizeTotpPeriod,
} from '@/lib/utils';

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

interface TotpContextType {
  accounts: Account[];
  addAccount: (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>) => Promise<boolean>;
  updateAccount: (accountId: string, data: AccountUpdate) => Promise<void>;
  deleteAccount: (accountId: string) => void;
  getAccountCode: (accountId: string) => string | undefined;
  recordUsage: (accountId: string) => void;
  progress: Record<string, number>;
  isLoading: boolean;
  unlockVault: (password: string) => Promise<void>;
  isUnlocking: boolean;
  vaultError: string | null;
  isVaultLocked: boolean;
  lockVault: () => void;
}

type AccountUpdate = Omit<
  Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>,
  'accountName' | 'category' | 'notes'
> & {
  accountName?: string | null;
  category?: AccountCategory | null;
  notes?: string | null;
};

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
  const [dekUserId, setDekUserId] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [isVaultInitialized, setIsVaultInitialized] = useState<boolean | null>(null);
  const [isCheckingVault, setIsCheckingVault] = useState(true);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const vaultGeneration = React.useRef(0);
  const lastSteps = React.useRef<Record<string, number>>({});
  const previousUserId = React.useRef(user?.uid ?? null);
  // Server time minus device time, in ms. TOTP codes are rejected if the clock is wrong.
  const clockOffset = React.useRef(0);
  const [clockSynced, setClockSynced] = useState(0);

  useEffect(() => {
    const sync = async () => {
      try {
        const start = Date.now();
        const response = await fetch(`/?t=${start}`, { method: 'HEAD', cache: 'no-store' });
        const end = Date.now();
        const header = response.headers.get('date');
        if (!header) return;
        const age = Number(response.headers.get('age')) || 0;
        // The Date header is truncated to whole seconds, hence the extra 500ms.
        const offset = Date.parse(header) + age * 1000 + 500 - (start + end) / 2;
        const next = Math.abs(offset) > 2000 ? offset : 0;
        if (Number.isFinite(next)) {
          clockOffset.current = next;
          setClockSynced(count => count + 1);
        }
      } catch {
        // Offline: keep using the device clock.
      }
    };
    void sync();
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  const lockVault = useCallback(() => {
    vaultGeneration.current += 1;
    setDek(null);
    setDekUserId(null);
    setCodes({});
    setProgress({});
    setVaultError(null);
    setIsUnlocking(false);
    lastSteps.current = {};
  }, []);

  const accountsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, `users/${user.uid}/accounts`),
      orderBy('issuer', 'asc')
    );
  }, [user, firestore]);

  const { data: accounts, isLoading } = useCollection<Account>(accountsQuery);

  useEffect(() => {
    const currentUserId = user?.uid ?? null;
    if (previousUserId.current !== currentUserId) {
      previousUserId.current = currentUserId;
      lockVault();
      setIsVaultInitialized(null);
    }
  }, [user?.uid, lockVault]);

  useEffect(() => {
    let isCurrent = true;

    if (!user || !firestore) {
        setIsCheckingVault(false);
        setIsVaultInitialized(null);
        return () => {
          isCurrent = false;
        };
    }
    
    setIsCheckingVault(true);
    const vaultMetaRef = doc(firestore, `users/${user.uid}/vault`, 'metadata');
    getDoc(vaultMetaRef).then(snap => {
        if (isCurrent) setIsVaultInitialized(snap.exists());
    }).catch(err => {
        console.error("Error checking for vault", err);
        if (isCurrent) setIsVaultInitialized(null);
    }).finally(() => {
        if (isCurrent) setIsCheckingVault(false);
    });

    return () => {
      isCurrent = false;
    };
  }, [user, firestore]);
  
  const unlockVault = useCallback(async (password: string) => {
    if (!user || !firestore || isVaultInitialized === null) {
      setVaultError("Cannot unlock vault: user or vault status is unknown.");
      return;
    }
    
    const generation = vaultGeneration.current;
    const userId = user.uid;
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

        if (generation !== vaultGeneration.current) return;

        const vaultMetadata: VaultMetadata = {
            id: 'metadata',
            kekSalt: toBase64(kekSalt),
            dekIv: dekIv,
            wrappedDek: wrappedDek,
        };
        
        await setDocumentNonBlocking(vaultMetaRef, vaultMetadata, {});
        setDek(newDek);
        setDekUserId(userId);
        setIsVaultInitialized(true); // Vault is now initialized
      } else {
        // --- UNLOCK MODE ---
        const vaultMetaSnap = await getDoc(vaultMetaRef);
        if (!vaultMetaSnap.exists()) throw new Error("Vault metadata not found.");

        const vaultMetadata = vaultMetaSnap.data() as VaultMetadata;
        const kekSalt = fromBase64(vaultMetadata.kekSalt);
        const kek = await deriveKek(password, kekSalt);
        const unwrappedDek = await unwrapDek(vaultMetadata.wrappedDek, vaultMetadata.dekIv, kek);
        
        if (generation !== vaultGeneration.current) return;

        setDek(unwrappedDek);
        setDekUserId(userId);
      }
    } catch (e: any) {
      if (generation !== vaultGeneration.current) return;
      console.error("Vault unlock/create failed:", e);
      setVaultError(e.message || "Invalid password or corrupted data.");
    } finally {
      if (generation === vaultGeneration.current) {
        setIsUnlocking(false);
      }
    }
  }, [user, firestore, isVaultInitialized]);


  const generateAccountCode = useCallback(async (account: Account): Promise<string> => {
    const generation = vaultGeneration.current;
    if (!dek || dekUserId !== user?.uid || !account.encryptedSecret || !account.secretIv) {
      console.warn(`Account for ${account.issuer} is missing encrypted secret data.`);
      return 'Error';
    }

    const decryptedSecret = await decryptSecret(account.encryptedSecret, account.secretIv, dek);
    if (!decryptedSecret || generation !== vaultGeneration.current) return 'Error';

    try {
      const totp = new TOTP({
        issuer: account.issuer,
        label: account.accountName ? `${account.issuer}:${account.accountName}` : account.issuer,
        algorithm: account.algorithm || 'SHA1',
        digits: normalizeTotpDigits(account.digits),
        period: normalizeTotpPeriod(account.period),
        secret: normalizeBase32Secret(decryptedSecret),
      });
      return totp.generate({ timestamp: Date.now() + clockOffset.current });
    } catch (error) {
      console.error(`Could not generate a code for ${account.issuer}:`, error);
      return 'Error';
    }
  }, [dek, dekUserId, user?.uid]);

  const generateAllCodes = useCallback(async () => {
    if (!accounts || !dek) return;

    const generation = vaultGeneration.current;
    const entries = await Promise.all(accounts.map(async account => [
      account.id,
      await generateAccountCode(account),
    ] as const));
    if (generation === vaultGeneration.current) {
      setCodes(Object.fromEntries(entries));
    }
  }, [accounts, dek, generateAccountCode]);

  useEffect(() => {
    if (accounts && dek) {
      generateAllCodes();
    }
  }, [accounts, dek, generateAllCodes, clockSynced]);

  useEffect(() => {
    const updateTimers = () => {
      const now = Date.now() + clockOffset.current;
      const nextProgress: Record<string, number> = {};

      for (const account of accounts || []) {
        const periodMs = normalizeTotpPeriod(account.period) * 1000;
        const step = Math.floor(now / periodMs);
        const previousStep = lastSteps.current[account.id];
        nextProgress[account.id] = ((periodMs - (now % periodMs)) / periodMs) * 100;
        lastSteps.current[account.id] = step;

        if (dek && previousStep !== undefined && previousStep !== step) {
          const generation = vaultGeneration.current;
          void generateAccountCode(account).then(code => {
            if (generation === vaultGeneration.current) {
              setCodes(current => ({ ...current, [account.id]: code }));
            }
          });
        }
      }

      setProgress(nextProgress);
    };

    let boundaryTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleBoundaryUpdate = () => {
      if (!accounts?.length) return;

      const now = Date.now() + clockOffset.current;
      const delay = Math.min(...accounts.map(account => {
        const periodMs = normalizeTotpPeriod(account.period) * 1000;
        const remainder = now % periodMs;
        return remainder === 0 ? periodMs : periodMs - remainder;
      }));

      boundaryTimer = setTimeout(() => {
        updateTimers();
        scheduleBoundaryUpdate();
      }, delay);
    };

    updateTimers();
    scheduleBoundaryUpdate();
    const progressTimer = setInterval(updateTimers, 1000);
    return () => {
      clearInterval(progressTimer);
      if (boundaryTimer) clearTimeout(boundaryTimer);
    };
  }, [accounts, dek, generateAccountCode, clockSynced]);

  const addAccount = useCallback(
    async (accountData: { secret: string } & Partial<Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'>>): Promise<boolean> => {
      const issuer = accountData.issuer?.trim();
      const accountName = accountData.accountName?.trim() || undefined;
      const normalizedSecret = normalizeBase32Secret(accountData.secret);
      if (!user || !firestore || !dek || !issuer || !normalizedSecret) {
        throw new Error('Cannot add account: account details or vault access are missing.');
      };

      const identity = accountIdentityKey(issuer, accountName);
      const isDuplicate = accounts?.some(
        account => accountIdentityKey(account.issuer, account.accountName) === identity
      );
      if (isDuplicate) {
        return false;
      }
      
      const { encryptedSecret, iv } = await encryptSecret(
        normalizedSecret,
        dek
      );

      const accountsColRef = collection(firestore, `users/${user.uid}/accounts`);
      
      const newAccount: Omit<Account, 'id'> = {
        issuer,
        accountName,
        encryptedSecret: encryptedSecret,
        secretIv: iv,
        algorithm: accountData.algorithm || 'SHA1',
        digits: normalizeTotpDigits(accountData.digits),
        period: normalizeTotpPeriod(accountData.period),
        createdAt: new Date().toISOString(),
      };

      const docRef = doc(accountsColRef);
      const finalAccount = { ...newAccount, id: docRef.id };

      await setDoc(docRef, finalAccount);
      return true;
    },
    [user, firestore, dek, accounts]
  );
  
  const updateAccount = useCallback(
    async (accountId: string, data: AccountUpdate): Promise<void> => {
      if (!user || !firestore) {
        throw new Error('Cannot update account: user or database is unavailable.');
      }
      const docRef = doc(firestore, `users/${user.uid}/accounts`, accountId);
      const updateData = {
        ...data,
        ...(data.accountName === null ? { accountName: deleteField() } : {}),
        ...(data.category === null ? { category: deleteField() } : {}),
        ...(data.notes === null ? { notes: deleteField() } : {}),
      };
      await updateDoc(docRef, updateData);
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

  const isVaultLocked = !!user && (!dek || dekUserId !== user.uid);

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
    lockVault,
  }), [accounts, addAccount, updateAccount, deleteAccount, getAccountCode, recordUsage, progress, isLoading, unlockVault, isUnlocking, vaultError, isVaultLocked, lockVault]);
  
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
