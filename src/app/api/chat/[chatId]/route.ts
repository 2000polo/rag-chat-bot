import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";

import Chat from "@/models/Chat";
import Message from "@/models/Messages";
import "@/models/Document";

import Document from "@/models/Document";

type RouteContext = {
  params: Promise<{ chatId: string }>;
};

async function authenticateUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

function isValidChatId(chatId: string) {
  return mongoose.Types.ObjectId.isValid(chatId);
}

// Verify that the chat belongs to a document owned by this user.
async function getOwnedChat(chatId: string, userId: string) {
  const chat = await Chat.findById(chatId);

  if (!chat) {
    return null;
  }

  const document = await Document.findOne({
    _id: chat.documentId,
    userId,
  }).select("_id");

  if (!document) {
    return null;
  }

  return chat;
}

// Rename conversation
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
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

    if (!isValidChatId(chatId)) {
      return NextResponse.json(
        { success: false, message: "Invalid chat ID" },
        { status: 400 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const title =
      body && typeof body === "object" && "title" in body
        ? body.title
        : undefined;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Title must contain between 1 and 100 characters",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const chat = await getOwnedChat(chatId, user.id);

    if (!chat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    const updatedChat = await Chat.findOneAndUpdate(
      { _id: chat._id },
      { $set: { title: title.trim() } },
      { new: true, runValidators: true }
    ).select("_id title documentId createdAt updatedAt");

    if (!updatedChat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Conversation renamed successfully",
      chat: {
        id: updatedChat._id.toString(),
        title: updatedChat.title,
        documentId: updatedChat.documentId.toString(),
        createdAt: updatedChat.createdAt,
        updatedAt: updatedChat.updatedAt,
      },
    });
  } catch (error) {
    console.error("Chat renaming failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to rename conversation" },
      { status: 500 }
    );
  }
}

// Delete conversation and its messages
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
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

    if (!isValidChatId(chatId)) {
      return NextResponse.json(
        { success: false, message: "Invalid chat ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const session = await mongoose.startSession();

    let deleted = false;

    try {
      await session.withTransaction(async () => {
        const chat = await Chat.findById(chatId).session(session);

        if (!chat) {
          return;
        }

        const document = await Document.findOne({
          _id: chat.documentId,
          userId: user.id,
        })
          .select("_id")
          .session(session);

        if (!document) {
          return;
        }

        await Message.deleteMany(
          { chatId: chat._id },
          { session }
        );

        const result = await Chat.deleteOne(
          { _id: chat._id },
          { session }
        );

        deleted = result.deletedCount === 1;
      });
    } finally {
      await session.endSession();
    }

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Conversation and its messages deleted successfully",
      deletedChatId: chatId,
    });
  } catch (error) {
    console.error("Chat deletion failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete conversation" },
      { status: 500 }
    );
  }
}