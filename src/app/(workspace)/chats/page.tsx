
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  Search,
  FileText,
  Clock3,
  RefreshCw,
  Loader2,
  ArrowUpRight,
  MessagesSquare,
} from "lucide-react";
import AppNavigation from "@/components/AppNavigation";

type ChatItem = {
  id: string;
  title: string;
  documentId: string;
  documentName: string;
  createdAt: string;
  updatedAt: string;
};

export default function ChatsPage() {
  const router = useRouter();

  const [chats, setChats] = useState<ChatItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadChats = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/chat");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load conversations"
        );
      }

      setChats(data.chats ?? []);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to load conversations"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChats();
  }, [loadChats]);

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return chats;

    return chats.filter(
      (chat) =>
        chat.title.toLowerCase().includes(query) ||
        chat.documentName.toLowerCase().includes(query)
    );
  }, [chats, searchQuery]);

  function openConversation(chat: ChatItem) {
    if (!chat.documentId) return;

    router.push(
      `/chat/${chat.documentId}?chatId=${chat.id}`
    );
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="flex h-dvh w-full
        flex-col overflow-hidden
        bg-[#09090b] text-white
        md:flex-row"
    >
      {/* <AppNavigation /> */}
      
      <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="w-full px-5 py-8 sm:px-8 lg:px-10">

          {/* Header */}
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-violet-400">
                <MessagesSquare size={16} />
                Workspace / Chat History
              </div>

              <h1 className="text-3xl font-semibold tracking-tight">
                Conversations
              </h1>

              <p className="mt-2 text-sm text-zinc-500">
                Continue your previous conversations across all documents.
              </p>
            </div>

            <button
              onClick={() => void loadChats()}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={isLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </header>

          {/* Summary */}
          <div className="mb-7 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10">
                <MessageSquare
                  size={21}
                  className="text-violet-400"
                />
              </div>

              <div>
                <p className="text-2xl font-semibold tabular-nums">
                  {chats.length}
                </p>
                <p className="text-xs text-zinc-500">
                  Total conversations
                </p>
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="mb-6 flex max-w-xl items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4">
            <Search size={17} className="text-zinc-500" />

            <input
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search conversations or documents..."
              className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
            />
          </div>

          {/* Conversation list */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-300">
                All conversations
              </h2>

              <span className="text-xs text-zinc-500">
                {filteredChats.length} results
              </span>
            </div>

            {isLoading ? (
              <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-zinc-500">
                <Loader2 size={18} className="animate-spin" />
                Loading conversations...
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
                <p className="text-sm text-red-300">{error}</p>

                <button
                  onClick={() => void loadChats()}
                  className="mt-4 text-sm text-violet-400 hover:text-violet-300"
                >
                  Try again
                </button>
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-20 text-center">
                <MessageSquare
                  size={30}
                  className="mx-auto mb-4 text-zinc-600"
                />

                <h3 className="font-medium text-zinc-300">
                  {searchQuery
                    ? "No matching conversations"
                    : "No conversations yet"}
                </h3>

                <p className="mt-2 text-sm text-zinc-500">
                  {searchQuery
                    ? "Try another search term."
                    : "Start chatting with one of your documents."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => openConversation(chat)}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-violet-500/30 hover:bg-white/[0.05] sm:p-5"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                      <MessageSquare
                        size={20}
                        className="text-violet-400"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-medium text-zinc-100">
                        {chat.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="flex min-w-0 items-center gap-1.5 text-xs text-zinc-500">
                          <FileText size={13} className="shrink-0" />
                          <span className="truncate">
                            {chat.documentName}
                          </span>
                        </span>

                        <span className="flex items-center gap-1.5 text-xs text-zinc-600">
                          <Clock3 size={13} />
                          {formatDate(chat.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="shrink-0 text-zinc-600 transition group-hover:text-violet-400"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

        </div>
      </main>
    </div>
  );
}
