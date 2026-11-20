"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface FormFieldProps {
  label?: string;
  error?: string;
  className?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({
  label,
  error,
  className,
  required,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label className="text-sm font-medium text-foreground">
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
