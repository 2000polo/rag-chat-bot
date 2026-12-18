
import { NextRequest, NextResponse } from "next/server";
import { generateEmbedding } from "@/lib/embeddings";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const { question, documentId } = await request.json();

    // 1. Validate input
    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        { success: false, message: "Question is required" },
        { status: 400 }
      );
    }

    // 2. Generate query embedding
    const queryEmbedding = await generateEmbedding(
      question,
      "RETRIEVAL_QUERY"
    );

    // 3. Search relevant document chunks
    const { data: matches, error } = await supabase.rpc(
      "match_document_chunks",
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.3,
        match_count: 5,
        filter_document_id: documentId || null,
      }
    );

    if (error) throw error;

    // 4. Return search results
    return NextResponse.json({
      success: true,
      question,
      totalMatches: matches?.length || 0,
      results: (matches || []).map((match) => ({
        chunkId: match.id,
        content: match.content,
        metadata: match.metadata,
        similarity: match.similarity,
      })),
    });
  } catch (error) {
    console.error("Semantic search failed:", error);

    return NextResponse.json(
      { success: false, message: "Semantic search failed" },
      { status: 500 }
    );
  }
}
