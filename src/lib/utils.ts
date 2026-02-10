import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatTotpCode(code?: string): string {
  if (!code || code.length !== 6) {
    return '••• •••';
  }
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}
