import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function normalizeBase32Secret(secret: string): string {
  return secret.trim().replace(/[\s-]/g, '').toUpperCase();
}

export function formatTotpCode(code?: string): string {
  if (!code || (code.length !== 6 && code.length !== 8)) {
    return '••• •••';
  }
  const groupSize = code.length / 2;
  return `${code.slice(0, groupSize)} ${code.slice(groupSize)}`;
}
