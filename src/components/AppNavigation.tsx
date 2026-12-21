
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BrainCircuit,
  House,
  Files,
  MessageSquare,
} from "lucide-react";
import LogoutButton from "./auth/LogoutButton";

export const navigationItems = [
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
    label: "Chats",
    href: "/chats",
    icon: MessageSquare,
  },
];

export default function AppNavigation() {
  const pathname = usePathname();

  const isChatPage = pathname.startsWith("/chat/");

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Desktop Sidebar */}
      {/* Desktop Sidebar - Minimal Icon Navigation */}
      <aside className={`
        hidden h-dvh w-16 shrink-0 flex-col
        items-center border-r border-white/10
        bg-[#111113] py-3 lg:flex
      `}
      >
        {/* Brand */}
        <Link
          href="/"
          aria-label="DocTalk AI home"
          className="mb-10"
        >
          <div className="
            flex h-11 w-11 items-center justify-center
            rounded-xl bg-violet-500/15
          ">
            <BrainCircuit
              size={22}
              className="text-violet-400"
            />
          </div>
        </Link>

        {/* Navigation */}
        <nav className="flex flex-col gap-3">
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
                  flex h-11 w-11 items-center justify-center
                  rounded-xl transition
                  ${
                    active
                      ? "bg-violet-500/15 text-violet-400"
                      : "text-zinc-500 hover:bg-white/5 hover:text-white"
                  }
                `}
              >
                <Icon size={20} />
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="mt-auto flex flex-col items-center gap-3">
          <LogoutButton compact />
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-xs font-semibold text-violet-400">
            DT
          </div>
        </div>
      </aside>

      {/* Tablet Navigation Rail */}
      <aside className="
        hidden h-dvh w-[72px] shrink-0 flex-col
        items-center border-r border-white/10
        bg-[#111113] py-5 md:flex lg:hidden
      ">
        <Link href="/" aria-label="DocTalk AI home" className="mb-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15">
            <BrainCircuit size={22} className="text-violet-400" />
          </div>
        </Link>

        <nav className="flex flex-col gap-3">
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
                  flex h-11 w-11 items-center justify-center
                  rounded-xl transition
                  ${
                    active
                      ? "bg-violet-500/15 text-violet-400"
                      : "text-zinc-500 hover:bg-white/5 hover:text-white"
                  }
                `}
              >
                <Icon size={20} />
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-xs font-semibold text-violet-400">
          DT
        </div>
      </aside>

      {/* Mobile Header */}
      {!isChatPage && (
        <header className="flex h-14 items-center justify-between border-b border-white/10 bg-[#111113] px-4 md:hidden">
          <Link href="/" className="flex items-center gap-2">
            <BrainCircuit size={22} className="text-violet-400" />
            <span className="font-semibold text-white">DocTalk AI</span>
          </Link>

          <LogoutButton compact />
        </header>
      )}

      {/* Mobile Bottom Navigation */}
      {
        !isChatPage && (
          <nav className="
            fixed inset-x-0 bottom-0 z-50
            flex items-center justify-around
            border-t border-white/10 bg-[#111113]/95
            px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]
            backdrop-blur-xl md:hidden
          ">
            {navigationItems.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`
                    flex min-w-0 flex-1 flex-col
                    items-center gap-1 rounded-lg py-1
                    text-[10px] transition
                    ${
                      active
                        ? "text-violet-400"
                        : "text-zinc-500"
                    }
                  `}
                >
                  <Icon size={20} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )
      }
    </>
  );
}
  