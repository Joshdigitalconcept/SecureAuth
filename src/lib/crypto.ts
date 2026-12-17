'use client';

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
    const binaryString = atob(base64String);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}
// --- End of Utility Functions ---

// --- Start of Crypto Core Functions ---
const KDF_ITERATIONS = 310000;

async function deriveKeyFromSecret(secret: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const passwordBuffer = enc.encode(secret);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: KDF_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['wrapKey', 'unwrapKey']
  );
}

async function wrapDataKey(dataKey: CryptoKey, masterKey: CryptoKey) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrappedKey = await crypto.subtle.wrapKey(
        'raw',
        dataKey,
        masterKey,
        { name: 'AES-GCM', iv: iv }
    );
    return { iv, wrappedKey };
}

async function unwrapDataKey(wrappedKey: Uint8Array, iv: Uint8Array, masterKey: CryptoKey): Promise<CryptoKey> {
    return crypto.subtle.unwrapKey(
        'raw',
        wrappedKey,
        masterKey,
        { name: 'AES-GCM', iv: iv },
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
}

async function encryptPayload(payload: string, dataKey: CryptoKey) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const encodedData = enc.encode(payload);
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dataKey, encodedData);
    return { iv, ciphertext };
}

async function decryptPayload(ciphertext: Uint8Array, iv: Uint8Array, dataKey: CryptoKey): Promise<string> {
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, dataKey, ciphertext);
    const dec = new TextDecoder();
    return dec.decode(decrypted);
}
// --- End of Crypto Core Functions ---

// --- Start of Public API ---

export interface WrappedDataKey {
    salt: string;
    iv: string;
    key: string;
}

export interface BackupHeader {
    version: number;
    createdAt: string;
    kdf: 'PBKDF2-HMAC-SHA256';
    kdfIterations: number;
    payloadCipher: 'AES-256-GCM';
    payloadIv: string;
    wrappedDataKeyPassword?: WrappedDataKey;
    wrappedDataKeyPhrase?: WrappedDataKey;
}

export interface BackupFile {
    header: BackupHeader;
    ciphertext: string;
}

export async function createEncryptedBackup({
    payload,
    method,
    password,
    recoveryPhrase
}: {
    payload: string;
    method: 'password' | 'phrase' | 'both';
    password?: string;
    recoveryPhrase?: string;
}): Promise<string> {
    if ((method === 'password' || method === 'both') && !password) {
        throw new Error('Password is required for the selected export method.');
    }
    if ((method === 'phrase' || method === 'both') && !recoveryPhrase) {
        throw new Error('Recovery phrase is required for the selected export method.');
    }

    const dataKey = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );

    const { iv: payloadIv, ciphertext } = await encryptPayload(payload, dataKey);

    const header: BackupHeader = {
        version: 1,
        createdAt: new Date().toISOString(),
        kdf: 'PBKDF2-HMAC-SHA256',
        kdfIterations: KDF_ITERATIONS,
        payloadCipher: 'AES-256-GCM',
        payloadIv: toBase64(payloadIv),
    };

    if (method === 'password' || method === 'both') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const passwordDerivedKey = await deriveKeyFromSecret(password!, salt);
        const { iv, wrappedKey } = await wrapDataKey(dataKey, passwordDerivedKey);
        header.wrappedDataKeyPassword = {
            salt: toBase64(salt),
            iv: toBase64(iv),
            key: toBase64(wrappedKey)
        };
    }

    if (method === 'phrase' || method === 'both') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const phraseDerivedKey = await deriveKeyFromSecret(recoveryPhrase!, salt);
        const { iv, wrappedKey } = await wrapDataKey(dataKey, phraseDerivedKey);
        header.wrappedDataKeyPhrase = {
            salt: toBase64(salt),
            iv: toBase64(iv),
            key: toBase64(wrappedKey)
        };
    }
    
    const backupFile: BackupFile = {
        header,
        ciphertext: toBase64(ciphertext)
    };
    
    return JSON.stringify(backupFile, null, 2);
}

export async function decryptEncryptedBackup({
    backupFileJson,
    unlockMethod,
    secret,
}: {
    backupFileJson: string;
    unlockMethod: 'password' | 'phrase';
    secret: string;
}): Promise<string> {
    const backupFile: BackupFile = JSON.parse(backupFileJson);
    const { header, ciphertext } = backupFile;

    if (!header || !ciphertext) {
        throw new Error("Invalid backup file format.");
    }
    
    let wrappedDataKey: WrappedDataKey | undefined;
    if (unlockMethod === 'password') {
        wrappedDataKey = header.wrappedDataKeyPassword;
    } else {
        wrappedDataKey = header.wrappedDataKeyPhrase;
    }

    if (!wrappedDataKey) {
        throw new Error(`This backup cannot be unlocked with a ${unlockMethod}.`);
    }

    try {
        const masterKey = await deriveKeyFromSecret(secret, fromBase64(wrappedDataKey.salt));
        
        const dataKey = await unwrapDataKey(
            fromBase64(wrappedDataKey.key),
            fromBase64(wrappedDataKey.iv),
            masterKey
        );

        const payload = await decryptPayload(
            fromBase64(ciphertext),
            fromBase64(header.payloadIv),
            dataKey
        );

        return payload;
    } catch(e) {
        console.error("Decryption failed:", e);
        // Generic error to prevent revealing details about why it failed.
        throw new Error("Decryption failed. Invalid password or recovery phrase.");
    }
}
