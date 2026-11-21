"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  FileText,
  HelpCircle,
  Users,
  FlaskConical,
  Shield,
  Search,
  Plus,
} from "lucide-react";

interface EmptyStateProps {
  icon?:
    | "file-text"
    | "help-circle"
    | "users"
    | "flask-conical"
    | "shield"
    | "search"
    | "plus";
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
  };
  className?: string;
}

const icons = {
  "file-text": FileText,
  "help-circle": HelpCircle,
  users: Users,
  "flask-conical": FlaskConical,
  shield: Shield,
  search: Search,
  plus: Plus,
};

export function EmptyState({
  icon = "file-text",
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const Icon = icons[icon];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 border rounded-lg bg-card",
        className,
      )}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="mb-2 text-center text-lg font-semibold">{title}</h3>
      <p className="mb-4 text-center text-sm text-muted-foreground max-w-sm">
        {description}
      </p>
      {action && (
        <Button variant="outline" size="sm">
          <a href={action.href} className="flex items-center gap-2">
            {action.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </Button>
      )}
    </div>
  );
}
