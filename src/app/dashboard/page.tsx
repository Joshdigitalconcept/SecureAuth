import { TotpProvider } from '@/contexts/totp-context';
import { SecurityDashboard } from '@/components/dashboard/security-dashboard';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secure Authenticator | Dashboard',
  description: 'Review your account security health.',
};


export default function DashboardPage() {
    return (
        <TotpProvider>
            <div className="flex min-h-screen flex-col bg-background">
                 <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
                    <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
                        <div className="flex items-center gap-2">
                            <Button asChild variant="ghost" size="icon" aria-label="Go back">
                                <Link href="/">
                                    <ArrowLeft className="size-5" />
                                </Link>
                            </Button>
                            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                Security Dashboard
                            </h1>
                        </div>
                    </div>
                </header>
                 <main className="flex-1 px-4 py-8 sm:px-6">
                    <SecurityDashboard />
                </main>
            </div>
        </TotpProvider>
    );
}
