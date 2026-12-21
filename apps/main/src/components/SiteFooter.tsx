"use client";

import { SPURGEONS_CENTRE } from "@/lib/spurgeons";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { EvangelicalAllianceMark } from "@/components/EvangelicalAllianceMark";
import "./evangelical-alliance.css";
import { BrandLogo } from "@/components/BrandLogo";
import { FooterWorld } from "@/components/FooterWorld";
import { KP2_URL } from "@/lib/kp2";
import { getSiteTheme, subscribeSiteTheme } from "@/lib/theme";

type Props = {
  tone?: "onLight" | "onDark";
};

type FooterGroup = "about" | "belong" | "giving";

/**
 * A column heading. Below the desktop layout the three headings sit in one
 * row as toggles, each opening its own links underneath it; the desktop row
 * shows every column open, so the toggle is hidden there and the label shows.
 */
function GroupHeading({
  id,
  open,
  onToggle,
  className,
  children,
}: {
  id: FooterGroup;
  open: boolean;
  onToggle: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <h5 className={`site-footer__heading ${className}`}>
      <span className="site-footer__heading-text">{children}</span>
      <button
        type="button"
        className="site-footer__toggle"
        aria-expanded={open}
        aria-controls={`footer-${id}`}
        onClick={onToggle}
      >
        {children}
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </h5>
  );
}

