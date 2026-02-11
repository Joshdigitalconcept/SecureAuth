'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/firebase';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ShieldCheck, ShieldX } from 'lucide-react';
import Link from 'next/link';

export default function ActionHandlerPage() {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const mode = searchParams.get('mode');
  const actionCode = searchParams.get('oobCode');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'success'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'resetPassword' || !actionCode) {
      setStatus('invalid');
      setError('Invalid action link. Please try resetting your password again.');
      return;
    }

    verifyPasswordResetCode(auth, actionCode)
      .then(() => {
        setStatus('valid');
      })
      .catch((error) => {
        console.error('Invalid action code:', error);
        setStatus('invalid');
        setError('Your password reset link is invalid or has expired. Please request a new one.');
      });
  }, [auth, mode, actionCode]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (!actionCode) return;

    setStatus('loading');
    setError(null);

    try {
      await confirmPasswordReset(auth, actionCode, password);
      setStatus('success');
      toast({
        title: 'Password Changed',
        description: 'Your password has been successfully updated. You can now sign in.',
      });
      router.push('/'); // Redirect to home/login page
    } catch (error: any) {
      console.error('Password reset failed:', error);
      setStatus('invalid');
      setError('Failed to reset password. The link may have expired.');
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An error occurred. Please try again.',
      });
    }
  };

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return (
          <div className="flex flex-col items-center justify-center text-center">
            <Loader2 className="mb-4 size-12 animate-spin text-primary" />
            <p className="text-muted-foreground">Verifying your request...</p>
          </div>
        );
      case 'invalid':
        return (
          <div className="flex flex-col items-center justify-center text-center">
            <ShieldX className="mb-4 size-12 text-destructive" />
            <p className="font-semibold text-destructive">{error || 'Invalid Link'}</p>
            <p className="text-muted-foreground">The link is invalid or has expired.</p>
            <Button asChild variant="link" className="mt-4">
              <Link href="/">Return to Sign In</Link>
            </Button>
          </div>
        );
      case 'success':
        return (
          <div className="flex flex-col items-center justify-center text-center">
            <ShieldCheck className="mb-4 size-12 text-green-500" />
            <p className="font-semibold">Password Successfully Reset!</p>
            <p className="text-muted-foreground">You can now use your new password to sign in.</p>
            <Button asChild className="mt-4">
              <Link href="/">Return to Sign In</Link>
            </Button>
          </div>
        );
      case 'valid':
        return (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" className="w-full">
              Save New Password
            </Button>
          </form>
        );
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            {status === 'valid' && 'Please enter and confirm your new password below.'}
          </CardDescription>
        </CardHeader>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </div>
  );
}
