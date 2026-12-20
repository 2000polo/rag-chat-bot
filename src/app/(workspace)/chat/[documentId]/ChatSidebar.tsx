
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
    MessageSquare,
    Plus,
    Clock3,
    PanelLeftClose,
    Search,
    MoreHorizontal,
    Pencil,
    Trash2,
    Check,
    X,
    BrainCircuit,
    House,
    Files,
} from "lucide-react";
import NavigationRail from "@/components/NavigationRail";

export type ChatSummary = {
    id: string;
    title: string;
    documentId: string;
    documentName: string;
    createdAt: string;
    updatedAt: string;
};

interface ChatSidebarProps {
    chats: ChatSummary[];
    activeChatId: string | null;
    isLoading: boolean;
    isMobileOpen: boolean;
    onNewChat: () => void;
    onSelectChat: (chatId: string) => void;
    onClose: () => void;
    onRenameChat: (
        chatId: string,
        title: string
    ) => Promise<void>;
    onDeleteChat: (chatId: string) => Promise<void>;
}

type ChatGroupLabel =
    | "Today"
    | "Yesterday"
    | "Previous 7 Days"
    | "Older";

function getChatGroup(updatedAt: string): ChatGroupLabel {
    const date = new Date(updatedAt);

    if (Number.isNaN(date.getTime())) {
        return "Older";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    if (date >= today) return "Today";
    if (date >= yesterday) return "Yesterday";
    if (date >= sevenDaysAgo) return "Previous 7 Days";

    return "Older";
}

export default function ChatSidebar({
    chats,
    activeChatId,
    isLoading,
    isMobileOpen,
    onNewChat,
    onSelectChat,
    onClose,
    onRenameChat,
    onDeleteChat,
}: ChatSidebarProps) {

    const [searchQuery, setSearchQuery] = useState("");
    const [editingChatId, setEditingChatId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState("");
    const [openMenuChatId, setOpenMenuChatId] = useState<string | null>(null);

    const [chatPendingDeletion, setChatPendingDeletion] =
        useState<ChatSummary | null>(null);

    const [isDeletingChat, setIsDeletingChat] = useState(false);

    // Filter conversations
    const filteredChats = chats.filter((chat) => {
        const query = searchQuery.toLowerCase().trim();

        return (
            chat.title.toLowerCase().includes(query) ||
            chat.documentName.toLowerCase().includes(query)
        );
    });

    // Group conversations by date
    const groupLabels: ChatGroupLabel[] = [
        "Today",
        "Yesterday",
        "Previous 7 Days",
        "Older",
    ];

    const groupedChats = groupLabels
        .map((label) => ({
            label,
            chats: filteredChats.filter(
                (chat) => getChatGroup(chat.updatedAt) === label
            ),
        }))
        .filter((group) => group.chats.length > 0);

    // Rename handlers
    function startRename(chat: ChatSummary) {
        setEditingChatId(chat.id);
        setEditingTitle(chat.title);
        setOpenMenuChatId(null);
    }

    function cancelRename() {
        setEditingChatId(null);
        setEditingTitle("");
    }

    async function saveRename(chatId: string) {
        const trimmedTitle = editingTitle.trim();

        if (!trimmedTitle) return;

        try {
            await onRenameChat(chatId, trimmedTitle);
            cancelRename();
        } catch (error) {
            console.error("Rename failed:", error);
        }
    }

    // Delete handler
    async function confirmDeleteChat() {
        if (!chatPendingDeletion || isDeletingChat) return;

        setIsDeletingChat(true);

        try {
            await onDeleteChat(chatPendingDeletion.id);
            setChatPendingDeletion(null);
        } catch (error) {
            console.error("Conversation deletion failed:", error);
        } finally {
            setIsDeletingChat(false);
        }
    }

    // Mobile navigation handlers
    function handleNewChat() {
        onNewChat();
        onClose();
    }

    function handleSelectChat(chatId: string) {
        onSelectChat(chatId);
        onClose();
    }

    return (
        <>
            {/* Mobile drawer overlay is managed by ChatContent */}

            <div
                className={`
                    fixed inset-y-0 left-0 z-40
                    flex h-dvh w-[22rem] max-w-[95vw]
                    bg-[#111113]
                    transition-transform duration-200
                    md:static md:z-auto md:h-full md:w-72
                    md:max-w-none md:translate-x-0
                    ${
                        isMobileOpen
                            ? "translate-x-0"
                            : "-translate-x-full"
                    }
                `}
            >

                {/* =====================================
                    MOBILE NAVIGATION RAIL
                ===================================== */}

                <NavigationRail 
                    onClose={onClose}
                />


                {/* =====================================
                    CONVERSATION HISTORY SIDEBAR
                ===================================== */}

                <aside
                    className="
                        flex h-full min-w-0 flex-1
                        flex-col border-r border-white/10
                        bg-[#111113]
                    "
                >

                    {/* Sidebar header */}
                    <div
                        className="
                            flex h-16 shrink-0
                            items-center justify-between
                            border-b border-white/10 px-4
                        "
                    >
                        <h3 className="font-medium text-white">
                            Conversations
                        </h3>

                        <button
                            onClick={onClose}
                            className="
                                rounded-lg p-2
                                text-zinc-400 hover:bg-white/5
                                md:hidden
                            "
                            aria-label="Close sidebar"
                        >
                            <PanelLeftClose size={18} />
                        </button>
                    </div>

                    {/* New conversation */}
                    <div className="p-4">
                        <button
                            onClick={handleNewChat}
                            className="
                                flex w-full items-center
                                justify-center gap-2
                                rounded-xl bg-violet-600
                                px-4 py-3 text-sm font-medium
                                text-white transition
                                hover:bg-violet-500
                            "
                        >
                            <Plus size={17} />
                            New conversation
                        </button>
                    </div>

                    {/* Search */}
                    <div className="px-4 pb-8">
                        <div
                            className="
                                flex items-center gap-2
                                rounded-xl border border-white/10
                                bg-white/[0.03] px-3
                            "
                        >
                            <Search
                                size={16}
                                className="shrink-0 text-zinc-500"
                            />

                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) =>
                                    setSearchQuery(e.target.value)
                                }
                                placeholder="Search conversations..."
                                className="
                                    h-10 min-w-0 flex-1
                                    bg-transparent text-sm
                                    text-white outline-none
                                    placeholder:text-zinc-600
                                "
                            />

                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery("")}
                                    className="
                                        text-zinc-500
                                        hover:text-white
                                    "
                                    aria-label="Clear search"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Conversation history */}
                    <div
                        className="
                            hide-scrollbar min-h-0 flex-1
                            overflow-y-auto px-2 pb-4
                        "
                    >
                        <div
                            className="
                                mb-3 flex items-center gap-2
                                px-3 text-xs font-medium
                                uppercase tracking-wider
                                text-zinc-500
                            "
                        >
                            <Clock3 size={13} />
                            Recent conversations
                        </div>

                        {isLoading ? (
                            <p className="px-2 py-4 text-sm text-zinc-500">
                                Loading conversations...
                            </p>
                        ) : filteredChats.length === 0 ? (
                            <div className="px-2 py-8 text-center">
                                <MessageSquare
                                    size={22}
                                    className="mx-auto mb-3 text-zinc-600"
                                />

                                <p className="text-sm text-zinc-400">
                                    {searchQuery
                                        ? "No matching conversations"
                                        : "No conversations yet"}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {groupedChats.map((group) => (
                                    <section key={group.label}>
                                        <p
                                            className="
                                                mb-1 px-3 text-xs
                                                font-medium text-zinc-500
                                            "
                                        >
                                            {group.label}
                                        </p>

                                        <div className="space-y-1">
                                            {group.chats.map((chat) => {
                                                const isChatActive =
                                                    chat.id === activeChatId;

                                                const isEditing =
                                                    chat.id === editingChatId;

                                                return (
                                                    <div
                                                        key={chat.id}
                                                        className={`
                                                            group relative rounded-xl
                                                            ${
                                                                isChatActive
                                                                    ? "border border-violet-500/20 bg-violet-500/10"
                                                                    : "border border-transparent hover:bg-white/5"
                                                            }
                                                        `}
                                                    >
                                                        {isEditing ? (
                                                            <div className="p-2">
                                                                <input
                                                                    autoFocus
                                                                    maxLength={100}
                                                                    value={editingTitle}
                                                                    onChange={(e) =>
                                                                        setEditingTitle(
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    onKeyDown={(e) => {
                                                                        if (
                                                                            e.key === "Enter"
                                                                        ) {
                                                                            e.preventDefault();
                                                                            void saveRename(
                                                                                chat.id
                                                                            );
                                                                        }

                                                                        if (
                                                                            e.key === "Escape"
                                                                        ) {
                                                                            cancelRename();
                                                                        }
                                                                    }}
                                                                    className="
                                                                        w-full rounded-lg
                                                                        border border-violet-500/40
                                                                        bg-black/30 px-2 py-2
                                                                        text-sm text-white
                                                                        outline-none
                                                                    "
                                                                />

                                                                <div className="mt-2 flex justify-end gap-2">
                                                                    <button
                                                                        onClick={cancelRename}
                                                                        className="
                                                                            rounded-md p-1.5
                                                                            text-zinc-400
                                                                            hover:bg-white/10
                                                                        "
                                                                        aria-label="Cancel rename"
                                                                    >
                                                                        <X size={15} />
                                                                    </button>

                                                                    <button
                                                                        onClick={() =>
                                                                            void saveRename(
                                                                                chat.id
                                                                            )
                                                                        }
                                                                        disabled={
                                                                            !editingTitle.trim()
                                                                        }
                                                                        className="
                                                                            rounded-md
                                                                            bg-violet-600
                                                                            p-1.5 text-white
                                                                            hover:bg-violet-500
                                                                            disabled:opacity-40
                                                                        "
                                                                        aria-label="Save rename"
                                                                    >
                                                                        <Check size={15} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-1 p-1">
                                                                {/* Conversation */}
                                                                <button
                                                                    onClick={() =>
                                                                        handleSelectChat(
                                                                            chat.id
                                                                        )
                                                                    }
                                                                    title={chat.title}
                                                                    aria-current={
                                                                        isChatActive
                                                                            ? "page"
                                                                            : undefined
                                                                    }
                                                                    className="
                                                                        flex min-w-0 flex-1
                                                                        items-start gap-3
                                                                        rounded-lg px-2 py-1
                                                                        text-left
                                                                    "
                                                                >
                                                                    <div className="min-w-0 flex-1">
                                                                        <p
                                                                            className="
                                                                                truncate text-sm
                                                                                font-medium
                                                                                text-zinc-200
                                                                            "
                                                                        >
                                                                            {chat.title}
                                                                        </p>

                                                                        <div
                                                                            className="
                                                                                flex min-w-0
                                                                                items-center gap-1.5
                                                                            "
                                                                        >
                                                                            <span
                                                                                className="
                                                                                    truncate text-xs
                                                                                    text-violet-400/80
                                                                                "
                                                                            >
                                                                                {chat.documentName}
                                                                            </span>

                                                                            <span className="shrink-0 text-zinc-600">
                                                                                ·
                                                                            </span>

                                                                            <span
                                                                                className="
                                                                                    shrink-0 text-xs
                                                                                    text-zinc-600
                                                                                "
                                                                            >
                                                                                {getChatGroup(
                                                                                    chat.updatedAt
                                                                                ) === "Today"
                                                                                    ? new Date(
                                                                                        chat.updatedAt
                                                                                    ).toLocaleTimeString(
                                                                                        [],
                                                                                        {
                                                                                            hour: "2-digit",
                                                                                            minute: "2-digit",
                                                                                        }
                                                                                    )
                                                                                    : new Date(
                                                                                        chat.updatedAt
                                                                                    ).toLocaleDateString()}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </button>

                                                                {/* Conversation menu */}
                                                                <div className="relative shrink-0">
                                                                    <button
                                                                        onClick={() =>
                                                                            setOpenMenuChatId(
                                                                                (current) =>
                                                                                    current ===
                                                                                    chat.id
                                                                                        ? null
                                                                                        : chat.id
                                                                            )
                                                                        }
                                                                        className="
                                                                            mr-1 rounded-lg p-2
                                                                            text-zinc-500
                                                                            opacity-100 transition
                                                                            hover:bg-white/10
                                                                            hover:text-white
                                                                            md:opacity-0
                                                                            md:group-hover:opacity-100
                                                                            md:group-focus-within:opacity-100
                                                                        "
                                                                        aria-label="Conversation options"
                                                                        aria-expanded={
                                                                            openMenuChatId ===
                                                                            chat.id
                                                                        }
                                                                    >
                                                                        <MoreHorizontal size={17} />
                                                                    </button>

                                                                    {openMenuChatId ===
                                                                        chat.id && (
                                                                        <div
                                                                            className="
                                                                                absolute right-0
                                                                                top-full z-50 mt-1
                                                                                w-40 rounded-xl
                                                                                border border-white/10
                                                                                bg-[#202023] p-1
                                                                                shadow-xl
                                                                            "
                                                                        >
                                                                            <button
                                                                                onClick={() =>
                                                                                    startRename(
                                                                                        chat
                                                                                    )
                                                                                }
                                                                                className="
                                                                                    flex w-full
                                                                                    items-center gap-2
                                                                                    rounded-lg px-3 py-2
                                                                                    text-left text-sm
                                                                                    text-zinc-300
                                                                                    hover:bg-white/5
                                                                                    hover:text-white
                                                                                "
                                                                            >
                                                                                <Pencil size={14} />
                                                                                Rename
                                                                            </button>

                                                                            <button
                                                                                onClick={() => {
                                                                                    setChatPendingDeletion(
                                                                                        chat
                                                                                    );
                                                                                    setOpenMenuChatId(
                                                                                        null
                                                                                    );
                                                                                }}
                                                                                className="
                                                                                    flex w-full
                                                                                    items-center gap-2
                                                                                    rounded-lg px-3 py-2
                                                                                    text-left text-sm
                                                                                    text-red-400
                                                                                    hover:bg-red-500/10
                                                                                "
                                                                            >
                                                                                <Trash2 size={14} />
                                                                                Delete
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Sidebar footer */}
                    <div className="shrink-0 border-t border-white/10 p-4">
                        <p className="text-xs text-zinc-600">
                            DocTalk AI · Document Assistant
                        </p>
                    </div>
                </aside>
            </div>

            {/* =====================================
                DELETE CONFIRMATION DIALOG
            ===================================== */}

            {chatPendingDeletion && (
                <div
                    className="
                        fixed inset-0 z-[100]
                        flex items-center justify-center
                        bg-black/70 p-4 backdrop-blur-sm
                    "
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !isDeletingChat
                        ) {
                            setChatPendingDeletion(null);
                        }
                    }}
                >
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-chat-title"
                        aria-describedby="delete-chat-description"
                        className="
                            w-full max-w-sm rounded-2xl
                            border border-white/10
                            bg-[#18181b] p-5 shadow-2xl
                        "
                    >
                        <div
                            className="
                                mb-4 flex h-11 w-11
                                items-center justify-center
                                rounded-xl bg-red-500/10
                            "
                        >
                            <Trash2
                                size={20}
                                className="text-red-400"
                            />
                        </div>

                        <h2
                            id="delete-chat-title"
                            className="text-lg font-semibold text-white"
                        >
                            Delete conversation?
                        </h2>

                        <p
                            id="delete-chat-description"
                            className="mt-2 text-sm leading-6 text-zinc-400"
                        >
                            Are you sure you want to delete{" "}
                            <span className="font-medium text-zinc-200">
                                "{chatPendingDeletion.title}"
                            </span>
                            ? This will permanently remove the conversation
                            and its messages.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() =>
                                    setChatPendingDeletion(null)
                                }
                                disabled={isDeletingChat}
                                className="
                                    rounded-lg border border-white/10
                                    px-4 py-2 text-sm text-zinc-300
                                    hover:bg-white/5 disabled:opacity-50
                                "
                            >
                                Cancel
                            </button>

                            <button
                                onClick={() => void confirmDeleteChat()}
                                disabled={isDeletingChat}
                                className="
                                    rounded-lg bg-red-600 px-4 py-2
                                    text-sm font-medium text-white
                                    hover:bg-red-500
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50
                                "
                            >
                                {isDeletingChat
                                    ? "Deleting..."
                                    : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
