"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(href + "/");
}

export function DesktopNavLinks({ anyRouterOffline }: { anyRouterOffline: boolean }) {
  const pathname = usePathname();

  return (
    <>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 outline-teal ${
              active ? "bg-teal-tint text-teal-dark" : "text-sub"
            }`}
          >
            <Icon size={17} /> {label}
            {href === "/app/network" && anyRouterOffline && (
              <span className="ml-auto w-2 h-2 rounded-full bg-red" title="A router is offline" />
            )}
          </Link>
        );
      })}
    </>
  );
}

export function MobileNavLinks() {
  const pathname = usePathname();

  return (
    <>
      {NAV_ITEMS.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              active ? "bg-teal-tint text-teal-dark" : "text-sub"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </>
  );
}
