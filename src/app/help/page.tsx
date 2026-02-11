import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Download, Edit, HardDriveUpload, HelpCircle, QrCode, Trash2, UploadCloud } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'SecurePass | Help',
  description: 'Learn how to use SecurePass.',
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
                <AccordionItem value="item-1">
                  <AccordionTrigger>How do I add a new account?</AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>
                      You can add a new account in three ways by clicking the '+' icon in the header:
                    </p>
                    <ul className="list-disc space-y-2 pl-6">
                      <li>
                        <strong className="flex items-center gap-2"><QrCode/> Scan QR Code:</strong> Use your device's camera or screen sharing to scan the QR code provided by the service you're setting up 2FA for. This is the easiest method.
                      </li>
                      <li>
                        <strong className="flex items-center gap-2"><UploadCloud /> Import from Backup:</strong> Restore accounts from an encrypted backup file you previously exported from SecurePass. You will need the password you used during export.
                      </li>
                      <li>
                       <strong className="flex items-center gap-2"><HardDriveUpload /> Manual Entry:</strong> Manually enter the Issuer (e.g., "Google") and the secret key provided by the service.
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger>How do I back up my accounts?</AccordionTrigger>
                  <AccordionContent>
                    Click the <Download className="inline size-4" /> icon in the header to open the export dialog. You'll be prompted to create a strong password. This password encrypts your account data into a secure backup file (`.json`). Keep this password safe, as it is required to import your accounts later. You can save this file anywhere, like your computer or a cloud storage service.
                  </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-3">
                  <AccordionTrigger>Is my data secure?</AccordionTrigger>
                  <AccordionContent>
                    Yes. Your account secrets are stored securely in your private Firestore database, which only you can access after logging in. When you export a backup, the file is encrypted using strong, industry-standard encryption. The encryption key is derived from your password, meaning no one can access the contents of the backup file without it. We never store your backup password.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-4">
                  <AccordionTrigger>How do I edit or delete an account?</AccordionTrigger>
                  <AccordionContent>
                    On each account card, click the three-dots icon to open a menu.
                    <ul className="list-disc space-y-2 pl-6 mt-2">
                        <li>
                            <strong className="flex items-center gap-2"><Edit /> Edit:</strong> This allows you to change the account name (e.g., 'work-email@google.com') to help you better identify it.
                        </li>
                         <li>
                            <strong className="flex items-center gap-2"><Trash2 /> Delete:</strong> This will permanently remove the account from your list. This action cannot be undone.
                        </li>
                    </ul>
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
