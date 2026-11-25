"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HeaderIconButtonProps = React.ComponentProps<typeof Button> & {
  label: string;
};

export function HeaderIconButton({
  label,
  className,
  children,
  ...props
}: HeaderIconButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      className={cn("size-10 rounded-lg", className)}
      {...props}
    >
      {children}
    </Button>
  );
}
