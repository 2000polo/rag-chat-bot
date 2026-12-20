
"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import DocumentCard from "@/components/DocumentCard";
import ChatsCard from "@/components/ChatsCard";
import UploadDocArea from "@/components/UploadDocArea";

interface ChatSummary {
  id: string;
  title: string;
  documentId: string;
  documentName: string;
  createdAt: string;
  updatedAt: string;
}

interface UploadedDocument {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: string;
  chunkCount: number;
  createdAt: string;
}

export default function Home() {

  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  
  const recentDocuments = documents.slice(0, 4);
  
  const recentChats = chats.slice(0, 5);

  const fetchChats = async () => {
    try {
      setIsLoadingChats(true);
  
      const response = await fetch("/api/chat");
      const result = await response.json();
  
      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to fetch conversations"
        );
      }
  
      setChats(result.chats ?? []);
    } catch (error) {
      console.error("Chat fetching error:", error);
      toast.error("Unable to load conversations");
    } finally {
      setIsLoadingChats(false);
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#09090b] text-white md:flex-row">

      {/* <AppNavigation /> */}

      <main className="min-h-0 min-w-0
        flex-1
        overflow-x-hidden overflow-y-auto hide-scrollbar
      ">

        {/* Main content */}
        <section className="flex-1 px-6 md:px-10">

          {/* Dashboard statistics */}
          {/* <div className="mb-10 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[
              {
                label: "Total documents",
                value: documents.length,
                icon: Files,
                color: "text-violet-400",
              },
              {
                label: "Ready documents",
                value: readyDocuments,
                icon: CheckCircle2,
                color: "text-emerald-400",
              },
              {
                label: "Conversations",
                value: chats.length,
                icon: MessagesSquare,
                color: "text-blue-400",
              },
              {
                label: "Storage used",
                value: formatStorage(totalStorage),
                icon: HardDrive,
                color: "text-amber-400",
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm text-zinc-400">
                      {stat.label}
                    </span>

                    <Icon size={19} className={stat.color} />
                  </div>

                  <p className="text-2xl font-semibold tabular-nums">
                    {stat.value}
                  </p>
                </div>
              );
            })}

          </div> */}

          <UploadDocArea
            setDocuments={setDocuments}
            setIsLoadingDocuments={setIsLoadingDocuments}
          />

          {/* Recent conversations */}
          <div className="mt-12">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  Recent conversations
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  Continue where you left off.
                </p>
              </div>

              <Link
                href="/chats"
                className="flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
              >
                View all
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {isLoadingChats ? (
              <p className="text-sm text-zinc-500">
                Loading conversations...
              </p>
            ) : recentChats.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                No conversations yet. Start chatting with a document.
              </p>
            ) : (
              <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
                {recentChats.map((chat) => (
                  <ChatsCard key={chat.id} chat={chat} />
                ))}
              </div>
            )}
          </div>

          {/* Recent documents */}
          <div className="mt-12">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  Recent documents
                </h3>

                <p className="mt-1 text-sm text-zinc-500">
                  Your recently uploaded and processed files.
                </p>
              </div>

              <Link
                href="/documents"
                className="flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
              >
                View all
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {isLoadingDocuments ? (
              <div className="py-8 text-center text-sm text-zinc-500">
                Loading documents...
              </div>
            ) : recentDocuments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-8 text-center">
                <FileText
                  size={26}
                  className="mx-auto mb-3 text-zinc-600"
                />
                <p className="text-sm text-zinc-400">
                  No documents uploaded yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
                {recentDocuments.map((document) => {
                  const isReady = document.status === "ready";

                  return (
                    <DocumentCard
                      key={document.id}
                      document={document}
                      isReady={isReady}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <footer className="mt-20 border-t border-zinc-800 pt-6 flex justify-between text-xs text-zinc-600">
            <span>
              DocTalk AI · Your personal knowledge assistant
            </span>
            <span className="flex items-center gap-1">
              Powered by AI <ArrowUpRight size={13} />
            </span>
          </footer>
        </section>
      </main>
    </div>
  );
}
