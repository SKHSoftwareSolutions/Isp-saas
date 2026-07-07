import { LayoutDashboard, Users, FileText, Wifi, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/clients", label: "Clients", icon: Users },
  { href: "/app/billing", label: "Billing", icon: FileText },
  { href: "/app/network", label: "Network", icon: Wifi },
];