export function SiteFooter({ tone }: Props) {
  const theme = useSyncExternalStore(subscribeSiteTheme, getSiteTheme, () => "light" as const);
  const resolved = tone ?? (theme === "dark" ? "onDark" : "onLight");
  const dark = resolved === "onDark";
  const linkHover = dark ? "hover:text-white" : "hover:text-purple";
  const muted = dark ? "text-white/55" : "text-muted";
  const heading = dark ? "text-white" : "text-fg";
  /* Each group opens on its own, so any or all of them can be open at once. */
  const [openGroups, setOpenGroups] = useState<FooterGroup[]>([]);
  const group = (id: FooterGroup) => ({
    id,
    open: openGroups.includes(id),
    onToggle: () =>
      setOpenGroups((current) =>
        current.includes(id) ? current.filter((group) => group !== id) : [...current, id],
      ),
    className: heading,
  });

  return (
    <footer
      data-site-footer
      data-smooth-nav
      // --surface-0 in both themes: the footer is the last band on every page,
      // so it has to alternate against whatever precedes it. The section above
      // it is --surface-1 on the home page and most others.
      className={`site-footer border-t ${
        dark
          ? "site-footer--dark border-line-on-dark bg-surface-0 text-white"
          : "border-line bg-surface-0"
      }`}
    >
      {/* No reveal here. This was wrapped in <Reveal variant="fade">, whose
          viewport trigger needs 20% of the element on screen (and shrinks the
          viewport a further 8% at the bottom) before it starts a 0.95s fade.
          The footer is tall — nav columns, the globe, the strapline — so you
          scrolled to the bottom of the page and sat looking at an empty band
          for about a second. A footer is a destination, not a surprise: it
          should already be there when you arrive. */}
      <div>
        <div className="site-footer__inner">
          <div className="site-footer__grid">
            <div className="site-footer__brand">
              <Link href="/" aria-label="Kharis home">
                <BrandLogo tone={dark ? "onDark" : "onLight"} />
              </Link>
              {/* The strapline sits under the big wordmark above; repeating it
                  here put it on the page twice, a few hundred pixels apart. */}
            </div>
            <div
              className="site-footer__col site-footer__col--about"
              data-open={openGroups.includes("about") || undefined}
            >
              <GroupHeading {...group("about")}>About</GroupHeading>
              <ul id="footer-about" className={`site-footer__links ${muted}`}>
                <li>
                  <Link href="/about" className={linkHover}>
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className={linkHover}>
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/governance" className={linkHover}>
                    Governance
                  </Link>
                </li>
              </ul>
            </div>
            <div
              className="site-footer__col site-footer__col--belong"
              data-open={openGroups.includes("belong") || undefined}
            >
              <GroupHeading {...group("belong")}>Belong</GroupHeading>
              <ul id="footer-belong" className={`site-footer__links ${muted}`}>
                <li>
                  <Link href="/locations" className={linkHover}>
                    Where you can find us
                  </Link>
                </li>
                <li>
                  <Link href="/life" className={linkHover}>
                    How we live
                  </Link>
                </li>
                <li>
                  <a href={KP2_URL} className={linkHover}>
                    The Next Generation
                  </a>
                </li>
                <li>
                  <Link href="/quiz" data-no-smooth-nav className={linkHover}>
                    Discover your ministry
                  </Link>
                </li>
              </ul>
            </div>
            <div
              className="site-footer__col site-footer__col--giving"
              data-open={openGroups.includes("giving") || undefined}
            >
              <GroupHeading {...group("giving")}>Giving</GroupHeading>
              <ul id="footer-giving" className={`site-footer__links ${muted}`}>
                <li>
                  <Link href="/give" className={linkHover}>
                    Giving
                  </Link>
                </li>
                <li>
                  <Link href="/give#building" className={linkHover}>
                    {SPURGEONS_CENTRE.publicName}
                  </Link>
                </li>
              </ul>
              {/* Was a hard-coded #d4920a, the light-mode orange, which made
                  these the only orange marks on a dark page. Dark mode's
                  accent is the campaign yellow, same as the header CTA. */}
              <div className={`site-footer__social ${dark ? "text-yellow" : "text-purple"}`}>
                <a
                  href="https://www.youtube.com/@davidantwi"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="footer-social"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M23.5 7.2a3 3 0 0 0-2.1-2.1C19.5 4.5 12 4.5 12 4.5s-7.5 0-9.4.6A3 3 0 0 0 .5 7.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-4.8ZM9.8 15.5v-7l6.3 3.5-6.3 3.5Z"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/KharisMinistries"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="footer-social"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.6v3.2h2.5V22h3.4Z"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/kharischurch"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="footer-social"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2Zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2Zm6.1-8.1a1.12 1.12 0 1 1-2.24 0 1.12 1.12 0 0 1 2.24 0ZM12 2.2c-2.2 0-2.5 0-3.4.05a5.8 5.8 0 0 0-1.9.36 3.9 3.9 0 0 0-1.4.9 3.9 3.9 0 0 0-.9 1.4 5.8 5.8 0 0 0-.36 1.9C4.2 9.5 4.2 9.8 4.2 12s0 2.5.05 3.4c.03.7.15 1.3.36 1.9.2.55.48 1 .9 1.4.4.42.85.7 1.4.9.6.21 1.2.33 1.9.36.9.05 1.2.05 3.4.05s2.5 0 3.4-.05c.7-.03 1.3-.15 1.9-.36.55-.2 1-.48 1.4-.9.42-.4.7-.85.9-1.4.21-.6.33-1.2.36-1.9.05-.9.05-1.2.05-3.4s0-2.5-.05-3.4a5.8 5.8 0 0 0-.36-1.9 3.9 3.9 0 0 0-.9-1.4 3.9 3.9 0 0 0-1.4-.9 5.8 5.8 0 0 0-1.9-.36C14.5 2.2 14.2 2.2 12 2.2Zm0 1.6c2.2 0 2.4 0 3.3.05.63.03 1 .13 1.23.22.32.12.55.27.79.5.23.24.38.47.5.79.09.24.19.6.22 1.23.04.86.05 1.12.05 3.3s0 2.44-.05 3.3a3.7 3.7 0 0 1-.22 1.23 1.9 1.9 0 0 1-.5.79c-.24.23-.47.38-.79.5-.24.09-.6.19-1.23.22-.86.04-1.12.05-3.3.05s-2.44 0-3.3-.05a3.7 3.7 0 0 1-1.23-.22 1.9 1.9 0 0 1-.79-.5 1.9 1.9 0 0 1-.5-.79 3.7 3.7 0 0 1-.22-1.23c-.04-.86-.05-1.12-.05-3.3s0-2.44.05-3.3c.03-.63.13-1 .22-1.23.12-.32.27-.55.5-.79.24-.23.47-.38.79-.5.24-.09.6-.19 1.23-.22.86-.04 1.12-.05 3.3-.05Z"
                    />
                  </svg>
                </a>
                <a
                  href="https://www.tiktok.com/@kharisphasetwo_"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="footer-social"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.81-4.18 2.89 2.89 0 0 1 4.18-.78V9.67a6.37 6.37 0 0 0-1.37-.15 6.34 6.34 0 1 0 6.34 6.34V8.73a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15Z"
                    />
                  </svg>
                </a>
              </div>
            </div>
          </div>
          {/* Navigation first, then the wordmark, then the legal row —
              the order the component was designed around. */}
          {/* Passed down rather than subscribed to again inside: this
              component already knows the tone, and `tone` can override the
              stored theme on pages that force one. */}
          <FooterWorld dark={dark} />
          <div className="site-footer__bottom">
            <p className={`site-footer__legal ${dark ? "text-white/60" : "text-muted"}`}>
              2026 Kharis Ministries | All Rights Reserved | Charity Number 1139291
            </p>
            <nav className="site-footer__policies" aria-label="Policies">
              <Link href="/governance#privacy" className="site-footer__policy">
                Privacy Policy
              </Link>
              <span className="site-footer__policy-mark" aria-hidden="true" />
              <Link href="/cookies" className="site-footer__policy">
                Cookie Policy
              </Link>
              <span className="site-footer__policy-mark" aria-hidden="true" />
              <Link
                href="/governance#disclaimer"
                className="site-footer__policy site-footer__policy--note"
              >
                Disclaimer
              </Link>
            </nav>
            <EvangelicalAllianceMark />
          </div>
        </div>
      </div>
    </footer>
  );
}
