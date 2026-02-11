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
import { QrCode, HardDriveUpload, Camera, UploadCloud, ScreenShare } from 'lucide-react';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { decryptData } from '@/lib/crypto';
import type { Account } from '@/lib/types';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { URI } from 'otpauth';

const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Issuer is required' }),
  secret: z
    .string()
    .min(1, { message: 'Secret key is required' })
    .refine(val => /^[A-Z2-7]+=*$/.test(val.toUpperCase()), {
      message: 'Secret must be a valid Base32 string',
    }),
});

interface ImportTabProps {
  onClose: () => void;
}

function ImportTab({ onClose }: ImportTabProps) {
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
                for (const account of importedAccounts) {
                    addAccount(account);
                    importedCount++;
                }

                toast({
                    title: 'Import Successful',
                    description: `Imported ${importedCount} account(s).`,
                });
                onClose();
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

interface ScanTabProps {
  onClose: () => void;
}

function ScanTab({ onClose }: ScanTabProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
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
  }, [activeStream]);

  const handleScanSuccess = useCallback((uri: string) => {
    stopStream();
    try {
      const otp = URI.parse(uri);
      addAccount({
        issuer: otp.issuer,
        accountName: otp.label,
        secret: otp.secret.base32,
        algorithm: otp.algorithm as any,
        digits: otp.digits,
        period: otp.period
      });
      toast({
        title: "Account Added via QR",
        description: `Successfully added ${otp.issuer} (${otp.label}).`,
      });
      onClose();
    } catch (e) {
      console.error("Failed to parse OTP URI:", e);
      setScanError("Invalid QR code. Please scan a valid TOTP QR code.");
      toast({
        variant: "destructive",
        title: "Invalid QR Code",
        description: "The scanned QR code is not a valid one-time password URI.",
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
    try {
      const stream = type === 'camera'
        ? await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        : await navigator.mediaDevices.getDisplayMedia({ video: { mediaSource: "screen" } as any });
      setActiveStream(stream);
    } catch (err) {
      console.error(`Error starting ${type} scan:`, err);
      setScanError(`Could not access ${type}. Please check permissions and try again.`);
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
      secret: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    addAccount(values);
    toast({
      title: "Account Added",
      description: `Successfully added ${values.issuer}.`,
    });
    onOpenChange(false);
    form.reset();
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
