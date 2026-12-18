import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import type { Locale } from "@/lib/i18n";

export function PublicShell({
  children,
  locale = "th",
}: {
  children: ReactNode;
  locale?: Locale;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-navy text-cream" lang={locale}>
      <Navbar locale={locale} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} />
    </div>
  );
}
