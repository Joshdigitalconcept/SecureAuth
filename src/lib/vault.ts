'use client';

// --- Start of Utility Functions ---
function toBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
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
        // Return empty array if the string is not valid base64
        return new Uint8Array(0);
    }
}
// --- End of Utility Functions ---


const KDF_ITERATIONS = 310000;

/**
 * Derives a Key Encryption Key (KEK) from a user's password and a salt.
 * This key is used to wrap/unwrap the Data Encryption Key (DEK).
 */
export async function deriveKek(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const passwordBuffer = enc.encode(password);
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

/**
 * Generates a new random Data Encryption Key (DEK).
 * This key is used to encrypt/decrypt the actual secrets.
 */
export async function generateDek(): Promise<CryptoKey> {
    return crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts (wraps) a DEK using the KEK.
 */
export async function wrapDek(dek: CryptoKey, kek: CryptoKey): Promise<{ iv: string; wrappedDek: string }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrappedKeyBuffer = await crypto.subtle.wrapKey(
        'raw',
        dek,
        kek,
        { name: 'AES-GCM', iv }
    );
    return {
        iv: toBase64(iv),
        wrappedDek: toBase64(wrappedKeyBuffer)
    };
}

/**
 * Decrypts (unwraps) a DEK using the KEK.
 */
export async function unwrapDek(wrappedDek: string, iv: string, kek: CryptoKey): Promise<CryptoKey> {
    const ivBytes = fromBase64(iv);
    const wrappedDekBytes = fromBase64(wrappedDek);

    // Defensive check: A valid GCM IV is 12 bytes. An empty DEK is also invalid.
    if (ivBytes.length !== 12 || wrappedDekBytes.length === 0) {
        // Throwing a specific error helps differentiate from a failed decryption due to wrong password.
        throw new Error("Corrupted vault data: Invalid IV or wrapped key format.");
    }
    
    return crypto.subtle.unwrapKey(
        'raw',
        wrappedDekBytes,
        kek,
        { name: 'AES-GCM', iv: ivBytes },
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts a plaintext secret using the Data Encryption Key (DEK).
 */
export async function encryptSecret(secret: string, dek: CryptoKey): Promise<{ iv: string; encryptedSecret: string }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const encodedSecret = enc.encode(secret);
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, encodedSecret);

    return {
        iv: toBase64(iv),
        encryptedSecret: toBase64(ciphertext)
    };
}

/**
 * Decrypts an encrypted secret using the Data Encryption Key (DEK). Returns null on failure.
 */
export async function decryptSecret(encryptedSecret: string, iv: string, dek: CryptoKey): Promise<string | null> {
    try {
        const ivBytes = fromBase64(iv);
        const secretBytes = fromBase64(encryptedSecret);

        // A GCM IV must be 12 bytes. Ciphertext for GCM includes a 16-byte auth tag,
        // so it cannot be empty. These checks prevent crashes on old/corrupted data.
        if (ivBytes.length !== 12 || secretBytes.length < 16) {
            console.error("Invalid IV or encrypted secret format for decryption. Skipping.");
            return null;
        }

        const decrypted = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: ivBytes },
            dek,
            secretBytes
        );
        const dec = new TextDecoder();
        return dec.decode(decrypted);
    } catch (e) {
        // This catch is a fallback for any other unexpected crypto errors.
        console.error("Decryption failed:", e);
        return null;
    }
}
