"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { LogOut, Plus, HelpCircle, Download, Menu, Sun, Moon, Laptop, Cog, Shield } from 'lucide-react';
import { AddAccountDialog } from '@/components/auth/add-account-dialog';
import { ExportAccountsDialog } from '@/components/auth/export-accounts';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '../theme-toggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal
} from "@/components/ui/dropdown-menu";
import { useTheme } from '../theme-provider';
import { useRouter } from 'next/navigation';

interface AppHeaderProps {
  onSignOut: () => void;
}

export function AppHeader({ onSignOut }: AppHeaderProps) {
  const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = React.useState(false);
  const { setTheme } = useTheme();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex max-w-lg items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Secure Authenticator Logo" width={32} height={32} />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Secure Authenticator
          </h1>
        </div>

        <div className="flex items-center">
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center">
             <Button variant="ghost" size="icon" aria-label="Add new account" onClick={() => setIsAddAccountOpen(true)}>
              <Plus className="size-5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Export accounts" onClick={() => setIsExportDialogOpen(true)}>
              <Download className="size-5" />
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label="Dashboard">
              <Link href="/dashboard">
                <Shield className="size-5" />
              </Link>
            </Button>
             <Button asChild variant="ghost" size="icon" aria-label="Settings">
              <Link href="/settings">
                <Cog className="size-5" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label="Help">
              <Link href="/help">
                <HelpCircle className="size-5" />
              </Link>
            </Button>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={onSignOut}
              aria-label="Sign out"
            >
              <LogOut className="size-5" />
            </Button>
          </div>

          {/* Mobile Nav */}
          <div className="md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="size-5" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setIsAddAccountOpen(true)}>
                  <Plus className="mr-2 size-4" />
                  <span>Add Account</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setIsExportDialogOpen(true)}>
                  <Download className="mr-2 size-4" />
                  <span>Export Accounts</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push('/dashboard')}>
                    <Shield className="mr-2 size-4" />
                    <span>Dashboard</span>
                </DropdownMenuItem>
                 <DropdownMenuItem onSelect={() => router.push('/settings')}>
                  <Cog className="mr-2 size-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push('/help')}>
                  <HelpCircle className="mr-2 size-4" />
                  <span>Help</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Sun className="mr-2 h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute mr-2 h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        <span>Toggle Theme</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuPortal>
                        <DropdownMenuSubContent>
                            <DropdownMenuItem onClick={() => setTheme('light')}>
                                <Sun className="mr-2 size-4" />
                                <span>Light</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTheme('dark')}>
                                <Moon className="mr-2 size-4" />
                                <span>Dark</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTheme('system')}>
                                <Laptop className="mr-2 size-4" />
                                <span>System</span>
                            </DropdownMenuItem>
                        </DropdownMenuSubContent>
                    </DropdownMenuPortal>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onSignOut}>
                  <LogOut className="mr-2 size-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

        </div>
        <AddAccountDialog isOpen={isAddAccountOpen} onOpenChange={setIsAddAccountOpen} />
        <ExportAccountsDialog isOpen={isExportDialogOpen} onOpenChange={setIsExportDialogOpen} />
      </div>
    </header>
  );
}
