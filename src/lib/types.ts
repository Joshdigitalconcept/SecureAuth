export type AccountCategory = 'Work' | 'Finance' | 'Social' | 'Dev' | 'Gaming' | 'Other';

export type Account = {
  id: string;
  issuer: string;
  accountName?: string;
  encryptedSecret: string;
  secretIv: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: number;
  period: number;
  notes?: string;
  category?: AccountCategory;
  createdAt?: string; // ISO 8601 date string
  lastUsed?: string; // ISO 8601 date string
};

export type VaultMetadata = {
  id: string;
  kekSalt: string;
  dekIv: string;
  wrappedDek: string;
};
