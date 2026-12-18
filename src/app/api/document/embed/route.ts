
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateEmbedding } from "@/lib/embeddings";

export async function POST(request: NextRequest) {
  try {
    const { documentId } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { success: false, message: "Document ID is required" },
        { status: 400 }
      );
    }

    // 1. Fetch existing chunks from Supabase
    const { data: chunks, error: fetchError } = await supabase
      .from("document_chunks")
      .select("id, content")
      .eq("document_id", documentId)
      .order("id", { ascending: true });

    if (fetchError) throw fetchError;

    if (!chunks || chunks.length === 0) {
      return NextResponse.json(
        { success: false, message: "No chunks found for this document" },
        { status: 404 }
      );
    }

    let processedCount = 0;

    // 2. Process chunks in small batches
    const batchSize = 5;

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (chunk) => {
          // Generate embedding
          const embedding = await generateEmbedding(
            chunk.content,
            "RETRIEVAL_DOCUMENT"
          );

          // Update existing Supabase row
          const { error: updateError } = await supabase
            .from("document_chunks")
            .update({ embedding })
            .eq("id", chunk.id);

          if (updateError) throw updateError;

          processedCount++;
        })
      );
    }

    return NextResponse.json({
      success: true,
      message: "Embeddings generated and stored successfully",
      documentId,
      totalChunks: chunks.length,
      processedChunks: processedCount,
    });
  } catch (error) {
    console.error("Embedding generation failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to generate document embeddings" },
      { status: 500 }
    );
  }
}
