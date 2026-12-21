import { NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";
import Document from "@/models/Document";

export async function GET() {
  try {
    // 1. Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectDB();

    // 2. Fetch only this user's documents
    const documents = await Document.find({
      userId: user.id,
    })
      .select(
        "originalName mimeType size status chunkCount createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    const formattedDocuments = documents.map((document) => ({
      id: document._id.toString(),
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      status: document.status,
      chunkCount: document.chunkCount,
      createdAt: document.createdAt,
    }));

    return NextResponse.json({
      success: true,
      documents: formattedDocuments,
    });
  } catch (error) {
    console.error("Document fetching failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch documents",
      },
      { status: 500 }
    );
  }
}