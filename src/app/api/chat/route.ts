
import { NextRequest, NextResponse } from "next/server";
import { generateEmbedding } from "@/lib/embeddings";
import { generateAnswer } from "@/lib/generate-answer";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const { question, documentId } = await request.json();

    // 1. Validate input
    if (
      !question ||
      typeof question !== "string" ||
      !question.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Question is required" },
        { status: 400 }
      );
    }

    if (!documentId || typeof documentId !== "string") {
      return NextResponse.json(
        { success: false, message: "Document ID is required" },
        { status: 400 }
      );
    }

    // 2. Generate question embedding
    const queryEmbedding = await generateEmbedding(
      question,
      "RETRIEVAL_QUERY"
    );

    // 3. Retrieve relevant chunks
    const { data: matches, error } = await supabase.rpc(
      "match_document_chunks",
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.3,
        match_count: 5,
        filter_document_id: documentId,
      }
    );

    if (error) throw error;

    // 4. Handle cases where no relevant chunks are found
    if (!matches || matches.length === 0) {
      return NextResponse.json({
        success: true,
        answer: "I couldn't find relevant information in this document to answer your question.",
        sources: [],
      });
    }

    // 5. Construct context from retrieved chunks
    const context = matches
      .map(
        (match: any, index: number) =>
          `[Source ${index + 1}]\n${match.content}`
      )
      .join("\n\n");

    // 6. Generate answer using Gemini
    const answer = await generateAnswer({
      question,
      context,
    });

    // 7. Prepare source references
    const sources = matches.map((match: any, index: number) => ({
      source: index + 1,
      chunkId: match.id,
      chunkIndex: match.metadata?.chunkIndex ?? null,
      startIndex: match.metadata?.startIndex ?? null,
      similarity: match.similarity,
      content: match.content,
    }));

    // 8. Return final response
    return NextResponse.json({
      success: true,
      question,
      answer,
      sources,
    });
  } catch (error) {
    console.error("Chat API failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to generate an answer" },
      { status: 500 }
    );
  }
}
