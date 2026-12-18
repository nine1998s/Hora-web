"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, FileText, LayoutDashboard, LogOut, User } from "lucide-react";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

export function CustomerPortalNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();
  const dict = getDictionary(locale);

  const items = [
    { href: localePath(locale, "/account"), label: dict.portal.overview, icon: LayoutDashboard, exact: true },
    { href: localePath(locale, "/account/profile"), label: dict.portal.profile, icon: User },
    { href: localePath(locale, "/account/bookings"), label: dict.portal.bookings, icon: Calendar },
    { href: localePath(locale, "/account/history"), label: dict.portal.history, icon: FileText },
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(localePath(locale, "/account/login"));
    router.refresh();
  }

  return (
    <nav aria-label="Customer portal" className="flex flex-wrap items-center gap-2 border-b border-gold/15 pb-4">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-medium transition-colors sm:text-sm ${
              active
                ? "bg-gold text-navy"
                : "border border-gold/20 bg-deep-blue text-muted hover:border-gold/50 hover:text-cream"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={logout}
        className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rose-400/25 px-4 text-xs text-rose-200 hover:bg-rose-500/15"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
        {dict.portal.signOut}
      </button>
    </nav>
  );
}
