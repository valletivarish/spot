"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, MapPin, Plus, Users, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  home: Home, "map-pin": MapPin, plus: Plus, users: Users, "message-circle": MessageCircle,
};

const ITEMS = [
  { id: "home", label: "Home", icon: "home", href: "/" },
  { id: "spots", label: "Spots", icon: "map-pin", href: "/spots" },
  { id: "create", label: "Create", icon: "plus", href: "/create" },
  { id: "groups", label: "Groups", icon: "users", href: "/groups" },
  { id: "chats", label: "Chats", icon: "message-circle", href: "/chats" },
];

export function BottomNav() {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] border-t border-line bg-surface/90 backdrop-blur-xl">
      <div className="grid grid-cols-5 px-2 py-1.5">
        {ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item.href);
          if (item.id === "create") {
            return (
              <Link key={item.id} href={item.href} className="flex items-center justify-center">
                <motion.span
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  className="grid size-12 -translate-y-3 place-items-center rounded-2xl bg-coral text-white shadow-[var(--shadow-md)]"
                >
                  <Icon size={24} strokeWidth={2.5} />
                </motion.span>
              </Link>
            );
          }
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors",
                active ? "text-coral" : "text-ink-faint"
              )}
            >
              <motion.span animate={{ scale: active ? 1.12 : 1, y: active ? -1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 24 }}>
                <Icon size={22} strokeWidth={active ? 2.5 : 2} />
              </motion.span>
              {item.label}
              {active && <motion.span layoutId="navdot" className="absolute -bottom-0.5 h-1 w-1.5 rounded-full bg-coral" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
