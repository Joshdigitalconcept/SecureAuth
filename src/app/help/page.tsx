import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ArrowLeft,
  Download,
  HardDriveUpload,
  HelpCircle,
  KeyRound,
  QrCode,
  ShieldQuestion,
  Trash2,
  UploadCloud,
  AtSign,
  Users,
  Landmark,
  ShoppingCart,
  Github,
  Lock,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Secure Authenticator | Help',
  description: 'Learn how to use Secure Authenticator.',
};

export default function HelpPage() {
  return (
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
              Help Center
            </h1>
          </div>
        </div>
      </header>
      <main className="flex-1 px-4 py-8 sm:px-6">
        <div className="container mx-auto max-w-lg space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-0">
                  <AccordionTrigger>What is a Master Password?</AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      Your Master Password is the most important key to your
                      vault. It is different from your login password and
                      unlocks the client-side encrypted vault.
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong>Your secrets are encrypted before syncing.</strong>{' '}
                        The app encrypts account secrets in your browser before
                        storing them in Firestore.
                      </li>
                      <li>
                        <strong>Protect your device and browser.</strong> While
                        the vault is unlocked, the app can access decrypted
                        secrets. A compromised device, browser, deployment, or
                        app dependency could expose them.
                      </li>
                      <li>
                        <strong>If you forget it, your data is unrecoverable.</strong>{' '}
                        Because we don't know your Master Password, we cannot
                        help you recover it. This makes creating and saving an
                        encrypted backup essential.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-1">
                  <AccordionTrigger>How do I add a new account?</AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      You can add a new account by clicking the '+' icon in the
                      header. This opens a dialog with three options:
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong className="flex items-center gap-2">
                          <QrCode /> Scan QR Code:
                        </strong>{' '}
                        Use your device's camera or screen sharing to scan the QR
                        code provided by the service you're setting up 2FA for.
                        This is the easiest method.
                      </li>
                      <li>
                        <strong className="flex items-center gap-2">
                          <UploadCloud /> Import from Backup:
                        </strong>{' '}
                        Restore accounts from an encrypted backup file you
                        previously exported. You will need either the password or
                        the 24-word recovery phrase you created during export.
                      </li>
                      <li>
                        <strong className="flex items-center gap-2">
                          <HardDriveUpload /> Manual Entry:
                        </strong>{' '}
                        Manually enter the Issuer (e.g., "Google") and the
                        secret key provided by the service.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>
                    How do I back up and restore my accounts?
                  </AccordionTrigger>
                  <AccordionContent className="space-y-2">
                    <p>
                      Click the <Download className="inline size-4" /> icon in
                      the header to open the export dialog. You have three ways
                      to secure your backup file:
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong>Password Only:</strong> Encrypts the backup with
                        a password.
                      </li>
                      <li>
                        <strong>Recovery Phrase Only:</strong> Encrypts the
                        backup with a unique 24-word phrase.
                      </li>
                      <li>
                        <strong>Both (Recommended):</strong> Provides maximum
                        security, allowing you to restore with either your
                        password OR your recovery phrase.
                      </li>
                    </ul>
                    <p className="font-semibold">
                      It is critical to save your password and/or recovery
                      phrase in a safe place. If you lose them, your backup will
                      be unusable.
                    </p>
                    <p>
                      To restore, use the "Import from Backup" option in the
                      "Add Account" dialog and select your backup file.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3">
                  <AccordionTrigger>Is my data secure?</AccordionTrigger>
                  <AccordionContent>
                    Account secrets are encrypted in your browser before they
                    are stored in Firestore, and database rules restrict access
                    to the owning user. This protects stored data from access to
                    Firestore alone, but it does not protect against a
                    compromised browser, device, deployment, or app dependency
                    while the vault is unlocked. The app has not had an
                    independent security audit. Encrypted backups are also
                    available.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-4">
                  <AccordionTrigger>How do I delete an account?</AccordionTrigger>
                  <AccordionContent>
                    On the account detail page, click the{' '}
                    <strong className="inline-flex items-center gap-1">
                      <Trash2 className="inline-block size-4" /> Delete
                    </strong>{' '}
                    icon in the header. This will permanently remove the account
                    from your list. This action cannot be undone.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-5">
                  <AccordionTrigger>Why is 2FA so important?</AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      Passwords alone are no longer enough to protect your
                      important accounts. Data breaches happen frequently, and
                      your password could be exposed. Two-Factor Authentication
                      (2FA) provides a vital second layer of security.
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong>Breach Protection:</strong> Even if a hacker
                        steals your password, they can't access your account
                        without the code from your authenticator app.
                      </li>
                      <li>
                        <strong>Real-time Alerts:</strong> If you receive a 2FA
                        code unexpectedly, it's a warning that someone is trying
                        to access your account, giving you time to change your
                        password.
                      </li>
                      <li>
                        <strong>Peace of Mind:</strong> Knowing your most
                        important accounts are secured with 2FA allows you to
                        use the internet with greater confidence.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-6">
                  <AccordionTrigger>
                    Security Checklist: Where should I use 2FA?
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      You should enable 2FA on every service that supports it,
                      but it's especially critical for accounts that hold
                      sensitive information. Here’s a checklist of high-priority
                      accounts to secure:
                    </p>
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <AtSign className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">Email Accounts</h4>
                          <p className="text-sm text-muted-foreground">
                            Your email is the key to resetting all your other
                            passwords. (e.g., Gmail, Outlook, Yahoo)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Landmark className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">Financial Services</h4>
                          <p className="text-sm text-muted-foreground">
                            Protect your money and financial data. (e.g.,
                            Banking apps, PayPal, Coinbase)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Users className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">Social Media</h4>
                          <p className="text-sm text-muted-foreground">
                            Prevent takeovers of your social identity. (e.g.,
                            Facebook, X/Twitter, Instagram, LinkedIn)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <ShoppingCart className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">Online Shopping</h4>
                          <p className="text-sm text-muted-foreground">
                            Protect your stored payment information. (e.g.,
                            Amazon, eBay)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Github className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">
                            Work & Developer Tools
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            Secure your professional accounts and code. (e.g.,
                            GitHub, Slack, Microsoft 365)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Lock className="size-5 mt-1 shrink-0 text-primary" />
                        <div>
                          <h4 className="font-semibold">Password Managers</h4>
                          <p className="text-sm text-muted-foreground">
                            Add the final layer of security to the service that
                            holds all your other passwords.
                          </p>
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-7">
                  <AccordionTrigger>
                    Why are my authenticator codes being rejected?
                  </AccordionTrigger>
                  <AccordionContent className="space-y-2">
                    <p>
                      TOTP codes depend on the exact time. If codes stop working
                      on several services at once, enable automatic date and
                      time on your device and sync its clock.
                    </p>
                    <p>
                      If only one account is affected, check that you added the
                      right setup QR code or secret. QR codes include their TOTP
                      settings; manual entries default to SHA-1, 6 digits, and
                      30 seconds. Change those settings only when the service
                      specifies different values. Enter each code before it
                      expires.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
