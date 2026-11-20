"use client";

import { cn } from "cn";

interface FormErrorProps {
  message: string | undefined;
  className?: string;
}

export function FormError({ message, className }: FormErrorProps) {
  if (!message) return null;

  return (
    <div
      className={cn(
        "rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive",
        className,
      )}
      role="alert"
    >
      {message}
    </div>
  );
}
