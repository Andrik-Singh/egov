"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import {
  CircleFadingPlus,
  CreditCard,
  LogOut,
  Moon,
  Settings,
  SquarePen,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

import { authClient } from "@/lib/auth-client";
import { useTranslations } from "@/components/providers/translation-provider";

// One row height for every item: 44 on touch, 36 on desktop.
const ITEM = "min-h-11 gap-3 rounded-md px-3 text-sm md:min-h-9";
const ICON = "size-[18px] text-foreground";

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
}

function NavItem({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <DropdownMenuItem asChild className={ITEM}>
      <Link href={href}>
        <Icon className={ICON} strokeWidth={1.5} aria-hidden="true" />
        {label}
      </Link>
    </DropdownMenuItem>
  );
}

/** Self-contained: reads session, theme and sign-out itself. No props. */
export default function AccountGroup() {
  const { t } = useTranslations();
  const { resolvedTheme, setTheme } = useTheme();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;
  const isDark = resolvedTheme === "dark";

  async function handleSignOut() {
    await authClient.signOut();
  }

  if (isPending) return <Skeleton className="size-9 rounded-full" />;

  if (!user) {
    return (
      <Button asChild>
        <Link href="/sign-in">{t("signIn")}</Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 rounded-full"
          aria-label={t("accountMenu")}
        >
          <Avatar className="size-9">
            {user.image ? (
              <AvatarImage src={user.image} alt={user.name ?? ""} />
            ) : null}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 p-0">
        <div className="flex items-center gap-3 px-4 py-4">
          <div className="relative shrink-0">
            <Avatar className="size-12">
              {user.image ? (
                <AvatarImage src={user.image} alt={user.name ?? ""} />
              ) : null}
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <span
              aria-hidden="true"
              className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-popover bg-green-500"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold leading-tight">
              {user.name}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
        <DropdownMenuSeparator className="my-0" />

        <div className="p-1.5">
          <DropdownMenuItem
            onSelect={handleSignOut}
            className={`${ITEM} text-destructive focus:bg-destructive/10 focus:text-destructive`}
          >
            <LogOut
              className="size-[18px] text-destructive"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            {t("signOut")}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
