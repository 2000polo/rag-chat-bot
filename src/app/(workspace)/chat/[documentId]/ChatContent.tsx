
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
    FileText,
    Send,
    Sparkles,
    User,
    Bot,
    ChevronDown,
    ChevronUp,
} from "lucide-react";
import {
    useParams,
    useSearchParams,
    useRouter,
} from "next/navigation";

import ChatSidebar, { type ChatSummary } from "./ChatSidebar";
import ChatHeader from "@/components/ChatHeader";
  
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
    
    const [chats, setChats] = useState<ChatSummary[]>([]);
    const [isChatsLoading, setIsChatsLoading] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const router = useRouter();

    const params = useParams();
    const documentId = params.documentId as string;

    const [question, setQuestion] = useState("");

    const messagesEndRef = useRef<HTMLDivElement>(null);    

    const searchParams = useSearchParams();

    const existingChatId = searchParams.get("chatId");

    const [chatId, setChatId] = useState<string | null>(existingChatId);

    const [isHistoryLoading, setIsHistoryLoading] = useState(Boolean(existingChatId));

    // This lets each AI response independently expand or collapse its sources.
    function toggleSources(messageId: string) {
        setExpandedSources((prev) => ({
          ...prev,
          [messageId]: !prev[messageId],
        }));
    }

    async function saveMessage(
        activeChatId: string | null,
        payload: {
          role: "user" | "assistant";
          content: string;
          sources?: Source[];
        }
      ): Promise<string> {
        const response = await fetch(
          `/api/chat/${activeChatId}/messages`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
      
        const data = await response.json();
      
        if (!response.ok || !data.success || !data.data?.id) {
          throw new Error(
            data.message || "Failed to save message"
          );
        }
      
        return data.data.id;
    }
    
    async function handleSendMessage() {
        const trimmedQuestion = question.trim();
    
        if (!trimmedQuestion || isLoading || isHistoryLoading) {
            return;
        }
    
        const userMessage: Message = {
            id: crypto.randomUUID(),
            role: "user",
            content: trimmedQuestion,
        };
    
        setMessages((prev) => [...prev, userMessage]);
        setQuestion("");
        setIsLoading(true);
    
        let activeChatId = chatId;

        try {
            // 1. Create a new chat if one doesn't exist
            if (!activeChatId) {
                const createResponse = await fetch("/api/chat/create", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        documentId,
                        title: trimmedQuestion.slice(0, 60),
                    }),
                });
        
                const createData = await createResponse.json();
        
                if (
                !createResponse.ok ||
                    !createData.success ||
                    !createData.chat?.id
                ) {
                    throw new Error(
                        createData.message || "Failed to create chat"
                    );
                }
        
                activeChatId = createData.chat.id;
                setChatId(activeChatId);

                const newChat: ChatSummary = {
                    id: createData.chat.id,
                    documentId: createData.chat.documentId,
                    documentName: createData.chat.documentName,
                    title: createData.chat.title,
                    createdAt: createData.chat.createdAt,
                    updatedAt: createData.chat.createdAt,
                };
                  
                setChats((prev) => [
                    newChat,
                    ...prev.filter((chat) => chat.id !== newChat.id),
                ]);
            }

            // 2. Save the user's question
            const savedUserId = await saveMessage(activeChatId, {
                role: "user",
                content: trimmedQuestion,
            });
        
            // Replace temporary ID with MongoDB ID
            setMessages((prev) =>
                prev.map((message) =>
                    message.id === userMessage.id
                    ? { ...message, id: savedUserId }
                    : message
                )
            );
        
            // 3. Update URL for newly created conversations
            if (!existingChatId) {
                router.replace(
                `/chat/${documentId}?chatId=${activeChatId}`,
                { scroll: false }
                );
            }
        
            // 4. Generate the RAG response
            const chatResponse = await fetch("/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                question: trimmedQuestion,
                    documentId,
                }),
            });
        
            const chatData = await chatResponse.json();
        
            if (!chatResponse.ok || !chatData.success) {
                throw new Error(
                    chatData.message || "Failed to generate answer"
                );
            }
        
            // 5. Create the assistant message
            const assistantMessage: Message = {
                id: crypto.randomUUID(),
                role: "assistant",
                content: chatData.answer,
                sources: chatData.sources || [],
            };
        
            setMessages((prev) => [...prev, assistantMessage]);
        
            // 6. Save the assistant response and citations
            try {
                const savedAssistantId = await saveMessage(activeChatId, {
                    role: "assistant",
                    content: chatData.answer,
                    sources: chatData.sources || [],
                });
        
                // Replace temporary ID with MongoDB ID
                setMessages((prev) =>
                prev.map((message) =>
                    message.id === assistantMessage.id
                    ? { ...message, id: savedAssistantId }
                    : message
                )
                );
            } catch (saveError) {
                console.error("Assistant message saving failed:", saveError);
        
                // Keep the generated answer visible even if saving fails
                setMessages((prev) =>
                prev.map((message) =>
                    message.id === assistantMessage.id
                    ? {
                        ...message,
                        content:
                            message.content +
                            "\n\n*Note: This response could not be saved to chat history.*",
                        }
                    : message
                )
                );
            }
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

    function handleNewChat() {
        setMessages([]);
        setChatId(null);
        setQuestion("");
        setExpandedSources({});
        setIsSidebarOpen(false);
      
        router.push(`/chat/${documentId}`, {
          scroll: false,
        });
    }
      
    function handleSelectChat(selectedChatId: string) {
        const selectedChat = chats.find(
          (chat) => chat.id === selectedChatId
        );
      
        if (!selectedChat) {
          toast.error("Conversation not found");
          return;
        }
      
        if (!selectedChat.documentId) {
          toast.error("Associated document could not be found");
          return;
        }
      
        setIsSidebarOpen(false);
      
        if (
          selectedChatId === existingChatId &&
          selectedChat.documentId === documentId
        ) {
          return;
        }
      
        router.push(
          `/chat/${selectedChat.documentId}?chatId=${selectedChatId}`,
          { scroll: false }
        );
    }

    async function handleRenameChat(
        targetChatId: string,
        title: string
      ) {
        try {
          const response = await fetch(
            `/api/chat/${targetChatId}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ title }),
            }
          );
      
          const data = await response.json();
      
          if (!response.ok || !data.success) {
            throw new Error(
              data.message || "Failed to rename conversation"
            );
          }
      
          setChats((prev) =>
            prev.map((chat) =>
              chat.id === targetChatId
                ? {
                    ...chat,
                    title: data.chat.title,
                    updatedAt: data.chat.updatedAt,
                  }
                : chat
            )
          );
      
          toast.success("Conversation renamed");
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to rename conversation"
          );
      
          throw error;
        }
    }

    async function handleDeleteChat(targetChatId: string) {
      
        try {
          const response = await fetch(
            `/api/chat/${targetChatId}`,
            {
              method: "DELETE",
            }
          );
      
          const data = await response.json();
      
          if (!response.ok || !data.success) {
            throw new Error(
              data.message || "Failed to delete conversation"
            );
          }
      
          // Remove the conversation from the sidebar
          setChats((prev) =>
            prev.filter((chat) => chat.id !== targetChatId)
          );
      
          // If the deleted chat is currently active,
          // return to a new conversation
          if (targetChatId === chatId) {
            setChatId(null);
            setMessages([]);
            setQuestion("");
            setExpandedSources({});
      
            router.replace(`/chat/${documentId}`, {
              scroll: false,
            });
          }
      
          toast.success("Conversation deleted");
        } catch (error) {
          console.error("Chat deletion failed:", error);
      
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to delete conversation"
          );

          throw error;
        }
    }


    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
    }, [messages, isLoading]);

    useEffect(() => {
        if (!existingChatId) {
            setChatId(null);
            return;
        }
      
        let cancelled = false;
      
        async function loadChatHistory() {
          try {
            setIsHistoryLoading(true);
      
            const response = await fetch(
              `/api/chat/${existingChatId}/messages`
            );
      
            const data = await response.json();
      
            if (!response.ok || !data.success) {
              throw new Error(
                data.message || "Failed to load conversation"
              );
            }
      
            // Ensure the conversation belongs to this document
            if (data.chat.documentId !== documentId) {
              throw new Error(
                "This conversation does not belong to this document"
              );
            }
      
            if (cancelled) return;
      
            setChatId(data.chat.id);
      
            setMessages(
                data.messages.map((message: Message) => ({
                    id: message.id,
                    role: message.role,
                    content: message.content,
                    sources: message.sources ?? [],
                }))
            );
          } catch (error) {
            if (!cancelled) {
                console.error("Chat history loading failed:", error);
            }
          } finally {
            if (!cancelled) {
                setIsHistoryLoading(false);
            }
          }
        }
      
        loadChatHistory();
      
        return () => {
          cancelled = true;
        };
    }, [existingChatId, documentId]);

    useEffect(() => {
        const controller = new AbortController();
      
        async function fetchChats() {
          try {
            setIsChatsLoading(true);
      
            const response = await fetch(
              `/api/chat`,
              { signal: controller.signal }
            );
      
            const data = await response.json();
      
            if (!response.ok || !data.success) {
              throw new Error(
                data.message || "Failed to load conversations"
              );
            }
      
            setChats(data.chats || []);
          } catch (error) {
            if (
              error instanceof Error &&
              error.name !== "AbortError"
            ) {
              console.error("Chat list loading failed:", error);
            }
          } finally {
            if (!controller.signal.aborted) {
              setIsChatsLoading(false);
            }
          }
        }
      
        fetchChats();
      
        return () => controller.abort();
    }, [documentId]);

    return (
        <main className="flex h-dvh flex-col overflow-hidden bg-[#09090b] text-white md:flex-row">
            
            {/* <AppNavigation /> */}
            
            {/* Mobile sidebar overlay */}
            {isSidebarOpen && (
                <button
                aria-label="Close sidebar overlay"
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 z-30 bg-black/60 md:hidden"
                />
            )}

            {/* Sidebar */}
            <ChatSidebar
                chats={chats}
                activeChatId={existingChatId}
                isLoading={isChatsLoading}
                isMobileOpen={isSidebarOpen}
                onNewChat={handleNewChat}
                onSelectChat={handleSelectChat}
                onClose={() => setIsSidebarOpen(false)}
                onRenameChat={handleRenameChat}
                onDeleteChat={handleDeleteChat}
            />
            
            {/* Main chat panel */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                {/* Header */}
                {/* <header className="sticky top-0 z-20 flex h-16 min-h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#09090b] px-6">
                    <div className="flex items-center gap-3">
                    <Sparkles className="text-violet-400" size={22} />
                    <button
                        onClick={() => setIsSidebarOpen(true)}
                        className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 md:hidden"
                        aria-label="Open sidebar"
                        >
                        <Menu size={20} />
                    </button>
                    <h1 className="text-lg font-semibold">DocTalk AI</h1>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <FileText size={16} className="text-violet-400" />
                    <span className="text-sm text-zinc-300">
                        Selected document
                    </span>
                    </div>
                </header> */}
                <ChatHeader
                    documentName={
                        chats.find(
                            (chat) => chat.id === (chatId ?? existingChatId)
                        )?.documentName
                    }
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                {/* Chat area */}
                <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-8 hide-scrollbar">
                    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">

                        {/* Welcome screen */}
                        {messages.length === 0 && !isHistoryLoading && (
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

                        { isHistoryLoading && (
                            <div className="py-10 text-center text-sm text-zinc-500">
                                Loading conversation...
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
            </div>
        </main>
    );
}
