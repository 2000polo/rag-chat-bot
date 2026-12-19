
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  RefreshCw,
  MessageSquare,
  Upload,
  Files,
  HardDrive,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import AppNavigation from "@/components/AppNavigation";

type DocumentStatus =
  | "uploaded"
  | "processing"
  | "ready"
  | "failed";

type DocumentItem = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: DocumentStatus;
  chunkCount: number;
  createdAt: string;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusDetails(status: DocumentStatus) {
  switch (status) {
    case "ready":
      return {
        label: "Ready",
        icon: CheckCircle2,
        className: "bg-emerald-500/10 text-emerald-400",
      };

    case "processing":
      return {
        label: "Processing",
        icon: Loader2,
        className: "bg-blue-500/10 text-blue-400",
      };

    case "failed":
      return {
        label: "Failed",
        icon: AlertCircle,
        className: "bg-red-500/10 text-red-400",
      };

    default:
      return {
        label: "Uploaded",
        icon: Clock3,
        className: "bg-amber-500/10 text-amber-400",
      };
  }
}

export default function DocumentsPage() {
    const [documents, setDocuments] = useState<DocumentItem[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [documentPendingDeletion, setDocumentPendingDeletion] = useState<DocumentItem | null>(null);

    const [isDeletingDocument, setIsDeletingDocument] = useState(false);

    const loadDocuments = useCallback(async () => {
        try {
        setIsLoading(true);
        setError("");

        const response = await fetch("/api/document");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
            data.message || "Failed to load documents"
            );
        }

        setDocuments(data.documents ?? []);
        } catch (error) {
        setError(
            error instanceof Error
            ? error.message
            : "Something went wrong"
        );
        } finally {
        setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDocuments();
    }, [loadDocuments]);

    async function handleDeleteDocument() {
        if (!documentPendingDeletion || isDeletingDocument) {
          return;
        }
      
        const targetDocument = documentPendingDeletion;
      
        try {
          setIsDeletingDocument(true);
      
          const response = await fetch(
            `/api/document/${targetDocument.id}`,
            {
              method: "DELETE",
            }
          );
      
          const data = await response.json();
      
          if (!response.ok || !data.success) {
            throw new Error(
              data.message || "Failed to delete document"
            );
          }
      
          // Remove the deleted document from local state
          setDocuments((prev) =>
            prev.filter((document) => document.id !== targetDocument.id)
          );
      
          setDocumentPendingDeletion(null);
      
          toast.success("Document deleted successfully");
        } catch (error) {
          console.error("Document deletion failed:", error);
      
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to delete document"
          );
        } finally {
          setIsDeletingDocument(false);
        }
    }

    const filteredDocuments = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) return documents;

        return documents.filter((document) =>
        document.originalName.toLowerCase().includes(query)
        );
    }, [documents, searchQuery]);

    const totalStorage = documents.reduce(
        (total, document) => total + document.size,
        0
    );

    const readyCount = documents.filter(
        (document) => document.status === "ready"
    ).length;

    return (
        <div className="flex h-dvh w-full
            flex-col overflow-hidden
            bg-[#09090b] text-white
            md:flex-row
        ">

            <AppNavigation />

            <main className="h-full min-h-0 min-w-0
                w-full flex-1
                overflow-x-hidden overflow-y-auto hide-scrollbar"
            >
                <div className="w-full px-5 py-8 sm:px-8 lg:px-10">

                    {/* Header */}
                    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-violet-400">
                        <Files size={16} />
                        Document library
                        </div>

                        <h1 className="text-3xl font-semibold tracking-tight">
                        Your documents
                        </h1>

                        <p className="mt-2 text-sm text-zinc-500">
                        Manage your uploaded documents and start conversations.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                        onClick={() => void loadDocuments()}
                        disabled={isLoading}
                        className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                        >
                        <RefreshCw
                            size={15}
                            className={isLoading ? "animate-spin" : ""}
                        />
                        Refresh
                        </button>

                        <Link
                        href="/"
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
                        >
                        <Upload size={16} />
                        Upload document
                        </Link>
                    </div>
                    </header>

                    {/* Statistics */}
                    <section className="mb-8 grid gap-4 sm:grid-cols-3">

                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                        <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm text-zinc-400">
                            Total documents
                        </span>
                        <Files size={19} className="text-violet-400" />
                        </div>

                        <p className="text-2xl font-semibold tabular-nums">
                        {documents.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                        <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm text-zinc-400">
                            Ready for chat
                        </span>
                        <CheckCircle2 size={19} className="text-emerald-400" />
                        </div>

                        <p className="text-2xl font-semibold tabular-nums">
                        {readyCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                        <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm text-zinc-400">
                            Total file size
                        </span>
                        <HardDrive size={19} className="text-blue-400" />
                        </div>

                        <p className="text-2xl font-semibold tabular-nums">
                        {formatFileSize(totalStorage)}
                        </p>
                    </div>

                    </section>

                    {/* Search */}
                    <section className="mb-6">
                    <div className="flex max-w-xl items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4">
                        <Search size={18} className="text-zinc-500" />

                        <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search documents..."
                        className="h-12 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
                        />
                    </div>
                    </section>

                    {/* Document listing */}
                    <section>
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-sm font-medium text-zinc-300">
                        All documents
                        </h2>

                        <span className="text-xs text-zinc-500">
                        {filteredDocuments.length} documents
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-zinc-500">
                        <Loader2 size={18} className="animate-spin" />
                        Loading your documents...
                        </div>
                    ) : error ? (
                        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
                        <AlertCircle className="mx-auto mb-3 text-red-400" />

                        <p className="text-sm text-zinc-300">{error}</p>

                        <button
                            onClick={() => void loadDocuments()}
                            className="mt-4 text-sm text-violet-400 hover:text-violet-300"
                        >
                            Try again
                        </button>
                        </div>
                    ) : filteredDocuments.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 py-20 text-center">
                        <FileText
                            size={32}
                            className="mx-auto mb-4 text-zinc-600"
                        />

                        <h3 className="font-medium text-zinc-300">
                            {searchQuery
                            ? "No matching documents"
                            : "No documents uploaded yet"}
                        </h3>

                        <p className="mt-2 text-sm text-zinc-500">
                            {searchQuery
                            ? "Try another search term."
                            : "Upload your first document to get started."}
                        </p>

                        {!searchQuery && (
                            <Link
                            href="/"
                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm text-white hover:bg-violet-500"
                            >
                            <Upload size={15} />
                            Upload document
                            </Link>
                        )}
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {filteredDocuments.map((document) => {
                            const status = getStatusDetails(document.status);
                            const StatusIcon = status.icon;

                            return (
                            <article
                                key={document.id}
                                className="group flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-violet-500/30 hover:bg-white/[0.05]"
                            >
                                {/* Card header */}
                                <div className="mb-5 flex items-start justify-between gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                                    <FileText
                                    size={21}
                                    className="text-violet-400"
                                    />
                                </div>

                                <div
                                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${status.className}`}
                                >
                                    <StatusIcon size={13} />
                                    {status.label}
                                </div>
                                </div>

                                {/* File information */}
                                <h3
                                title={document.originalName}
                                className="truncate text-base font-medium text-zinc-100"
                                >
                                {document.originalName}
                                </h3>

                                <p className="mt-2 text-xs text-zinc-500">
                                {formatFileSize(document.size)}
                                {" · "}
                                {formatDate(document.createdAt)}
                                </p>

                                {/* Processing information */}
                                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-500">
                                <span>
                                    {document.chunkCount} chunks
                                </span>

                                <span className="uppercase">
                                    {document.mimeType === "application/pdf"
                                    ? "PDF"
                                    : document.mimeType.includes("wordprocessingml")
                                        ? "DOCX"
                                        : "TXT"}
                                </span>
                                </div>

                                {/* Actions */}
                                <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                                    <Link
                                        href={`/chat/${document.id}`}
                                        aria-disabled={document.status !== "ready"}
                                        tabIndex={document.status !== "ready" ? -1 : 0}
                                        className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                                        document.status === "ready"
                                            ? "bg-violet-600 text-white hover:bg-violet-500"
                                            : "pointer-events-none cursor-not-allowed bg-white/5 text-zinc-600"
                                        }`}
                                    >
                                        <MessageSquare size={15} />
                                        {document.status === "ready"
                                        ? "Open chat"
                                        : "Not ready"}
                                    </Link>

                                    <button
                                        onClick={() => setDocumentPendingDeletion(document)}
                                        disabled={
                                        document.status === "processing" ||
                                        isDeletingDocument
                                        }
                                        title="Delete document"
                                        aria-label={`Delete ${document.originalName}`}
                                        className="flex items-center justify-center rounded-xl border border-white/10 px-4 text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            </article>
                            );
                        })}
                        </div>
                    )}
                    </section>

                </div>

                {/* Deletion Dialog box */}
                {documentPendingDeletion && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                    if (
                        event.target === event.currentTarget &&
                        !isDeletingDocument
                    ) {
                        setDocumentPendingDeletion(null);
                    }
                    }}
                >
                    <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-document-title"
                    aria-describedby="delete-document-description"
                    className="w-full max-w-md rounded-2xl border border-white/10 bg-[#18181b] p-6 shadow-2xl"
                    >
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
                        <Trash2 size={22} className="text-red-400" />
                    </div>

                    <div className="flex items-start justify-between gap-3">
                        <div>
                        <h2
                            id="delete-document-title"
                            className="text-lg font-semibold text-white"
                        >
                            Delete document?
                        </h2>

                        <p
                            id="delete-document-description"
                            className="mt-2 text-sm leading-6 text-zinc-400"
                        >
                            You're about to permanently delete:
                        </p>

                        <p className="mt-2 break-all text-sm font-medium text-zinc-200">
                            {documentPendingDeletion.originalName}
                        </p>
                        </div>

                        <button
                        onClick={() => setDocumentPendingDeletion(null)}
                        disabled={isDeletingDocument}
                        aria-label="Close confirmation"
                        className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-white disabled:opacity-40"
                        >
                        <X size={17} />
                        </button>
                    </div>

                    <div className="mt-4 rounded-xl bg-red-500/5 p-3">
                        <p className="text-xs leading-5 text-red-300">
                        This will also permanently remove all associated
                        conversations, messages, citations, chunks and embeddings.
                        This action cannot be undone.
                        </p>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                        onClick={() => setDocumentPendingDeletion(null)}
                        disabled={isDeletingDocument}
                        className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:bg-white/5 disabled:opacity-50"
                        >
                        Cancel
                        </button>

                        <button
                        onClick={() => void handleDeleteDocument()}
                        disabled={isDeletingDocument}
                        className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                        <Trash2 size={15} />
                        {isDeletingDocument ? "Deleting..." : "Delete document"}
                        </button>
                    </div>
                    </div>
                </div>
                )}
            </main>

        </div>
        
    );
}
