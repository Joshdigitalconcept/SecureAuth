"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { QrCode, HardDriveUpload, Camera, UploadCloud, ScreenShare, AlertTriangle } from 'lucide-react';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { decryptEncryptedBackup, type BackupHeader } from '@/lib/crypto';
import type { Account } from '@/lib/types';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { TOTP as OTPAuthTOTP, URI } from 'otpauth';
import { Textarea } from '../ui/textarea';
import { accountIdentityKey, normalizeBase32Secret } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Issuer is required' }),
  accountName: z.string().optional(),
  secret: z
    .string()
    .min(1, { message: 'Secret key is required' })
    .transform(normalizeBase32Secret)
    .refine((val: string) => /^[A-Z2-7]+=*$/.test(val), {
      message: 'Secret must be a valid Base32 string',
    }),
  algorithm: z.enum(['SHA1', 'SHA256', 'SHA512']),
  digits: z.string().refine(value => {
    const digits = Number(value);
    return Number.isInteger(digits) && digits >= 6 && digits <= 10;
  }, { message: 'Code length must be between 6 and 10 digits' }),
  period: z.string().refine(value => {
    const period = Number(value);
    return Number.isInteger(period) && period >= 1 && period <= 300;
  }, { message: 'Time period must be between 1 and 300 seconds' }),
});

interface ImportTabProps {
  onClose: () => void;
}

function isSupportedTotpAlgorithm(value: string): value is Account['algorithm'] {
  return value === 'SHA1' || value === 'SHA256' || value === 'SHA512';
}

