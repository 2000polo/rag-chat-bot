
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";

import Document from "@/models/Document";
import Chat from "@/models/Chat";

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const authClient = await createClient();

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse request
    const body = await request.json();
    const { documentId, title } = body;

    // Validate document ID
    if (
      !documentId ||
      typeof documentId !== "string" ||
      !mongoose.Types.ObjectId.isValid(documentId)
    ) {
      return NextResponse.json(
        { success: false, message: "Valid document ID is required" },
        { status: 400 }
      );
    }

    // Validate optional title
    if (
      title !== undefined &&
      (typeof title !== "string" || title.trim().length > 120)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid chat title" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify document ownership
    const document = await Document.findOne({
      _id: documentId,
      userId: user.id,
    })
      .select("originalName")
      .lean();

    if (!document) {
      return NextResponse.json(
        { success: false, message: "Document not found" },
        { status: 404 }
      );
    }

    // Create conversation
    const chat = await Chat.create({
      documentId,
      title: title?.trim() || "New conversation",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Chat created successfully",
        chat: {
          id: chat._id.toString(),
          documentId: chat.documentId.toString(),
          documentName: document.originalName,
          title: chat.title,
          createdAt: chat.createdAt,
          updatedAt: chat.updatedAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Chat creation failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create chat" },
      { status: 500 }
    );
  }
}
