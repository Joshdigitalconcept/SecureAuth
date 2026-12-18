"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTotp } from '@/contexts/totp-context';
import type { Account, AccountCategory } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { normalizeTotpDigits, normalizeTotpPeriod } from '@/lib/utils';

const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Account name is required' }),
  accountName: z.string().optional(),
  notes: z.string().optional(),
  category: z.string().optional(),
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

const categories: AccountCategory[] = ['Work', 'Finance', 'Social', 'Dev', 'Gaming', 'Other'];

interface EditAccountDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  account: Account;
}

export function EditAccountDialog({ isOpen, onOpenChange, account }: EditAccountDialogProps) {
  const { updateAccount } = useTotp();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      issuer: '',
      accountName: '',
      notes: '',
      category: '',
      algorithm: 'SHA1',
      digits: '6',
      period: '30',
    },
  });
  
  useEffect(() => {
    if (account && isOpen) {
      form.reset({
        issuer: account.issuer,
        accountName: account.accountName || '',
        notes: account.notes || '',
        category: account.category || '',
        algorithm: account.algorithm || 'SHA1',
        digits: String(normalizeTotpDigits(account.digits)),
        period: String(normalizeTotpPeriod(account.period)),
      });
    }
  }, [account, form, isOpen]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await updateAccount(account.id, {
        issuer: values.issuer,
        accountName: values.accountName?.trim() || null,
        notes: values.notes?.trim() || null,
        category: values.category ? values.category as AccountCategory : null,
        algorithm: values.algorithm,
        digits: Number(values.digits),
        period: Number(values.period),
      });
      toast({
        title: "Account Updated",
        description: `The account "${values.accountName?.trim() || values.issuer}" has been updated.`,
      });
      onOpenChange(false);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could Not Update Account',
        description: error instanceof Error ? error.message : 'Please check your connection and try again.',
      });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Account</DialogTitle>
          <DialogDescription>
            Update the details for this account.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="issuer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service / issuer</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Google" {...field} />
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
              name="algorithm"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>TOTP algorithm</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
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
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                   <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes, like recovery email or security questions."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="space-y-2 text-sm text-muted-foreground pt-2">
                {account.createdAt && (
                    <p>
                        <strong>Created:</strong>{' '}
                        {formatDistanceToNow(new Date(account.createdAt), { addSuffix: true })}
                    </p>
                )}
                {account.lastUsed && (
                     <p>
                        <strong>Last Used:</strong>{' '}
                        {formatDistanceToNow(new Date(account.lastUsed), { addSuffix: true })}
                    </p>
                )}
            </div>

            <Button type="submit" className="w-full">
              Save Changes
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
