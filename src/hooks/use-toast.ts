// File location in your repo: src/hooks/use-toast.ts
//
// Lightweight shim around `sonner` (already in package.json) so any component
// importing the conventional shadcn `useToast` / `toast` API keeps working
// without adding @radix-ui/react-toast as a new dependency.

import { toast as sonnerToast } from 'sonner'

type ToastVariant = 'default' | 'destructive'

interface ToastOptions {
  title?: string
  description?: string
  variant?: ToastVariant
}

function toast(options: ToastOptions | string) {
  if (typeof options === 'string') {
    return sonnerToast(options)
  }

  const { title, description, variant } = options
  const message = title ?? description ?? ''
  const rest = title && description ? { description } : undefined

  if (variant === 'destructive') {
    return sonnerToast.error(message, rest)
  }

  return sonnerToast(message, rest)
}

function useToast() {
  return {
    toast,
    dismiss: sonnerToast.dismiss,
  }
}

export { useToast, toast }
