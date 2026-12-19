
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import Chat from "@/models/Chat";
import Message from "@/models/Messages";

type MessageSource = {
  source: number;
  chunkId: number;
  chunkIndex: number | null;
  startIndex: number | null;
  similarity: number;
  content: string;
};

function isValidSource(value: unknown): value is MessageSource {
  if (!value || typeof value !== "object") return false;

  const source = value as Record<string, unknown>;

  const isNullableInteger = (value: unknown) =>
    value === null ||
    (typeof value === "number" && Number.isInteger(value));

  return (
    typeof source.source === "number" &&
    Number.isInteger(source.source) &&
    typeof source.chunkId === "number" &&
    Number.isInteger(source.chunkId) &&
    isNullableInteger(source.chunkIndex) &&
    isNullableInteger(source.startIndex) &&
    typeof source.similarity === "number" &&
    Number.isFinite(source.similarity) &&
    typeof source.content === "string"
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId } = await params;

    // Validate chat ID
    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return NextResponse.json(
        { success: false, message: "Invalid chat ID" },
        { status: 400 }
      );
    }

    // Parse request body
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

    // Validate role
    if (role !== "user" && role !== "assistant") {
      return NextResponse.json(
        { success: false, message: "Invalid message role" },
        { status: 400 }
      );
    }

    // Validate content
    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Message content is required" },
        { status: 400 }
      );
    }

    if (content.length > 20000) {
      return NextResponse.json(
        { success: false, message: "Message is too long" },
        { status: 400 }
      );
    }

    // Validate sources when provided
    if (
      sources !== undefined &&
      (
        !Array.isArray(sources) ||
        !sources.every(isValidSource)
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid source information" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check whether the chat exists
    const chat = await Chat.findById(chatId).select("_id");

    if (!chat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    // Save message
    const message = await Message.create({
      chatId: chat._id,
      role,
      content: content.trim(),
      sources: role === "assistant" ? sources ?? [] : [],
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


export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ chatId: string }> }
) {
    try {
        const { chatId } = await params;
    
        // Validate chat ID
        if (!mongoose.Types.ObjectId.isValid(chatId)) {
            return NextResponse.json(
                { success: false, message: "Invalid chat ID" },
                { status: 400 }
            );
        }
    
        await connectDB();
    
        // Find the conversation
        const chat = await Chat.findById(chatId)
            .select("_id title documentId createdAt updatedAt")
            .lean();
    
        if (!chat) {
            return NextResponse.json(
                { success: false, message: "Chat not found" },
                { status: 404 }
            );
        }
    
        // Retrieve messages in chronological order
        const messages = await Message.find({
            chatId: chat._id,
        })
            .sort({ createdAt: 1, _id: 1 })
            .lean();
    
        // Format response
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
  