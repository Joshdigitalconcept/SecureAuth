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

const formSchema = z.object({
  issuer: z.string().min(1, { message: 'Account name is required' }),
  notes: z.string().optional(),
  category: z.string().optional(),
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
      notes: '',
      category: '',
    },
  });
  
  useEffect(() => {
    if (account && isOpen) {
      form.reset({
        issuer: account.issuer,
        notes: account.notes || '',
        category: account.category || '',
      });
    }
  }, [account, form, isOpen]);


  function onSubmit(values: z.infer<typeof formSchema>) {
    updateAccount(account.id, {
        issuer: values.issuer,
        notes: values.notes,
        category: values.category as AccountCategory || undefined,
    });
    toast({
      title: "Account Updated",
      description: `The account "${values.issuer}" has been updated.`,
    });
    onOpenChange(false);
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
                  <FormLabel>Account Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Google (Work)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
