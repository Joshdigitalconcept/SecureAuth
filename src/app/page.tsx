import { SecurePassApp } from '@/components/auth/secure-pass-app';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SecurePass | Your Accounts',
  description: 'Manage your two-factor authentication accounts.',
};

export default function Home() {
  return <SecurePassApp />;
}
