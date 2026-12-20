import { BrainCircuit, Files, House, MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Workspace navigation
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
        label: "Chats",
        href: "/chats",
        icon: MessageSquare,
    },
];

interface NavigationRail {
    onClose?: () => void;
}

export default function NavigationRail({
    onClose
}: NavigationRail) {

    const pathname = usePathname();

    function isActive(href: string) {
        if (href === "/") {
            return pathname === "/";
        }

        return pathname === href || pathname.startsWith(`${href}/`);
    }

    return (
        <aside
            className="
                flex h-full w-16 shrink-0
                flex-col items-center
                border-r border-white/10
                bg-[#111113] py-3
                md:hidden
            "
        >
            {/* Brand */}
            <Link
                href="/"
                aria-label="DocTalk AI home"
                onClick={onClose}
                className="mb-10"
            >
                <div
                    className="
                        flex h-11 w-11 items-center
                        justify-center rounded-xl
                        bg-violet-500/15
                    "
                >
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
                            aria-current={
                                active ? "page" : undefined
                            }
                            onClick={onClose}
                            className={`
                                flex h-11 w-11
                                items-center justify-center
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
            <div
                className="
                    mt-auto flex h-9 w-9
                    items-center justify-center
                    rounded-xl border border-white/10
                    text-xs font-semibold text-violet-400
                "
            >
                DT
            </div>
        </aside>
    )
}