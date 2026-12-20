import { FileText, MessageSquare } from "lucide-react";
import Link from "next/link";

interface DocumentCardType{
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    status: string;
    chunkCount: number;
    createdAt: string;
}

interface DocumentCardProp {
    document: DocumentCardType;
    isReady: boolean
}

const DocumentCard = ({
    document,
    isReady
}: DocumentCardProp) => {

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
}

export default DocumentCard;
