export type AccountCategory = 'Work' | 'Finance' | 'Social' | 'Dev' | 'Gaming' | 'Other';

export type Account = {
  id: string;
  issuer: string;
  encryptedSecret: string;
  secretIv: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: 6 | 8;
  period: 30 | 60;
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
