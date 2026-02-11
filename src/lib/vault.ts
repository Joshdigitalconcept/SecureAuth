'use client';

// Utility to convert ArrayBuffer to Base64
function toBase64(buffer: ArrayBuffer): string {
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(buffer))));
}

// Utility to convert Base64 to Uint8Array
function fromBase64(base64String: string): Uint8Array {
    if (!base64String) {
        return new Uint8Array(0);
    }
    try {
        const binaryString = atob(base64String);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    } catch (e) {
        // If atob fails, it means the string is not valid Base64. This can happen with
        // old, unencrypted data. Return an empty array, which causes the subsequent
        // crypto operation to fail predictably.
        return new Uint8Array(0);
    }
}

const KDF_ITERATIONS = 310000;

/**
 * Derives a master encryption key from a user's password and a salt.
 * The salt should be unique and deterministic per user (e.g., user UID).
 */
export async function deriveMasterKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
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
    true, // The key is extractable, but we won't extract it.
    ['encrypt', 'decrypt'] // Permissions for the derived key
  );
}

/**
 * Encrypts a plaintext secret using the master key.
 */
export async function encryptSecret(secret: string, masterKey: CryptoKey): Promise<{ iv: string; encryptedSecret: string }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();
    const encodedSecret = enc.encode(secret);
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, masterKey, encodedSecret);

    return {
        iv: toBase64(iv),
        encryptedSecret: toBase64(ciphertext)
    };
}

/**
 * Decrypts an encrypted secret using the master key. Returns null on failure.
 */
export async function decryptSecret(encryptedSecret: string, iv: string, masterKey: CryptoKey): Promise<string | null> {
    try {
        const decrypted = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: fromBase64(iv || '') },
            masterKey,
            fromBase64(encryptedSecret || '')
        );
        const dec = new TextDecoder();
        return dec.decode(decrypted);
    } catch (e) {
        console.error("Decryption failed:", e);
        return null;
    }
}
