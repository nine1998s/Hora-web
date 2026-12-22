"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, Menu, Sparkles, User, X } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { BRAND } from "@/lib/config";
import { getDictionary, localePath, swapLocalePath, type Locale } from "@/lib/i18n";

export function Navbar({ locale = "th" }: { locale?: Locale }) {
  const pathname = usePathname();
  const dict = getDictionary(locale);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileOpen = mobileMenuPath === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navLinks = [
    { href: localePath(locale, "/"), label: dict.nav.home, exact: true },
    { href: localePath(locale, "/about"), label: dict.nav.about },
    { href: localePath(locale, "/services"), label: dict.nav.services },
    { href: localePath(locale, "/horary"), label: dict.nav.horary },
    { href: localePath(locale, "/astrology"), label: dict.nav.astrology },
    { href: localePath(locale, "/articles"), label: dict.nav.articles },
    { href: localePath(locale, "/contact"), label: dict.nav.contact },
  ];

  const isHome = pathname === `/${locale}` || pathname === "/";
  const solid = scrolled || !isHome || mobileOpen;
  const otherLocale: Locale = locale === "th" ? "en" : "th";
  const switchHref = swapLocalePath(pathname || `/${locale}`, otherLocale);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        solid
          ? "border-b border-gold/15 bg-navy/94 shadow-lg shadow-black/20 backdrop-blur-md"
          : "border-b border-transparent bg-gradient-to-b from-navy/80 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={localePath(locale, "/")}
          className="group flex shrink-0 items-center gap-3 rounded-lg py-1"
          aria-label={`${BRAND.nameEn} ${locale === "en" ? "Thai Astrology" : "โหราศาสตร์ไทย"}`}
        >
          <BrandMark className="h-9 w-9 transition-transform duration-500 group-hover:rotate-12" />
          <div className="flex flex-col leading-none">
            <span
              lang="en"
              className="font-display-serif text-lg font-semibold tracking-[0.18em] text-cream sm:text-xl"
            >
              {BRAND.nameEn}
            </span>
            <span className="mt-1 text-xs font-medium tracking-[0.16em] text-gold">
              {locale === "en" ? "THAI ASTROLOGY" : "โหราศาสตร์ไทย"}
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label={locale === "en" ? "Primary" : "เมนูหลัก"} className="hidden items-center gap-1 xl:flex">
          <ul className="flex items-center gap-0.5">
            {navLinks.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "text-gold" : "text-cream/85 hover:text-gold"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute right-3 bottom-0.5 left-3 h-[1.5px] bg-gold"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-3 flex items-center gap-2 border-l border-gold/15 pl-3">
            <Link
              href={switchHref}
              aria-label={dict.nav.switchLang}
              className="inline-flex h-10 items-center gap-1 rounded-full border border-gold/25 px-3 text-xs font-medium text-cream/90 transition-colors hover:border-gold hover:text-gold"
            >
              <Globe className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {otherLocale.toUpperCase()}
            </Link>
            <Link
              href={localePath(locale, "/account")}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-gold/25 px-3.5 text-xs font-medium text-cream/90 transition-colors hover:border-gold hover:text-gold"
            >
              <User className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {dict.nav.account}
            </Link>
            <Link
              href={localePath(locale, "/booking")}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-gold px-4 py-2 text-xs font-semibold text-navy shadow-md shadow-gold/15 transition-all hover:bg-gold-light"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {dict.nav.bookNow}
            </Link>
          </div>
        </nav>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 xl:hidden">
          <Link
            href={switchHref}
            aria-label={dict.nav.switchLang}
            className="inline-flex h-10 items-center gap-1 rounded-lg border border-gold/25 px-2.5 text-xs font-medium text-cream hover:border-gold hover:text-gold"
          >
            <Globe className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            {otherLocale.toUpperCase()}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-gold/25 text-cream transition-colors hover:border-gold hover:text-gold"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label={locale === "en" ? "Mobile menu" : "เมนูหลักสำหรับมือถือ"}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-gold/15 bg-navy/98 px-4 pt-3 pb-6 shadow-2xl backdrop-blur-lg xl:hidden"
          >
            <ul className="space-y-1">
              {navLinks.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-12 items-center rounded-lg px-4 text-base font-medium transition-colors ${
                        active ? "bg-gold/12 text-gold" : "text-cream/90 hover:bg-deep-blue hover:text-gold"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 grid gap-2.5 border-t border-gold/15 pt-4 sm:grid-cols-2">
              <Link
                href={localePath(locale, "/account")}
                className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-gold/35 px-5 text-sm font-medium text-cream hover:border-gold hover:text-gold"
              >
                <User className="h-4 w-4 text-gold" aria-hidden="true" />
                {dict.nav.account}
              </Link>
              <Link
                href={localePath(locale, "/booking")}
                className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-navy hover:bg-gold-light"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {dict.nav.bookNow}
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
