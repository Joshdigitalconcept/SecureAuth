'use client';

// Helper to convert Uint8Array to hex string
function toHex(buffer: Uint8Array): string {
    return Array.from(buffer)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

// Helper to convert hex string to Uint8Array
function fromHex(hexString: string): Uint8Array {
    const bytes = new Uint8Array(hexString.length / 2);
    for (let i = 0; i < hexString.length; i += 2) {
        bytes[i / 2] = parseInt(hexString.substring(i, i + 2), 16);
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
  
  const saltHex = toHex(salt);
  const ivHex = toHex(iv);
  const ciphertextHex = toHex(new Uint8Array(ciphertext));

  return JSON.stringify({ salt: saltHex, iv: ivHex, ciphertext: ciphertextHex });
}

// Function to decrypt data
export async function decryptData(password: string, encryptedJson: string): Promise<string> {
  const { salt: saltHex, iv: ivHex, ciphertext: ciphertextHex } = JSON.parse(encryptedJson);

  const salt = fromHex(saltHex);
  const iv = fromHex(ivHex);
  const ciphertext = fromHex(ciphertextHex);

  const key = await deriveKey(password, salt);

  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      ciphertext
    );

    const dec = new TextDecoder();
    return dec.decode(decrypted);
  } catch (e) {
    console.error("Decryption failed", e);
    throw new Error('Decryption failed. Please check your password and try again.');
  }
}
