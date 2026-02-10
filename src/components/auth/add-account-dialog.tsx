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
import { Label } from '@/components/ui/label';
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
import { QrCode, HardDriveUpload, Camera } from 'lucide-react';
import React, { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Issuer is required' }),
  accountName: z.string().min(1, { message: 'Account name is required' }),
  secret: z
    .string()
    .min(1, { message: 'Secret key is required' })
    .refine(val => /^[A-Z2-7]+=*$/.test(val.toUpperCase()), {
      message: 'Secret must be a valid Base32 string',
    }),
});

export function AddAccountDialog({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const { addAccount } = useTotp();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      issuer: '',
      accountName: '',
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
      issuer: 'Demo Service',
      accountName: 'demo@example.com',
      secret: 'ABCDEFGHIJKLMNOP', // Valid-looking but fake
    };
    addAccount(simulatedAccount);
     toast({
      title: "Account Added",
      description: `Successfully added demo account.`,
    });
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Account</DialogTitle>
          <DialogDescription>
            Add a new 2FA account by scanning a QR code or entering details
            manually.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="scan">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="scan"><QrCode className="mr-2 size-4" /> Scan QR</TabsTrigger>
            <TabsTrigger value="manual"><HardDriveUpload className="mr-2 size-4" /> Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="scan" className="p-1">
              <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border bg-muted/50 p-8 text-center">
                  <div className="rounded-full bg-background p-4">
                    <Camera className="size-12 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">
                    To scan a QR code, your device's camera would be used here.
                  </p>
                  <Button onClick={handleSimulateScan} className="bg-accent text-accent-foreground hover:bg-accent/90">
                    Simulate a Scan
                  </Button>
                  <p className="text-xs text-muted-foreground">This is a demo. No camera access is requested.</p>
              </div>
          </TabsContent>
          <TabsContent value="manual">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                  name="accountName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Name (e.g., user@example.com)</FormLabel>
                      <FormControl>
                        <Input placeholder="your_username" {...field} />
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
                        <Input placeholder="Your Base32 secret" {...field} />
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
