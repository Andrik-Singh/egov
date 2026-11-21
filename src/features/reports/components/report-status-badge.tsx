"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "@/components/providers/translation-provider";

interface StatusBadgeProps {
  status: string;
  variant?: "default" | "secondary" | "destructive" | "outline";
  className?: string;
}

const statusColors: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  under_review:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  sample_requested:
    "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  closed: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
  registered: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
  in_transit: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  received:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  testing:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  result_ready:
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  released: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  open: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  answered: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  inactive: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

const statusLabelsNe: Record<string, string> = {
  submitted: "पेश गरिएको",
  under_review: "समीक्षाधीन",
  sample_requested: "नमूना अनुरोध",
  resolved: "समाधान गरिएको",
  closed: "बन्द गरिएको",
  registered: "दर्ता गरिएको",
  in_transit: "पारगमनमा",
  received: "प्राप्त भएको",
  testing: "परीक्षण गर्दै",
  result_ready: "नतिजा तयार",
  released: "जारी गरिएको",
  rejected: "अस्वीकृत",
  open: "खुला",
  answered: "उत्तरिएको",
  active: "सक्रिय",
  inactive: "निष्क्रिय",
};

const statusLabelsEn: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  sample_requested: "Sample Requested",
  resolved: "Resolved",
  closed: "Closed",
  registered: "Registered",
  in_transit: "In Transit",
  received: "Received",
  testing: "Testing",
  result_ready: "Result Ready",
  released: "Released",
  rejected: "Rejected",
  open: "Open",
  answered: "Answered",
  active: "Active",
  inactive: "Inactive",
};

export function ReportStatusBadge({
  status,
  variant,
  className,
}: StatusBadgeProps) {
  const { locale } = useTranslations();
  const colorClass = statusColors[status] || "bg-gray-100 text-gray-800";
  const label =
    locale === "ne"
      ? statusLabelsNe[status] || status
      : statusLabelsEn[status] || status;

  return (
    <Badge variant={variant || "default"} className={cn(colorClass, className)}>
      {label}
    </Badge>
  );
}
