
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
    FileText,
    Send,
    Sparkles,
    User,
    Bot,
    ChevronDown,
    ChevronUp,
    ExternalLink,
  } from "lucide-react";

type Source = {
    source: number;
    chunkId: number;
    chunkIndex: number | null;
    startIndex: number | null;
    similarity: number;
    content: string;
};
  
type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
    sources?: Source[];
};

export default function ChatContent() {

    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [expandedSources, setExpandedSources] = useState< Record<string, boolean> >({});

    const params = useParams();
    const documentId = params.documentId as string;

    const [question, setQuestion] = useState("");

    const messagesEndRef = useRef<HTMLDivElement>(null);    

    // This lets each AI response independently expand or collapse its sources.
    function toggleSources(messageId: string) {
        setExpandedSources((prev) => ({
          ...prev,
          [messageId]: !prev[messageId],
        }));
    }

    async function handleSendMessage() {
        const trimmedQuestion = question.trim();
      
        if (!trimmedQuestion || isLoading) return;
      
        const userMessage: Message = {
          id: crypto.randomUUID(),
          role: "user",
          content: trimmedQuestion,
        };
      
        setMessages((prev) => [...prev, userMessage]);
        setQuestion("");
        setIsLoading(true);
      
        try {
          const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              question: trimmedQuestion,
              documentId,
            }),
          });
      
          const data = await response.json();
      
          if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to generate answer");
          }
      
          const assistantMessage: Message = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.answer,
            sources: data.sources || [],
          };
      
          setMessages((prev) => [...prev, assistantMessage]);
        } catch (error) {
          console.error("Chat request failed:", error);
      
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: "assistant",
              content:
                error instanceof Error
                  ? `Sorry, ${error.message}`
                  : "Something went wrong. Please try again.",
            },
          ]);
        } finally {
          setIsLoading(false);
        }
    }

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
    }, [messages, isLoading]);

    return (
        <main className="flex h-dvh flex-col overflow-hidden bg-[#09090b] text-white">

            {/* Header */}
            <header className="sticky top-0 z-20 flex h-16 min-h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#09090b] px-6">
                <div className="flex items-center gap-3">
                <Sparkles className="text-violet-400" size={22} />
                <h1 className="text-lg font-semibold">DocTalk AI</h1>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <FileText size={16} className="text-violet-400" />
                <span className="text-sm text-zinc-300">
                    Selected document
                </span>
                </div>
            </header>

            {/* Chat area */}
            
            <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-8 hide-scrollbar">
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">

                    {/* Welcome screen */}
                    {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10">
                        <Sparkles size={28} className="text-violet-400" />
                        </div>

                        <h2 className="text-2xl font-semibold">
                        Ask your document anything
                        </h2>

                        <p className="mt-2 text-sm text-zinc-500">
                        Your document is ready. Ask a question to get started.
                        </p>

                        <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                        {[
                            "What are the key skills?",
                            "Summarize the experience",
                            "What projects are mentioned?",
                            "What is the educational background?",
                        ].map((item) => (
                            <button
                            key={item}
                            onClick={() => setQuestion(item)}
                            className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left text-sm text-zinc-300 transition hover:border-violet-500/50 hover:bg-violet-500/5"
                            >
                            {item}
                            </button>
                        ))}
                        </div>
                    </div>
                    )}

                    {/* Conversation messages */}
                    {messages.map((message) => (
                    <div
                        key={message.id}
                        className={`flex gap-3 ${
                        message.role === "user"
                            ? "flex-row-reverse"
                            : "flex-row"
                        }`}
                    >
                        {/* Avatar */}
                        <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            message.role === "user"
                            ? "bg-zinc-700"
                            : "bg-violet-500/15"
                        }`}
                        >
                        {message.role === "user" ? (
                            <User size={18} />
                        ) : (
                            <Bot size={18} className="text-violet-400" />
                        )}
                        </div>

                        {/* Message content */}
                        <div className="max-w-[85%] min-w-0">
                        <p className="mb-2 text-xs font-medium text-zinc-500">
                            {message.role === "user" ? "You" : "DocTalk AI"}
                        </p>

                        <div
                            className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
                            message.role === "user"
                                ? "bg-violet-600 text-white"
                                : "border border-white/10 bg-white/[0.03] text-zinc-200"
                            }`}
                        >
                            <div className="
                                break-words
                                text-sm leading-7
                                [&_p]:mb-3
                                [&_p:last-child]:mb-0
                                [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-semibold
                                [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold
                                [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:font-semibold
                                [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6
                                [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6
                                [&_li]:my-1
                                [&_strong]:font-semibold [&_strong]:text-white
                                [&_a]:text-violet-400 [&_a]:underline
                                [&_blockquote]:my-3 [&_blockquote]:border-l-2
                                [&_blockquote]:border-violet-500 [&_blockquote]:pl-4
                                [&_blockquote]:text-zinc-400
                                [&_pre]:my-3 [&_pre]:overflow-x-auto
                                [&_pre]:rounded-lg [&_pre]:bg-black/40 [&_pre]:p-4
                                [&_code]:rounded [&_code]:bg-black/30
                                [&_code]:px-1 [&_code]:text-violet-300
                                [&_pre_code]:bg-transparent [&_pre_code]:p-0
                                [&_table]:w-full [&_table]:border-collapse
                                [&_th]:border [&_th]:border-white/10
                                [&_th]:bg-white/5 [&_th]:p-2
                                [&_td]:border [&_td]:border-white/10
                                [&_td]:p-2
                                ">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {message.content}
                                </ReactMarkdown>
                            </div>
                        </div>

                        {/* Source citations */}
                        {message.role === "assistant" &&
                            message.sources &&
                            message.sources.length > 0 && (
                            <div className="mt-3">
                                <button
                                onClick={() => toggleSources(message.id)}
                                className="flex items-center gap-2 text-xs text-violet-400 hover:text-violet-300"
                                >
                                <FileText size={14} />
                                {message.sources.length} sources used

                                {expandedSources[message.id] ? (
                                    <ChevronUp size={14} />
                                ) : (
                                    <ChevronDown size={14} />
                                )}
                                </button>

                                {expandedSources[message.id] && (
                                <div className="mt-3 space-y-3">
                                    {message.sources.map((source) => (
                                    <div
                                        key={source.chunkId}
                                        className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                                    >
                                        <div className="mb-2 flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                                            <FileText
                                            size={14}
                                            className="text-violet-400"
                                            />
                                            Source {source.source}
                                        </div>

                                        <span className="text-xs text-zinc-500">
                                            {(
                                            source.similarity * 100
                                            ).toFixed(1)}% similarity
                                        </span>
                                        </div>

                                        <p className="whitespace-pre-wrap text-xs leading-6 text-zinc-400">
                                        {source.content}
                                        </p>
                                    </div>
                                    ))}
                                </div>
                                )}
                            </div>
                            )}
                        </div>
                    </div>
                    ))}

                    {/* Loading indicator */}
                    {isLoading && (
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15">
                        <Bot size={18} className="text-violet-400" />
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                        <p className="animate-pulse text-sm text-zinc-400">
                            DocTalk AI is thinking...
                        </p>
                        </div>
                    </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </section>


            {/* Input area */}
            <footer className="sticky bottom-0 z-20 w-full shrink-0 border-t border-white/10 bg-[#09090b] px-4 pb-6 pt-4">
                <div className="mx-auto flex max-w-3xl items-end gap-3 rounded-2xl border border-white/10 bg-[#18181b] p-3">
                <textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask anything about your document..."
                    rows={1}
                    className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-zinc-500"
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                    }}
                />

                <button
                    onClick={handleSendMessage}
                    disabled={isLoading || !question.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Send size={17} />
                </button>
                </div>

                <p className="mt-3 text-center text-xs text-zinc-600">
                AI-generated responses may contain inaccuracies.
                Verify important information with the original document.
                </p>
            </footer>
        </main>
    );
}
