
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Document from "@/models/Document";

export async function GET() {
  try {
    await connectDB();

    const documents = await Document.find()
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
