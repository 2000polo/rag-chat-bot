
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import { splitText } from "@/lib/chunk-text";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const { documentId } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { success: false, message: "Document ID is required" },
        { status: 400 }
      );
    }

    // 1. Fetch document from MongoDB
    await connectDB();

    const document = await Document.findById(documentId);

    if (!document) {
      return NextResponse.json(
        { success: false, message: "Document not found" },
        { status: 404 }
      );
    }

    if (!document.extractedText?.trim()) {
      return NextResponse.json(
        { success: false, message: "Document has no extracted text" },
        { status: 422 }
      );
    }

    // 2. Split extracted text
    const chunks = await splitText(document.extractedText);

    if (chunks.length === 0) {
      return NextResponse.json(
        { success: false, message: "No chunks generated" },
        { status: 422 }
      );
    }

    // 3. Remove previous chunks to prevent duplicates
    const { error: deleteError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId);

    if (deleteError) {
      throw deleteError;
    }

    // 4. Prepare and insert chunks in batches
    const chunkRecords = chunks.map((chunk) => ({
      document_id: documentId,
      content: chunk.content,
      metadata: {
        chunkIndex: chunk.index,
        startIndex: chunk.startIndex,
      },
    }));

    const batchSize = 100;

    for (let i = 0; i < chunkRecords.length; i += batchSize) {
      const batch = chunkRecords.slice(i, i + batchSize);

      const { error: insertError } = await supabase
        .from("document_chunks")
        .insert(batch);

      if (insertError) {
        // Clean up partially inserted chunks
        await supabase
          .from("document_chunks")
          .delete()
          .eq("document_id", documentId);

        throw insertError;
      }
    }

    // 5. Update MongoDB chunk count
    document.chunkCount = chunks.length;
    await document.save();

    // 6. Return processing summary
    return NextResponse.json({
      success: true,
      message: "Document successfully chunked and stored",
      document: {
        id: documentId,
        originalName: document.originalName,
        totalChunks: chunks.length,
      },
    });
  } catch (error) {
    console.error("Chunking and storage failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to chunk and store document" },
      { status: 500 }
    );
  }
}
