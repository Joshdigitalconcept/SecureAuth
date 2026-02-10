"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTotp } from '@/contexts/totp-context';
import { QrCode, HardDriveUpload, Camera, UploadCloud } from 'lucide-react';
import React, { useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { decryptData } from '@/lib/crypto';
import type { Account } from '@/lib/types';
import { Label } from '../ui/label';


const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Issuer is required' }),
  secret: z
    .string()
    .min(1, { message: 'Secret key is required' })
    .refine(val => /^[A-Z2-7]+=*$/.test(val.toUpperCase()), {
      message: 'Secret must be a valid Base32 string',
    }),
});

function ImportTab({ setDialogOpen }: { setDialogOpen: (open: boolean) => void }) {
    const { addAccount } = useTotp();
    const { toast } = useToast();
    const [password, setPassword] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setFile(event.target.files[0]);
        }
    };

    const handleImport = async () => {
        if (!file || !password) {
            toast({
                variant: 'destructive',
                title: 'Missing file or password',
                description: 'Please select a backup file and enter the password.',
            });
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const encryptedJson = e.target?.result as string;
                const decryptedJson = await decryptData(password, encryptedJson);
                const importedAccounts: Omit<Account, 'id'>[] = JSON.parse(decryptedJson);

                let importedCount = 0;
                importedAccounts.forEach(account => {
                    addAccount(account);
                    importedCount++;
                });

                toast({
                    title: 'Import Successful',
                    description: `Imported ${importedCount} account(s).`,
                });
                setDialogOpen(false);
            } catch (error: any) {
                toast({
                    variant: 'destructive',
                    title: 'Import Failed',
                    description: error.message || 'Could not decrypt or parse the backup file. Check your password.',
                });
            }
        };
        reader.readAsText(file);
    };
    
    return (
        <div className="space-y-4 pt-4">
            <div>
                <Label htmlFor="import-file">Backup File</Label>
                <Input
                    id="import-file"
                    type="file"
                    accept=".json"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                />
            </div>
            <div>
                <Label htmlFor="import-password">Backup Password</Label>
                <Input
                    id="import-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password for the backup file"
                />
            </div>
            <Button onClick={handleImport} className="w-full">
                Import Accounts
            </Button>
        </div>
    )
}

export function AddAccountDialog({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const { addAccount } = useTotp();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      issuer: '',
      secret: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    addAccount(values);
    toast({
      title: "Account Added",
      description: `Successfully added ${values.issuer}.`,
    });
    setIsOpen(false);
    form.reset();
  }
  
  function handleSimulateScan() {
    const simulatedAccount = {
      issuer: 'SecurePass (Demo)',
      secret: 'JBSWY3DPEHPK3PXP', // Valid Base32 secret
    };
    addAccount(simulatedAccount);
     toast({
      title: "Demo Account Added",
      description: `Successfully added SecurePass (Demo).`,
    });
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Account</DialogTitle>
          <DialogDescription>
            Add an account by scanning a QR, importing a backup, or entering details manually.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="scan">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scan"><QrCode className="mr-2 size-4" /> Scan QR</TabsTrigger>
            <TabsTrigger value="import"><UploadCloud className="mr-2 size-4" /> Import</TabsTrigger>
            <TabsTrigger value="manual"><HardDriveUpload className="mr-2 size-4" /> Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="scan" className="p-1">
              <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border bg-muted/50 p-8 text-center">
                  <div className="rounded-full bg-background p-4">
                    <Camera className="size-12 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">
                    A real app would use the camera to scan a QR code.
                  </p>
                  <Button onClick={handleSimulateScan} className="bg-accent text-accent-foreground hover:bg-accent/90">
                    Add a Demo Account
                  </Button>
                  <p className="text-xs text-muted-foreground">Click to add a sample account for demonstration.</p>
              </div>
          </TabsContent>
          <TabsContent value="import">
            <ImportTab setDialogOpen={setIsOpen} />
          </TabsContent>
          <TabsContent value="manual">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="issuer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issuer (e.g., Google)</FormLabel>
                      <FormControl>
                        <Input placeholder="GitHub" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="secret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Secret Key</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="Paste your secret key" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">
                  Save Account
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
