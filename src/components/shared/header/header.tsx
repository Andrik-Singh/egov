// components/header/header.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, Menu, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslations } from "@/components/providers/translation-provider";

import { HeaderBrand } from "./header-brand";
import { HeaderIconButton } from "./header-icon-button";
import { SearchCommand, SearchTrigger } from "./header-search";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationButton } from "./notification-button";
import AccountGroup from "./user-menu";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
type HeaderProps = {
  onMenuClick?: () => void;
  unreadCount?: number;
};

export default function Header({ onMenuClick, unreadCount = 0 }: HeaderProps) {
  const { t } = useTranslations();
  const [searchOpen, setSearchOpen] = React.useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background pt-[env(safe-area-inset-top)]">
      <div className="mx-auto grid h-16 w-full max-w-screen-2xl grid-cols-[1fr_auto] items-center gap-3 px-4 md:px-6 lg:grid-cols-[1fr_minmax(0,28rem)_1fr]">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("openMenu")}
            onClick={onMenuClick}
            className="size-10 rounded-lg lg:hidden"
          >
            <Menu className="size-5" strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <HeaderBrand />
        </div>
        <SearchTrigger
          onClick={() => setSearchOpen(true)}
          className="hidden lg:flex"
        />
        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
          <HeaderIconButton
            label={t("search")}
            onClick={() => setSearchOpen(true)}
            className="lg:hidden"
          >
            <Search className="size-5" strokeWidth={1.5} aria-hidden="true" />
          </HeaderIconButton>

          <LanguageSwitcher />

          <div className="flex justify-center p-6">
              <AnimatedThemeToggler className="size-6" variant="square" />
          </div>

          <NotificationButton unreadCount={unreadCount} />

          <div className="ms-1 sm:ms-2">
            <AccountGroup

            />
          </div>
        </div>
      </div>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}
