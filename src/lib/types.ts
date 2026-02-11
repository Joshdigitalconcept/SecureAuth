export type Account = {
  id: string;
  issuer: string;
  encryptedSecret: string;
  secretIv: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: 6 | 8;
  period: 30 | 60;
};

export type VaultMetadata = {
  id: string;
  kekSalt: string;
  dekIv: string;
  wrappedDek: string;
};
