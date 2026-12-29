"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: "M3 13V8m5 5V3m5 10V6" },
  { href: "/orders", label: "All orders", icon: "M3 4h10M3 8h10M3 12h6" },
  { href: "/today", label: "Today's picks", icon: "m2.5 8.5 3.5 3.5 7.5-8" },
  { href: "/track", label: "Customer page", icon: "M8 8.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.5 5c.8-2 2.9-3 5.5-3s4.7 1 5.5 3" },
];

export function SideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Team">
      {LINKS.map(({ href, label, icon }) => (
        <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={icon} /></svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
