import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";
import { supabase } from "@/lib/supabase";

import Document from "@/models/Document";
import Chat from "@/models/Chat";
import Message from "@/models/Messages";

type RouteContext = {
  params: Promise<{ documentId: string }>;
};

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Authenticate user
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

    // 2. Validate document ID
    const { documentId } = await params;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return NextResponse.json(
        { success: false, message: "Invalid document ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // 3. Verify document ownership
    const document = await Document.findOne({
      _id: documentId,
      userId: user.id,
    });

    if (!document) {
      return NextResponse.json(
        { success: false, message: "Document not found" },
        { status: 404 }
      );
    }

    if (document.status === "processing") {
      return NextResponse.json(
        {
          success: false,
          message: "Document is currently being processed",
        },
        { status: 409 }
      );
    }

    // 4. Delete only this user's vectors
    const { error: supabaseError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("user_id", user.id);

    if (supabaseError) {
      console.error("Vector deletion failed:", supabaseError);

      return NextResponse.json(
        { success: false, message: "Failed to delete document data" },
        { status: 500 }
      );
    }

    // 5. Delete MongoDB data
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const currentDocument = await Document.findOne({
          _id: documentId,
          userId: user.id,
        }).session(session);

        if (!currentDocument) {
          throw new Error("Document not found");
        }

        const chats = await Chat.find({
          documentId: currentDocument._id,
        })
          .select("_id")
          .session(session);

        const chatIds = chats.map((chat) => chat._id);

        if (chatIds.length > 0) {
          await Message.deleteMany(
            { chatId: { $in: chatIds } },
            { session }
          );
        }

        await Chat.deleteMany(
          { documentId: currentDocument._id },
          { session }
        );

        await Document.deleteOne(
          { _id: currentDocument._id, userId: user.id },
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      success: true,
      message:
        "Document, conversations, messages and embeddings deleted successfully",
      deletedDocumentId: documentId,
    });
  } catch (error) {
    console.error("Document deletion failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete document",
      },
      { status: 500 }
    );
  }
}