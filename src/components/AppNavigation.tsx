
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BrainCircuit,
  House,
  Files,
  MessageSquare,
} from "lucide-react";

const navigationItems = [
  {
    label: "Dashboard",
    href: "/",
    icon: House,
  },
  {
    label: "Documents",
    href: "/documents",
    icon: Files,
  },
  {
    label: "Chat History",
    href: "/chats",
    icon: MessageSquare,
  },
];

export default function AppNavigation() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="
      z-20 flex h-14 w-full shrink-0 items-center
      justify-between border-b border-white/10
      bg-[#111113] px-4

      md:h-dvh md:w-16 md:flex-col
      md:justify-start md:gap-8
      md:border-b-0 md:border-r
      md:px-0 md:py-5
    ">

      {/* Brand */}
      <Link
        href="/"
        aria-label="DocTalk AI home"
        className="flex items-center gap-2"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15">
          <BrainCircuit
            size={21}
            className="text-violet-400"
          />
        </div>

        <span className="font-semibold text-white md:hidden">
          DocTalk AI
        </span>
      </Link>

      {/* Navigation */}
      <nav className="
        flex items-center gap-2
        md:flex-col md:gap-3
      ">
        {navigationItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`
                flex h-10 items-center gap-2
                rounded-xl px-3 transition

                md:h-11 md:w-11
                md:justify-center md:px-0

                ${
                  active
                    ? "bg-violet-500/15 text-violet-400"
                    : "text-zinc-500 hover:bg-white/5 hover:text-white"
                }
              `}
            >
              <Icon size={20} />

              <span className="text-sm md:hidden">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop footer brand indicator */}
      <div className="hidden flex-1 md:block" />

      <div
        className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-xs font-semibold text-violet-400 md:flex"
        title="DocTalk AI"
      >
        DT
      </div>

    </aside>
  );
}
