
"use client";

import * as React from "react";
import { Menu, Search } from "lucide-react";

import { useTranslations } from "@/components/providers/translation-provider";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";

import { HeaderBrand } from "./header-brand";
import { HeaderIconButton } from "./header-icon-button";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationButton } from "./notification-button";
import AccountGroup from "./user-menu";

type HeaderProps = {
  onMenuClick?: () => void;
  unreadCount?: number;
};

export default function Header({ onMenuClick, unreadCount = 0 }: HeaderProps) {
  const { t } = useTranslations();
  const [searchOpen, setSearchOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 w-full max-w-screen-2xl justify-between items-center gap-3 px-4 md:px-6 ">
        <div className="flex items-center gap-2">
            <HeaderBrand/>
        </div>


        <div className="flex items-center justify-end gap-1">
          <HeaderIconButton
            label={t("search")}
            onClick={() => setSearchOpen(true)}
            className="lg:hidden"
          >
            <Search className="size-5" strokeWidth={1.5} aria-hidden="true" />
          </HeaderIconButton>

          <LanguageSwitcher />

          <AnimatedThemeToggler
            variant="square"
            className="inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-5 [&_svg]:stroke-[1.5]"
          />

          <NotificationButton unreadCount={unreadCount} />

          <div className="ms-1">
            <AccountGroup />
          </div>
        </div>
      </div>
    </header>
  );
}