function ImportTab({ onClose }: ImportTabProps) {
    const { addAccount, accounts } = useTotp();
    const { toast } = useToast();
    
    const [file, setFile] = useState<File | null>(null);
    const [fileContent, setFileContent] = useState<string | null>(null);
    const [header, setHeader] = useState<BackupHeader | null>(null);
    
    const [unlockMethod, setUnlockMethod] = useState<'password' | 'phrase' | null>(null);
    const [secret, setSecret] = useState('');
    const [isImporting, setIsImporting] = useState(false);
    const [error, setError] = useState('');
    const [failedAttempts, setFailedAttempts] = useState(0);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            setError('');
            setSecret('');
            setFailedAttempts(0);
            
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target?.result as string;
                    setFileContent(content);
                    const parsed = JSON.parse(content);
                    const fileHeader = parsed.header as BackupHeader;
                    if (!fileHeader.version || (!fileHeader.wrappedDataKeyPassword && !fileHeader.wrappedDataKeyPhrase)) {
                         throw new Error("Invalid or unsupported backup file format.");
                    }
                    setHeader(fileHeader);
                    if (fileHeader.wrappedDataKeyPassword) {
                        setUnlockMethod('password');
                    } else {
                        setUnlockMethod('phrase');
                    }
                } catch (err) {
                    setError("Could not read or parse the backup file. It might be corrupted or in an old format.");
                    setHeader(null);
                    setFile(null);
                }
            };
            reader.readAsText(selectedFile);
        }
    };
    
    const handleImport = async () => {
        if (!fileContent || !unlockMethod || !secret) {
             toast({ variant: 'destructive', title: 'Missing information' });
             return;
        }

        if (failedAttempts >= 3) {
            setError("Too many failed attempts. Please try again later.");
            return;
        }

        setIsImporting(true);
        setError('');

        try {
            const decryptedJson = await decryptEncryptedBackup({
                backupFileJson: fileContent,
                unlockMethod,
                secret
            });
            
            type ImportedAccount = Omit<Account, 'id' | 'encryptedSecret' | 'secretIv'> & { secret: string };
            const importedAccounts: ImportedAccount[] = JSON.parse(decryptedJson);
            const importedIdentities = new Set(
              accounts.map(account => accountIdentityKey(account.issuer, account.accountName))
            );
            
            let importedCount = 0;
            let skippedCount = 0;

            for (const account of importedAccounts) {
                const identity = accountIdentityKey(account.issuer, account.accountName);
                if (!importedIdentities.has(identity)) {
                    const added = await addAccount(account);
                    importedIdentities.add(identity);
                    if (added) {
                        importedCount++;
                    } else {
                        skippedCount++;
                    }
                } else {
                    skippedCount++;
                }
            }
            
            toast({
                title: 'Import Successful',
                description: `Imported ${importedCount} new account(s). Skipped ${skippedCount} duplicate(s).`,
            });
            onClose();
        } catch (e: any) {
            setError(e.message || "Import failed. Please check your recovery method and try again.");
            setFailedAttempts(prev => prev + 1);
        } finally {
            setIsImporting(false);
        }
    };
    
    const canUsePassword = !!header?.wrappedDataKeyPassword;
    const canUsePhrase = !!header?.wrappedDataKeyPhrase;

    return (
        <div className="space-y-4 pt-4">
            <div className="space-y-2">
                <Label htmlFor="import-file">Backup File</Label>
                <Input
                    id="import-file"
                    type="file"
                    accept=".json"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                />
            </div>

            {header && (
                <div className="space-y-4 rounded-md border p-4">
                    <p className="text-sm font-medium">Select recovery method for this backup:</p>
                    <Tabs value={unlockMethod!} onValueChange={(v) => setUnlockMethod(v as any)}>
                        <TabsList className="grid w-full grid-cols-2" style={{display: (canUsePassword && canUsePhrase) ? 'grid' : 'none'}}>
                            <TabsTrigger value="password" disabled={!canUsePassword}>Password</TabsTrigger>
                            <TabsTrigger value="phrase" disabled={!canUsePhrase}>Phrase</TabsTrigger>
                        </TabsList>
                        <TabsContent value="password" className="pt-2">
                             <div className="space-y-2">
                                <Label htmlFor="import-secret">Backup Password</Label>
                                <Input id="import-secret" type="password" value={secret} onChange={e => setSecret(e.target.value)} placeholder="Enter backup password" />
                            </div>
                        </TabsContent>
                        <TabsContent value="phrase" className="pt-2">
                             <div className="space-y-2">
                                <Label htmlFor="import-secret">Recovery Phrase</Label>
                                <Textarea id="import-secret" value={secret} onChange={e => setSecret(e.target.value)} placeholder="Enter your 24-word recovery phrase" className="font-mono"/>
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            )}
            
            {error && (
                 <Alert variant="destructive">
                    <AlertTitle>Import Failed</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Button onClick={handleImport} className="w-full" disabled={!file || !secret || isImporting}>
                {isImporting ? "Importing..." : "Restore From Backup"}
            </Button>
        </div>
    )
}

interface ScanTabProps {
  onClose: () => void;
}

function ScanTab({ onClose }: ScanTabProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const { addAccount } = useTotp();
  const { toast } = useToast();
  const jsQRRef = useRef<any>(null);

  useEffect(() => {
    import('jsqr').then(module => {
      jsQRRef.current = module.default;
    });
  }, []);

  const stopStream = useCallback(() => {
    if (activeStream) {
      activeStream.getTracks().forEach(track => track.stop());
      setActiveStream(null);
    }
    setIsScreenSharing(false);
  }, [activeStream]);

  const handleScanSuccess = useCallback(async (uri: string) => {
    stopStream();
    let otp: OTPAuthTOTP;
    try {
      const parsed = URI.parse(uri);
      if (!(parsed instanceof OTPAuthTOTP)) {
        throw new Error('The scanned QR code is not a TOTP code.');
      }
      otp = parsed;
    } catch (error) {
      console.error("Failed to parse OTP URI:", error);
      setScanError("Invalid QR code. Please scan a valid TOTP code.");
      toast({
        variant: "destructive",
        title: "Invalid QR Code",
        description: "The scanned QR code is not a valid one-time password URI.",
      });
      return;
    }

    const issuer = otp.issuer.trim() || otp.label.trim();
    if (!issuer || !isSupportedTotpAlgorithm(otp.algorithm)) {
      const message = !issuer ? 'The QR code does not contain an account label.' : 'The QR code uses an unsupported TOTP algorithm.';
      setScanError(message);
      toast({ variant: "destructive", title: "Could Not Add Account", description: message });
      return;
    }

    try {
      const added = await addAccount({
        issuer,
        accountName: otp.issuer.trim() ? otp.label.trim() || undefined : undefined,
        secret: otp.secret.base32,
        algorithm: otp.algorithm,
        digits: otp.digits,
        period: otp.period,
      });
      if (!added) {
        const message = `An account named "${otp.label || issuer}" already exists for ${issuer}.`;
        setScanError(message);
        toast({ variant: "destructive", title: "Account Already Exists", description: message });
        return;
      }
      toast({
        title: "Account Added via QR",
        description: `Successfully added ${otp.label || issuer}.`,
      });
      onClose();
    } catch (error) {
      console.error("Failed to save scanned TOTP account:", error);
      setScanError("Could not save this account. Check your connection and try again.");
      toast({
        variant: "destructive",
        title: "Could Not Add Account",
        description: error instanceof Error ? error.message : "Check your connection and try again.",
      });
    }
  }, [addAccount, toast, onClose, stopStream]);

  // The scanning loop
  useEffect(() => {
    if (!activeStream || !videoRef.current || !canvasRef.current) return;

    let animationFrameId: number;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const scan = () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA && ctx && jsQRRef.current) {
        canvas.height = video.videoHeight;
        canvas.width = video.videoWidth;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQRRef.current(imageData.data, imageData.width, imageData.height);

        if (code) {
          handleScanSuccess(code.data);
          return; // Stop scanning
        }
      }
      animationFrameId = requestAnimationFrame(scan);
    };

    video.srcObject = activeStream;
    video.play().catch(e => console.error("Video play failed:", e));
    scan();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeStream, handleScanSuccess]);
  
  // Cleanup stream on unmount
  useEffect(() => {
      return () => {
          stopStream();
      }
  }, [stopStream]);


  const startScan = async (type: 'camera' | 'screen') => {
    stopStream(); // Stop any existing stream
    setScanError(null);
    if (type === 'screen') {
        setIsScreenSharing(true);
    }
    try {
      const stream = type === 'camera'
        ? await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        : await navigator.mediaDevices.getDisplayMedia({ video: { mediaSource: "screen" } as any });
      
      // When user stops sharing via browser UI, stop the stream
      if (stream.getVideoTracks().length > 0) {
        stream.getVideoTracks()[0].onended = () => {
            stopStream();
        };
      }
      
      setActiveStream(stream);
    } catch (err) {
      console.error(`Error starting ${type} scan:`, err);
      setScanError(`Could not access ${type}. Please check permissions and try again.`);
      if (type === 'screen') {
        setIsScreenSharing(false);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 pt-4">
      <div className="relative w-full overflow-hidden rounded-md aspect-video bg-background border-2 border-dashed">
        <video ref={videoRef} className="w-full h-full object-contain" playsInline muted style={{ display: activeStream ? 'block' : 'none' }} />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        {!activeStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center">
             <QrCode className="size-12 text-muted-foreground" />
             <p className="text-sm text-muted-foreground">Select a source to start scanning a QR code.</p>
          </div>
        )}
      </div>

      {isScreenSharing && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Screen Sharing Is Active</AlertTitle>
          <AlertDescription>
              For your security, ensure you only share the specific window with the QR code. Stop sharing immediately after the scan is complete.
          </AlertDescription>
        </Alert>
      )}

      {scanError && (
        <Alert variant="destructive">
          <AlertTitle>Scan Failed</AlertTitle>
          <AlertDescription>{scanError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
         <Button onClick={() => startScan('camera')} disabled={!!activeStream}>
            <Camera className="mr-2" /> Use Camera
         </Button>
         <Button onClick={() => startScan('screen')} disabled={!!activeStream}>
            <ScreenShare className="mr-2" />
            Scan Screen
         </Button>
      </div>
      {activeStream && <Button variant="outline" onClick={stopStream} className="w-full">Stop Scan</Button>}
    </div>
  );
}

interface AddAccountDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddAccountDialog({ isOpen, onOpenChange }: AddAccountDialogProps) {
  const [activeTab, setActiveTab] = useState("scan");
  const { addAccount } = useTotp();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      issuer: '',
      accountName: '',
      secret: '',
      algorithm: 'SHA1',
      digits: '6',
      period: '30',
    },
  });

  // A setup link (otpauth://) states its own settings, so fill them all in from it.
  function applySetupLink(value: string): boolean {
    if (!/^\s*otpauth:\/\//i.test(value)) return false;
    try {
      const otp = URI.parse(value.trim());
      if (!(otp instanceof OTPAuthTOTP) || !isSupportedTotpAlgorithm(otp.algorithm)) return false;
      const issuer = otp.issuer.trim();
      const label = otp.label.trim();
      form.setValue('issuer', issuer || label);
      form.setValue('accountName', issuer ? label : '');
      form.setValue('secret', otp.secret.base32);
      form.setValue('algorithm', otp.algorithm);
      form.setValue('digits', String(otp.digits));
      form.setValue('period', String(otp.period));
      form.clearErrors();
      toast({ title: 'Setup link detected', description: `Using ${otp.algorithm}, ${otp.digits} digits, ${otp.period}s.` });
      return true;
    } catch {
      return false;
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const added = await addAccount({
        ...values,
        accountName: values.accountName?.trim() || undefined,
        digits: Number(values.digits),
        period: Number(values.period),
      });
      if (!added) {
        toast({
          variant: 'destructive',
          title: 'Account Already Exists',
          description: `An account named "${values.accountName?.trim() || values.issuer}" already exists for ${values.issuer}.`,
        });
        return;
      }
      toast({
        title: "Account Added",
        description: `Successfully added ${values.accountName?.trim() || values.issuer}.`,
      });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could Not Add Account',
        description: error instanceof Error ? error.message : 'Please check your connection and try again.',
      });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Account</DialogTitle>
          <DialogDescription>
            Add an account by scanning a QR, importing a backup, or entering details manually.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="scan">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scan"><QrCode className="mr-2 size-4" /> Scan QR</TabsTrigger>
            <TabsTrigger value="import"><UploadCloud className="mr-2 size-4" /> Import</TabsTrigger>
            <TabsTrigger value="manual"><HardDriveUpload className="mr-2 size-4" /> Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="scan" className="p-1">
            {isOpen && activeTab === 'scan' ? <ScanTab onClose={() => onOpenChange(false)} /> : null}
          </TabsContent>
          <TabsContent value="import">
            <ImportTab onClose={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value="manual">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <p className="text-sm text-muted-foreground">
                  Enter the service name and secret key. Codes default to SHA-1, 6 digits, and 30 seconds, which most services use. Scanning a QR code reads its settings automatically.
                </p>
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
                      <FormLabel>Account name (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., work email" {...field} />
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
                      <FormLabel>Secret key or setup link</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Paste secret key or otpauth:// link"
                          {...field}
                          onChange={event => {
                            if (!applySetupLink(event.target.value)) field.onChange(event);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <details className="rounded-md border p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    Advanced TOTP settings (optional)
                  </summary>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Change these only if the service documents different settings.
                  </p>
                  <div className="mt-4 space-y-4">
                    <FormField
                      control={form.control}
                      name="algorithm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Algorithm</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="SHA1">SHA-1</SelectItem>
                              <SelectItem value="SHA256">SHA-256</SelectItem>
                              <SelectItem value="SHA512">SHA-512</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="digits"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Code length</FormLabel>
                            <FormControl>
                              <Input type="number" min={6} max={10} step={1} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="period"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time period</FormLabel>
                            <FormControl>
                              <Input type="number" min={1} max={300} step={1} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>
                    </div>
                  </details>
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
