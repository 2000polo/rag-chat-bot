
"use client";

import {
    Menu,
    FileText,
} from "lucide-react";

interface ChatHeaderProps {
    documentName?: string;
    onMenuClick: () => void;
}

export default function ChatHeader({
    documentName,
    onMenuClick,
}: ChatHeaderProps) {
    return (
        <header
            className="
                sticky top-0 z-20 flex h-16 shrink-0
                items-center gap-3 border-b border-white/10
                bg-[#09090b]/95 px-4 backdrop-blur-xl
            "
        >
            {/* Mobile menu button */}
            <button
                type="button"
                onClick={onMenuClick}
                aria-label="Open sidebar"
                className="
                    flex h-9 w-9 shrink-0 items-center
                    justify-center rounded-lg text-zinc-400
                    transition hover:bg-white/5 hover:text-white
                    md:hidden
                "
            >
                <Menu size={21} />
            </button>

            {/* Document information */}
            <div className="flex min-w-0 items-center gap-3">
                <div
                    className="
                        flex h-9 w-9 shrink-0 items-center
                        justify-center rounded-lg bg-violet-500/10
                    "
                >
                    <FileText
                        size={18}
                        className="text-violet-400"
                    />
                </div>

                <div className="min-w-0">
                    <h1 className="truncate text-sm font-medium text-white">
                        {documentName || "Document conversation"}
                    </h1>

                    <p className="text-xs text-zinc-500">
                        Chat with your document
                    </p>
                </div>
            </div>
        </header>
    );
}
