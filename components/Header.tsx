"use client";

import Link from "next/link";

const NAV_LINKS = [
  { href: "/pages/nifashion", label: "NI Fashion" },
  { href: "/pages/ehealthy", label: "eHealthy" },
  { href: "/pages/snowlotus", label: "Snow Lotus" },
  { href: "/pages/uslandreseller", label: "US Land Reseller" },
  { href: "/pages/embroidery", label: "Embroidery" },
];

export default function Header() {
  return (
    <header>
      {/* the logo floats on its own, so it doesn't set the navbar's height */}
      <Link
        href="/"
        className="fixed top-3 left-4 z-100 transition-transform duration-300 ease-brand hover:scale-105"
        aria-label="GlobalBeenco"
      >
        <img src="/images/logo_transparent.png" alt="GlobalBeenco" className="h-16 w-auto object-contain" />
      </Link>

      <nav
        className="liquid-glass fixed top-5 right-4 lg:right-auto lg:left-1/2 lg:-translate-x-1/2 z-100 flex w-max items-center gap-3 lg:gap-7 rounded-full py-1.5 pr-1.5 pl-1.5 md:pl-5 text-xs lg:text-sm font-medium whitespace-nowrap"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        }}
      >
        {NAV_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="relative hidden md:block py-1 group">
            {link.label}
            <span className="absolute left-0 bottom-0 h-0.5 w-0 bg-citrus transition-all duration-300 ease-brand group-hover:w-full" />
          </Link>
        ))}
        <Link
          href="/#contact"
          className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-cream transition-colors duration-300 ease-brand hover:bg-citrus hover:text-ink"
        >
          Contact Us
        </Link>
      </nav>
    </header>
  );
}
