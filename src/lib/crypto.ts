'use client';

// Helper to convert Uint8Array to Base64 string
function toBase64(buffer: Uint8Array): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// Helper to convert Base64 string to Uint8Array
function fromBase64(base64String: string): Uint8Array {
    const binaryString = atob(base64String);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

// Function to derive a key from a password using PBKDF2
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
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
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

// Function to encrypt data
export async function encryptData(password: string, data: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();
  const encodedData = enc.encode(data);

  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    encodedData
  );
  
  return JSON.stringify({ 
    salt: toBase64(salt), 
    iv: toBase64(iv), 
    ciphertext: toBase64(new Uint8Array(ciphertext)) 
  });
}

// Function to decrypt data
export async function decryptData(password: string, encryptedJson: string): Promise<string> {
  const { salt, iv, ciphertext } = JSON.parse(encryptedJson);

  const saltBuffer = fromBase64(salt);
  const ivBuffer = fromBase64(iv);
  const ciphertextBuffer = fromBase64(ciphertext);

  if (ciphertextBuffer.length === 0) {
       throw new Error('Import failed: backup file seems to be corrupted or empty.');
  }

  const key = await deriveKey(password, saltBuffer);

  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBuffer,
      },
      key,
      ciphertextBuffer
    );

    const dec = new TextDecoder();
    return dec.decode(decrypted);
  } catch (e) {
    console.error("Decryption failed", e);
    throw new Error('Decryption failed. Please check your password and try again.');
  }
}
