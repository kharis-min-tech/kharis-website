"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MobileMenu, type MobileNavItem } from "@/components/MobileMenu";
import { useKpSiteFeatures } from "@/components/KpSiteFeaturesProvider";
import { pageReloadStorageKey } from "@/lib/page-reload";
import { useSiteMedia } from "@/components/SiteMedia";

type NavItem = MobileNavItem;

const KHARIS_CHURCH_URL = "https://kharis-main.itadmin-a94.workers.dev/";

const NAV_ITEMS: NavItem[] = [
  { label: "HOME", to: "/" },
  { label: "ABOUT", to: "/about" },
  /* Third on both sites, so the way across is in the same place either way. */
  { label: "Kharis Church", to: KHARIS_CHURCH_URL, external: true },
  {
    label: "COMMUNITY",
    to: "/quiz",
    children: [
      { label: "DEPARTMENTS", to: "/quiz", blurb: "Find a place to serve" },
      { label: "LIFE", to: "/life", blurb: "Groups & branch life" },
    ],
  },
  { label: "MESSAGES", to: "/messages" },
  {
    label: "FASTING",
    to: "/fasting/schedule",
    children: [
      { label: "FASTING SCHEDULE", to: "/fasting/schedule", blurb: "1st - 21st June 2026" },
      { label: "FASTING GUIDE", to: "/fasting/guide", blurb: "Six step guide to your fast" },
    ],
  },
  { label: "GIVE", to: "/giving" },
  {
    label: "CONNECT",
    to: "/contact",
    children: [
      { label: "CONTACT", to: "/contact", blurb: "Get in touch" },
      { label: "SOCIAL MEDIA", to: "/media", blurb: "Follow the feeds" },
    ],
  },
];

const linkBase =
  "kp-nav-link relative font-body-md text-[13px] font-bold uppercase tracking-wide text-on-background transition-colors duration-200";

export function SiteHeader() {
  const { headerLogo } = useSiteMedia();
  const pathname = usePathname() || "/";
  const { fastingEnabled } = useKpSiteFeatures();
  const visibleNavItems = fastingEnabled
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.label !== "FASTING");
  const pathActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/");
  const isActive = (item: NavItem | string) => {
    if (typeof item === "string") return pathActive(item);
    if (item.children?.some((child) => pathActive(child.to))) return true;
    return pathActive(item.to);
  };
  useEffect(() => {
    try {
      sessionStorage.removeItem(
        pageReloadStorageKey(window.location.pathname, window.location.search),
      );
    } catch {
      // Storage can be blocked. The error page still offers a manual reload.
    }
    document.documentElement.dataset.kpPageReady = pathname;
    window.dispatchEvent(new Event("kp:page-ready"));
    return () => {
      if (document.documentElement.dataset.kpPageReady === pathname) {
        delete document.documentElement.dataset.kpPageReady;
      }
    };
  }, [pathname]);

  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const toggleRef = useRef<HTMLButtonElement>(null);

  const wasOpen = useRef(false);

  const closeMobile = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (wasOpen.current && !open) toggleRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <header className="site-header fixed top-0 left-0 w-full z-50 bg-surface-container-lowest border-b-2 border-on-background before:pointer-events-none before:absolute before:inset-x-0 before:top-full before:-mt-px before:h-[5px] before:bg-primary before:content-['']">
      <div className="mx-auto max-w-[1400px] px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-[72px]">
          {/* Logo */}
          <Link
            href="/"
            onClick={closeMobile}
            className="kp-header-logo shrink-0 flex items-center group"
          >
            <img
              src={headerLogo}
              alt="KP2 Kharis Phase 2"
              width={600}
              height={600}
              className="site-logo kp-header-logo-image"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-7">
            {visibleNavItems.map((item) =>
              item.children ? (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.label)}
                  onMouseLeave={() => setOpenMenu(null)}
                  onFocus={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(item.label);
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.stopPropagation();
                      setOpenMenu(null);
                      event.currentTarget.querySelector("a")?.focus();
                    }
                  }}
                >
                  <Link
                    href={item.to}
                    aria-current={pathname === item.to ? "page" : undefined}
                    aria-expanded={openMenu === item.label}
                    aria-controls={`nav-${item.label.toLowerCase()}`}
                    data-active={openMenu === item.label || isActive(item)}
                    className={`${linkBase} flex items-center gap-1 ${openMenu === item.label || isActive(item) ? "text-primary" : ""}`}
                  >
                    <span className="kp-nav-label">{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[16px] leading-none"
                    >
                      expand_more
                    </span>
                  </Link>
                  <div
                    id={`nav-${item.label.toLowerCase()}`}
                    inert={openMenu !== item.label}
                    className={`absolute left-0 top-full pt-4 origin-top transition-all duration-300 ease-out ${
                      openMenu === item.label
                        ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                        : "opacity-0 -translate-y-2 scale-[0.98] pointer-events-none"
                    }`}
                  >
                    <div className="nav-dropdown w-64 bg-surface-container-lowest border-2 border-on-background p-2">
                      {item.children.map((child) => (
                        <Link
                          key={child.to}
                          href={child.to}
                          aria-current={pathname === child.to ? "page" : undefined}
                          onClick={() => setOpenMenu(null)}
                          className="block px-4 py-3 transition-colors duration-150 group/item"
                        >
                          <span className="relative inline-block font-body-md text-[13px] font-bold uppercase tracking-wide after:absolute after:left-0 after:-bottom-1 after:h-[3px] after:w-0 after:bg-primary after:transition-all after:duration-200 group-hover/item:after:w-full">
                            {child.label}
                          </span>
                          <span className="block font-body-md text-[12px] text-on-surface-variant">
                            {child.blurb}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : item.external ? (
                <a
                  key={item.to}
                  href={item.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkBase}
                >
                  <span className="kp-nav-label">{item.label}</span>
                </a>
              ) : (
                <Link
                  key={item.to}
                  href={item.to}
                  aria-current={pathname === item.to ? "page" : undefined}
                  data-active={isActive(item)}
                  className={`${linkBase} ${isActive(item) ? "text-primary" : ""}`}
                >
                  <span className="kp-nav-label">{item.label}</span>
                </Link>
              ),
            )}
          </nav>

          {/* CTA */}
          <div className="hidden xl:block shrink-0">
            <Link
              href="/branches"
              className="kp-depth-button kp-button-purple header-branch-cta group inline-flex items-center gap-2 justify-center bg-primary !text-on-primary font-body-md text-[13px] font-bold uppercase tracking-wide px-6 py-3 brutalist-border brutalist-shadow transition-all duration-200 hover:bg-primary-container"
            >
              <span className="material-symbols-outlined text-[18px] leading-none transition-transform duration-200 group-hover:scale-110">
                location_on
              </span>
              Find a Branch
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            ref={toggleRef}
            aria-label="Open menu"
            aria-controls="mobile-navigation"
            aria-expanded={open}
            className="kp-menu-toggle xl:hidden"
            onClick={() => setOpen(true)}
          >
            <span>Menu</span>
            <span className="kp-menu-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      <MobileMenu
        open={open}
        onClose={closeMobile}
        items={visibleNavItems}
        logo={headerLogo}
        isActive={isActive}
        isCurrent={(to) => pathname === to}
      />
    </header>
  );
}
