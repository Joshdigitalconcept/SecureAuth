import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function normalizeBase32Secret(secret: string): string {
  return secret.trim().replace(/[\s-]/g, '').toUpperCase();
}

export function normalizeTotpDigits(value: unknown): number {
  const digits = Number(value);
  return Number.isInteger(digits) && digits >= 6 && digits <= 10 ? digits : 6;
}

export function normalizeTotpPeriod(value: unknown): number {
  const period = Number(value);
  return Number.isInteger(period) && period >= 1 && period <= 300 ? period : 30;
}

export function accountIdentityKey(issuer: string, accountName?: string): string {
  return JSON.stringify([issuer.trim().toLowerCase(), accountName?.trim().toLowerCase() || '']);
}

export function formatTotpCode(code?: string): string {
  if (!code || !/^\d{6,10}$/.test(code)) {
    return '••• •••';
  }
  const groupSize = Math.ceil(code.length / 2);
  return `${code.slice(0, groupSize)} ${code.slice(groupSize)}`;
}
