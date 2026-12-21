
import { NextRequest, NextResponse } from "next/server";

import { generateEmbedding } from "@/lib/embeddings";
import { supabase } from "@/lib/supabase";
import { createClient } from "@/lib/supabase/server";
import { connectDB } from "@/lib/db";
import Document from "@/models/Document";

export async function POST(request: NextRequest) {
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

    // 2. Validate input
    const { question, documentId } = await request.json();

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

    if (
      documentId !== undefined &&
      (typeof documentId !== "string" || !documentId.trim())
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid document ID" },
        { status: 400 }
      );
    }

    // 3. Verify document ownership when documentId is supplied
    if (documentId) {
      await connectDB();

      const document = await Document.findOne({
        _id: documentId,
        userId: user.id,
      }).select("_id");

      if (!document) {
        return NextResponse.json(
          { success: false, message: "Document not found" },
          { status: 404 }
        );
      }
    }

    // 4. Generate query embedding
    const queryEmbedding = await generateEmbedding(
      question.trim(),
      "RETRIEVAL_QUERY"
    );

    // 5. Search only the authenticated user's chunks
    const { data: matches, error } = await supabase.rpc(
      "match_document_chunks",
      {
        filter_user_id: user.id,
        query_embedding: queryEmbedding,
        match_threshold: 0.3,
        match_count: 5,
        filter_document_id: documentId || null,
      }
    );

    if (error) throw error;

    // 6. Return results
    return NextResponse.json({
      success: true,
      question: question.trim(),
      totalMatches: matches?.length || 0,
      results: (matches || []).map(
        (match: {
          id: number;
          content: string;
          metadata: Record<string, unknown> | null;
          similarity: number;
        }) => ({
          chunkId: match.id,
          content: match.content,
          metadata: match.metadata,
          similarity: match.similarity,
        })
      ),
    });
  } catch (error) {
    console.error("Semantic search failed:", error);

    return NextResponse.json(
      { success: false, message: "Semantic search failed" },
      { status: 500 }
    );
  }
}
