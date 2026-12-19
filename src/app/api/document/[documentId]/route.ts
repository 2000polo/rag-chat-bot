
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import Chat from "@/models/Chat";
import Message from "@/models/Messages";
import { supabase } from "@/lib/supabase";

type RouteContext = {
  params: Promise<{ documentId: string }>;
};

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {

  try {
    const { documentId } = await params;

    // 1. Validate document ID
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid document ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // 2. Check whether the document exists
    const document = await Document.findById(documentId);

    if (!document) {
      return NextResponse.json(
        {
          success: false,
          message: "Document not found",
        },
        { status: 404 }
      );
    }

    // Prevent deletion while processing
    if (document.status === "processing") {
      return NextResponse.json(
        {
          success: false,
          message: "Document is currently being processed",
        },
        { status: 409 }
      );
    }

    // 3. Delete document chunks and embeddings from Supabase
    const { error: supabaseError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId);

    if (supabaseError) {
      throw new Error(
        `Failed to delete document vectors: ${supabaseError.message}`
      );
    }

    // 4. Delete MongoDB data in a transaction
    const mongoSession = await mongoose.startSession();

    try {
      await mongoSession.withTransaction(async () => {
        const currentDocument = await Document.findById(
          documentId
        ).session(mongoSession);

        if (!currentDocument) {
          return;
        }

        const chats = await Chat.find({
          documentId,
        })
          .select("_id")
          .session(mongoSession);

        const chatIds = chats.map((chat) => chat._id);

        if (chatIds.length > 0) {
          await Message.deleteMany(
            { chatId: { $in: chatIds } },
            { session: mongoSession }
          );
        }

        await Chat.deleteMany(
          { documentId },
          { session: mongoSession }
        );

        await Document.deleteOne(
          { _id: documentId },
          { session: mongoSession }
        );
      });
    } finally {
      await mongoSession.endSession();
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
        message:
          error instanceof Error
            ? error.message
            : "Failed to delete document",
      },
      { status: 500 }
    );
  }
}
