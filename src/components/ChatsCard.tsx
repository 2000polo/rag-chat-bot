import { ArrowUpRight, MessageSquare } from 'lucide-react';
import Link from 'next/link';

interface ChatSummary {
    id: string;
    title: string;
    documentId: string;
    documentName: string;
    createdAt: string;
    updatedAt: string;
}

interface ChatsCardProps {
    chat: ChatSummary;
}

const ChatsCard = ({chat}: ChatsCardProps) => {
    return (
        <Link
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
    );
}

export default ChatsCard;
