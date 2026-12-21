
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";

import Chat from "@/models/Chat";
import Document from "@/models/Document";
import Message from "@/models/Messages";

type RetrievalMetadata = {
  semanticRank: number | null;
  keywordRank: number | null;
  fusedScore: number;
};

type RawSource = {
  id?: number;
  chunkId?: number;
  content: string;
  similarity: number;
  metadata?: {
    chunkIndex?: number | null;
    startIndex?: number | null;
  };
  source?: number;
  chunkIndex?: number | null;
  startIndex?: number | null;
  retrieval?: RetrievalMetadata;
};

function normalizeSources(sources: unknown[]) {
  return sources.map((item, index) => {
    const source = item as RawSource;

    return {
      source: source.source ?? index + 1,
      chunkId: source.chunkId ?? source.id,
      chunkIndex:
        source.chunkIndex ?? source.metadata?.chunkIndex ?? null,
      startIndex:
        source.startIndex ?? source.metadata?.startIndex ?? null,
      similarity: source.similarity,
      content: source.content,
      ...(source.retrieval && {
        retrieval: {
          semanticRank: source.retrieval.semanticRank,
          keywordRank: source.retrieval.keywordRank,
          fusedScore: source.retrieval.fusedScore,
        },
      }),
    };
  });
}

function isValidSource(value: unknown): value is RawSource {
  if (!value || typeof value !== "object") return false;

  const source = value as Record<string, unknown>;

  const chunkId = source.chunkId ?? source.id;

  const metadata =
    source.metadata && typeof source.metadata === "object"
      ? (source.metadata as Record<string, unknown>)
      : {};

  const chunkIndex =
    source.chunkIndex ?? metadata.chunkIndex ?? null;

  const startIndex =
    source.startIndex ?? metadata.startIndex ?? null;

  const isNullableInteger = (value: unknown) =>
    value === null ||
    (typeof value === "number" && Number.isInteger(value));

  const retrieval = source.retrieval as
  | Record<string, unknown>
  | undefined;

  const isValidRetrieval =
    retrieval === undefined ||
  (
    retrieval !== null &&
    typeof retrieval === "object" &&
    (
      retrieval.semanticRank === null ||
      (typeof retrieval.semanticRank === "number" &&
        Number.isInteger(retrieval.semanticRank))
    ) &&
    (
      retrieval.keywordRank === null ||
      (typeof retrieval.keywordRank === "number" &&
        Number.isInteger(retrieval.keywordRank))
    ) &&
    typeof retrieval.fusedScore === "number" &&
    Number.isFinite(retrieval.fusedScore)
  );

  return (
    typeof chunkId === "number" &&
    Number.isInteger(chunkId) &&
    typeof source.content === "string" &&
    typeof source.similarity === "number" &&
    Number.isFinite(source.similarity) &&
    isNullableInteger(chunkIndex) &&
    isNullableInteger(startIndex) &&
    isValidRetrieval
  );
}

async function authenticateUser() {
  const authClient = await createClient();

  const {
    data: { user },
    error,
  } = await authClient.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

async function getOwnedChat(chatId: string, userId: string) {
  const chat = await Chat.findById(chatId)
    .select("_id documentId title createdAt updatedAt")
    .lean();

  if (!chat) return null;

  const document = await Document.findOne({
    _id: chat.documentId,
    userId,
  })
    .select("_id")
    .lean();

  if (!document) return null;

  return chat;
}

// SAVE MESSAGE
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const user = await authenticateUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { chatId } = await params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return NextResponse.json(
        { success: false, message: "Invalid chat ID" },
        { status: 400 }
      );
    }

    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const { role, content, sources } = body;

    if (role !== "user" && role !== "assistant") {
      return NextResponse.json(
        { success: false, message: "Invalid message role" },
        { status: 400 }
      );
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.length > 20000
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid message content" },
        { status: 400 }
      );
    }

    if (
      sources !== undefined &&
      (!Array.isArray(sources) ||
        !sources.every(isValidSource))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid source information" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify chat and document ownership
    const chat = await getOwnedChat(chatId, user.id);

    if (!chat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    // Convert RAG sources to MongoDB schema format
    const normalizedSources =
      role === "assistant" && Array.isArray(sources)
        ? normalizeSources(sources)
        : [];

    const message = await Message.create({
      chatId: chat._id,
      role,
      content: content.trim(),
      sources: normalizedSources,
    });

    await Chat.findByIdAndUpdate(
      chatId,
      { $set: { updatedAt: message.createdAt } },
      { timestamps: false }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Message saved successfully",
        data: {
          id: message._id.toString(),
          chatId: message.chatId.toString(),
          role: message.role,
          content: message.content,
          sources: message.sources,
          createdAt: message.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Message saving failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to save message" },
      { status: 500 }
    );
  }
}

// GET CONVERSATION HISTORY
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const user = await authenticateUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { chatId } = await params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return NextResponse.json(
        { success: false, message: "Invalid chat ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify chat and document ownership
    const chat = await getOwnedChat(chatId, user.id);

    if (!chat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    const messages = await Message.find({
      chatId: chat._id,
    })
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    const formattedMessages = messages.map((message) => ({
      id: message._id.toString(),
      chatId: message.chatId.toString(),
      role: message.role,
      content: message.content,
      sources: message.sources ?? [],
      createdAt: message.createdAt,
    }));

    return NextResponse.json({
      success: true,
      chat: {
        id: chat._id.toString(),
        title: chat.title,
        documentId: chat.documentId.toString(),
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
      },
      messages: formattedMessages,
    });
  } catch (error) {
    console.error("Message retrieval failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve messages" },
      { status: 500 }
    );
  }
}
