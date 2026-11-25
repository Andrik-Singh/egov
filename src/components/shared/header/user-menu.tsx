"use client";

import Link from "next/link";
import {
  ClipboardList,
  FilePlus,
  FileText,
  FlaskConical,
  LogOut,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/components/providers/translation-provider";

// One row height for every item: 44 on touch, 36 on desktop.
const ITEM = "min-h-11 gap-2.5 rounded-md px-3 text-sm md:min-h-9";
const ICON = "size-[18px] text-muted-foreground";

/** First visible character, so Devanagari names don't lose their vowel sign. */
function getInitials(name?: string | null): string {
  if (!name?.trim()) return "U";

  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(
      (part) =>
        segmenter.segment(part)[Symbol.iterator]().next().value?.segment ?? "",
    )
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

/** Self-contained: reads session and sign-out itself. No props. */
export default function AccountGroup() {
  const { t } = useTranslations();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  async function handleSignOut() {
    await authClient.signOut();
  }

  // Same 40px footprint as the icon buttons, so nothing shifts when it loads
  if (isPending) return <Skeleton className="size-10 rounded-full" />;

  if (!user) {
    return (
      <Button asChild className="h-10 rounded-lg px-4">
        <Link href="/sign-in">{t("signIn")}</Link>
      </Button>
    );
  }

  const roles: string[] = (user as { roles?: string[] }).roles ?? [];
  const isFarmer = roles.includes("farmer");
  const isOffice = roles.includes("office");
  const isScientist = roles.includes("scientist");
  const isAdmin = roles.includes("admin");
  const isLab = roles.includes("lab");

  const hasNav = isFarmer || isOffice || isScientist || isAdmin || isLab;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 rounded-full"
          aria-label={t("accountMenu")}
        >
          <Avatar className="size-8">
            {user.image ? (
              <AvatarImage src={user.image} alt={user.name ?? ""} />
            ) : null}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72 p-0">
        <div className="flex items-center gap-3 p-4">
          <Avatar className="size-12 shrink-0">
            {user.image ? (
              <AvatarImage src={user.image} alt={user.name ?? ""} />
            ) : null}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-5">
              {user.name}
            </p>
            <p className="truncate text-[13px] leading-5 text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
        <DropdownMenuSeparator className="my-0" />

        <div className="flex flex-col gap-0.5 p-2">
          {isFarmer && (
            <NavItem
              href="/my/reports"
              icon={FileText}
              label={t("dashboard.myReports")}
            />
          )}
          {isOffice && (
            <NavItem href="/office" icon={Users} label={t("nav.farmers")} />
          )}
          {/* Farmers and office staff both file reports: show it once */}
          {(isFarmer || isOffice) && (
            <NavItem
              href="/reports/new"
              icon={FilePlus}
              label={t("reports.new")}
            />
          )}
          {isScientist && (
            <NavItem
              href="/scientist/reports"
              icon={ClipboardList}
              label={t("dashboard.reportsToReview")}
            />
          )}
          {isAdmin && (
            <>
              <NavItem
                href="/admin/users"
                icon={Users}
                label={t("admin.users")}
              />
              <NavItem
                href="/admin/reference"
                icon={Settings}
                label={t("admin.reference")}
              />
            </>
          )}
          {isLab && (
            <NavItem href="/lab" icon={FlaskConical} label={t("nav.lab")} />
          )}

          {hasNav && <DropdownMenuSeparator className="my-1" />}

          <DropdownMenuItem
            onSelect={handleSignOut}
            className={cn(
              ITEM,
              "text-destructive focus:bg-destructive/10 focus:text-destructive",
            )}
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
