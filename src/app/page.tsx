import { SecureAuthenticatorApp } from '@/components/auth/secure-authenticator-app';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secure Authenticator | Your Accounts',
  description: 'Manage your two-factor authentication accounts.',
};

export default function Home() {
  return <SecureAuthenticatorApp />;
}
