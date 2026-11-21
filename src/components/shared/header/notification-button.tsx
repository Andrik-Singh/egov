"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { useTranslations } from "@/components/providers/translation-provider";
import { HeaderIconButton } from "./header-icon-button";

export function NotificationButton({
  unreadCount = 0,
}: {
  unreadCount?: number;
}) {
  const { t } = useTranslations();
  const hasUnread = unreadCount > 0;

  return (
    <HeaderIconButton
      asChild
      label={
        hasUnread
          ? `${t("notifications")} (${unreadCount})`
          : t("notifications")
      }
      className="relative"
    >
      <Link href="/notifications">
        <Bell className="size-5" strokeWidth={1.5} aria-hidden="true" />
        {hasUnread ? (
          <span
            aria-hidden="true"
            className="absolute end-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-background"
          />
        ) : null}
      </Link>
    </HeaderIconButton>
  );
}
