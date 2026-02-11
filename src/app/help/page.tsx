import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Download, HardDriveUpload, HelpCircle, KeyRound, QrCode, ShieldQuestion, Trash2, UploadCloud } from 'lucide-react';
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
                      Your Master Password is the most important key to your vault. It is different from your login password and provides a critical layer of security known as **zero-knowledge encryption**.
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong>It encrypts your data on your device.</strong> Before your account secrets are ever sent to the cloud, they are encrypted locally using a key derived from your Master Password.
                      </li>
                      <li>
                        <strong>We can never see your secrets.</strong> Because the encryption happens on your device, we only ever store encrypted, unreadable data. This means no one—not even us—can access your sensitive information.
                      </li>
                       <li>
                        <strong>If you forget it, your data is unrecoverable.</strong> Because we don't know your Master Password, we cannot help you recover it. This makes creating and saving an encrypted backup essential.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-1">
                  <AccordionTrigger>How do I add a new account?</AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      You can add a new account by clicking the '+' icon in the header. This opens a dialog with three options:
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong className="flex items-center gap-2"><QrCode/> Scan QR Code:</strong> Use your device's camera or screen sharing to scan the QR code provided by the service you're setting up 2FA for. This is the easiest method.
                      </li>
                      <li>
                        <strong className="flex items-center gap-2"><UploadCloud /> Import from Backup:</strong> Restore accounts from an encrypted backup file you previously exported. You will need either the password or the 24-word recovery phrase you created during export.
                      </li>
                      <li>
                       <strong className="flex items-center gap-2"><HardDriveUpload /> Manual Entry:</strong> Manually enter the Issuer (e.g., "Google") and the secret key provided by the service.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>How do I back up and restore my accounts?</AccordionTrigger>
                  <AccordionContent className="space-y-2">
                     <p>
                      Click the <Download className="inline size-4" /> icon in the header to open the export dialog. You have three ways to secure your backup file:
                    </p>
                     <ul className="list-disc space-y-2 pl-6">
                        <li><strong>Password Only:</strong> Encrypts the backup with a password.</li>
                        <li><strong>Recovery Phrase Only:</strong> Encrypts the backup with a unique 24-word phrase.</li>
                        <li><strong>Both (Recommended):</strong> Provides maximum security, allowing you to restore with either your password OR your recovery phrase.</li>
                    </ul>
                    <p className="font-semibold">
                      It is critical to save your password and/or recovery phrase in a safe place. If you lose them, your backup will be unusable.
                    </p>
                    <p>
                        To restore, use the "Import from Backup" option in the "Add Account" dialog and select your backup file.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-3">
                  <AccordionTrigger>Is my data secure?</AccordionTrigger>
                  <AccordionContent>
                    Yes. We use a **zero-knowledge** security model. Your sensitive account secrets are encrypted on your device using your **Master Password** *before* they are stored in Firestore. This means we only ever store encrypted gibberish, and we have no way to access your secrets. When you export a backup, that file is also protected by strong, industry-standard encryption.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-4">
                  <AccordionTrigger>How do I delete an account?</AccordionTrigger>
                  <AccordionContent>
                    On each account card, click the three-dots icon to open a menu, then select <strong className="inline-flex items-center gap-1"><Trash2 className="inline-block size-4" /> Delete</strong>. This will permanently remove the account from your list. This action cannot be undone.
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
