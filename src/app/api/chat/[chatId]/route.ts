
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import Chat from "@/models/Chat";
import Message from "@/models/Messages";

type RouteContext = {
  params: Promise<{ chatId: string }>;
};

async function validateChatId(chatId: string) {
  return mongoose.Types.ObjectId.isValid(chatId);
}

// Rename conversation
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { chatId } = await params;

    if (!(await validateChatId(chatId))) {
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

    const chat = await Chat.findByIdAndUpdate(
      chatId,
      { $set: { title: title.trim() } },
      { new: true, runValidators: true }
    ).select("_id title documentId createdAt updatedAt");

    if (!chat) {
      return NextResponse.json(
        { success: false, message: "Chat not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Conversation renamed successfully",
      chat: {
        id: chat._id.toString(),
        title: chat.title,
        documentId: chat.documentId.toString(),
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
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
    const { chatId } = await params;

    if (!(await validateChatId(chatId))) {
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

        if (!chat) return;

        await Message.deleteMany(
          { chatId: chat._id },
          { session }
        );

        await Chat.deleteOne(
          { _id: chat._id },
          { session }
        );

        deleted = true;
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
