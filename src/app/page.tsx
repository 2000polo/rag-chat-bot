
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Upload,
  Sparkles,
  ArrowUpRight,
  Loader2,
  Files,
  CheckCircle2,
  MessagesSquare,
  HardDrive,
} from "lucide-react";
import { toast } from "sonner";
import AppNavigation from "@/components/AppNavigation";
import Link from "next/link";
import DocumentDecorations from "@/components/DocumentDecorations";

// interface UploadedDocument {
//   id: string;
//   originalName: string;
//   size: number;
//   status: string;
// }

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

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedDocument, setUploadedDocument] = useState<UploadedDocument | null>(null);

  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(true);

  const readyDocuments = documents.filter(
    (document) => document.status === "ready"
  ).length;
  
  const totalStorage = documents.reduce(
    (total, document) => total + document.size,
    0
  );
  
  const recentDocuments = documents.slice(0, 4);
  
  const recentChats = chats.slice(0, 5);

  // function to upload a file
  const uploadFile = async (file?: File) => {
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error("Unsupported file format", {
        description: "Please select a PDF, DOCX or TXT file.",
      });
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      toast.error("Invalid file size", {
        description: "File must be between 1 byte and 10 MB.",
      });
      return;
    }

    setIsUploading(true);
    setUploadedDocument(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/document/upload", {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      console.log("Upload API status:", response.status);
      console.log("Upload API response:", result);

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || `Upload failed (${response.status})`
        );
      }
      setUploadedDocument(result.document);

      await fetchDocuments();

      toast.success("Document uploaded and processed successfully", {
        description: `${file.name} is ready to chat with.`,
      }); 
    } catch (error) {
      console.error("Upload error:", error);

      toast.error("Upload failed", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      });
      await fetchDocuments();
    } finally {
      setIsUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // function to fetch documents
  const fetchDocuments = async () => {
    try {
      setIsLoadingDocuments(true);
  
      const response = await fetch("/api/document");
      const result = await response.json();
  
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch documents");
      }
  
      setDocuments(result.documents);
    } catch (error) {
      console.error("Document fetching error:", error);
      toast.error("Unable to load documents");
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    uploadFile(event.target.files?.[0]);
  };

  const handleDrop = (
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    setIsDragging(false);

    uploadFile(event.dataTransfer.files?.[0]);
  };

  const formatFileSize = (bytes: number) => {
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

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

  const formatStorage = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
  
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  useEffect(() => {
    fetchDocuments();
    fetchChats();
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#09090b] text-white md:flex-row">

      <AppNavigation />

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


          <section className="
            cyber-pattern
          ">
            {/* Decorative document icons */}
            {/* <DocumentDecorations /> */}

            <header className="py-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
              <span>Workspace</span>
              <span>/</span>
              <span className="text-violet-400">Overview</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white">
              Welcome to DocTalk AI
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Your personal knowledge workspace. Upload documents,
              ask questions and discover insights from your files.
            </p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            {isUploading ? "Processing..." : "Upload document"}
          </button>
        </header>

            <div className="max-w-3xl mx-auto pb-16">

            
              
              {/* Welcome section */}
              <div className="text-center mb-10">
                <div className="inline-flex p-4 rounded-2xl bg-violet-500/10 text-violet-400 mb-5">
                  <Sparkles size={32} />
                </div>

                <h2 className="text-3xl font-semibold mb-3">
                  Chat with your documents
                </h2>

                <p className="text-zinc-400 leading-relaxed">
                  Upload your documents and let AI help you
                  understand, explore and find information
                  within them.
                </p>
              </div>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Upload area */}
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border border-dashed rounded-2xl p-10 text-center bg-zinc-900/50 transition-colors ${
                  isDragging
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-zinc-700 hover:border-violet-500"
                }`}
              >
                <div className="inline-flex p-4 bg-zinc-800 rounded-xl mb-4">
                  {isUploading ? (
                    <Loader2
                      size={26}
                      className="text-violet-400 animate-spin"
                    />
                  ) : (
                    <Upload
                      size={26}
                      className="text-violet-400"
                    />
                  )}
                </div>

                <h3 className="font-medium mb-2">
                  {isUploading
                    ? "Uploading and processing your document..."
                    : "Upload your document"
                  }
                </h3>

                <p className="text-sm text-zinc-500 mb-5">
                  {isUploading
                    ? "Extracting text, creating chunks and generating embeddings. Please wait."
                    : "Drag and drop your file here, or browse"
                  }
                </p>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="bg-violet-600 hover:bg-violet-500 px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {isUploading ? "Processing document..." : "Choose a file"}
                </button>

                <p className="text-xs text-zinc-600 mt-4">
                  Maximum file size: 10 MB
                </p>
              </div>

              {/* Supported formats */}
              <div className="grid grid-cols-3 gap-4 mt-6">
                {["PDF", "DOCX", "TXT"].map((format) => (
                  <div
                    key={format}
                    className="border border-zinc-800 rounded-xl p-4 text-center"
                  >
                    <FileText
                      size={22}
                      className="mx-auto mb-2 text-zinc-500"
                    />
                    <span className="text-sm text-zinc-400">
                      {format}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-10 flex justify-center">
                <p className="text-xs text-zinc-600 flex items-center gap-2">
                  <Search size={14} />
                  Your documents will be searchable using AI
                </p>
              </div>
            </div>
          </section>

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
              <div className="grid gap-3 md:grid-cols-2">
                {recentChats.map((chat) => (
                  <Link
                    key={chat.id}
                    href={`/chat/${chat.documentId}?chatId=${chat.id}`}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-violet-500/30 hover:bg-white/[0.05]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                      <MessageSquare
                        size={18}
                        className="text-violet-400"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {chat.title}
                      </p>

                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {chat.documentName}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={16}
                      className="shrink-0 text-zinc-600"
                    />
                  </Link>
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
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {recentDocuments.map((document) => {
                  const isReady = document.status === "ready";

                  return (
                    <article
                      key={document.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-violet-500/30 hover:bg-white/[0.05]"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10">
                          <FileText
                            size={20}
                            className="text-violet-400"
                          />
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            isReady
                              ? "bg-emerald-500/10 text-emerald-400"
                              : document.status === "failed"
                                ? "bg-red-500/10 text-red-400"
                                : "bg-amber-500/10 text-amber-400"
                          }`}
                        >
                          {document.status}
                        </span>
                      </div>

                      <h4
                        title={document.originalName}
                        className="truncate text-sm font-medium text-zinc-200"
                      >
                        {document.originalName}
                      </h4>

                      <div className="mt-3 space-x-2 text-xs text-zinc-500 flex divide-x [&>p]:pr-2">
                        <p>{formatStorage(document.size)}</p>
                        <p>{document.chunkCount} chunks</p>
                        <p>{formatDate(document.createdAt)}</p>
                      </div>

                      {isReady ? (
                        <Link
                          href={`/chat/${document.id}`}
                          className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-white"
                        >
                          <MessageSquare size={14} />
                          Open chat
                        </Link>
                      ) : (
                        <div className="mt-4 rounded-lg bg-white/[0.03] px-3 py-2 text-center text-xs text-zinc-500">
                          {document.status === "failed"
                            ? "Processing failed"
                            : "Not ready for chat"}
                        </div>
                      )}
                    </article>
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
