
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { generateEmbedding } from "@/lib/embeddings";
import { generateAnswer } from "@/lib/generate-answer";
import { supabase } from "@/lib/supabase";
import { createClient } from "@/lib/supabase/server";

import Chat from "@/models/Chat";
import Document from "@/models/Document";
import { connectDB } from "@/lib/db";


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

    // 2. Validate request
    const body = await request.json();
    const { question, documentId } = body;

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Question is required" },
        { status: 400 }
      );
    }

    if (
      !documentId ||
      !mongoose.Types.ObjectId.isValid(documentId)
    ) {
      return NextResponse.json(
        { success: false, message: "Valid document ID is required" },
        { status: 400 }
      );
    }

    const trimmedQuestion = question.trim();

    // 3. Verify document ownership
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

    // 4. Generate query embedding
    const queryEmbedding = await generateEmbedding(
      trimmedQuestion
    );

    // 5. Hybrid retrieval
    const { data: matches, error: searchError } =
      await supabase.rpc(
        "hybrid_search_document_chunks",
        {
          filter_user_id: user.id,
          query_embedding: queryEmbedding,
          query_text: trimmedQuestion,
          filter_document_id: documentId,
          match_threshold: 0.0,
          semantic_match_count: 20,
          keyword_match_count: 20,
          match_count: 8,
        }
      );

    if (searchError) {
      console.error("Hybrid document search error:", searchError);

      return NextResponse.json(
        {
          success: false,
          message: "Failed to search document",
        },
        { status: 500 }
      );
    }

    // 6. Handle empty results
    if (!matches || matches.length === 0) {
      return NextResponse.json({
        success: true,
        question: trimmedQuestion,
        answer:
          "I couldn't find relevant information in this document to answer your question.",
        sources: [],
      });
    }

    // 7. Build clean context
    const validMatches = matches.filter(
      (match: { content?: string }) =>
        typeof match.content === "string" &&
        match.content.trim().length > 0
    );

    if (validMatches.length === 0) {
      return NextResponse.json({
        success: true,
        question: trimmedQuestion,
        answer:
          "I couldn't find relevant information in this document to answer your question.",
        sources: [],
      });
    }

    const context = validMatches
      .map(
        (match: { content: string }) =>
          match.content.trim()
      )
      .join("\n\n");

    // 8. Generate answer
    const answer = await generateAnswer({
      question: trimmedQuestion,
      context,
    });

    // 9. Return source information
    const sources = validMatches.map(
      (match: {
        id: number;
        content: string;
        similarity: number;
        semantic_rank?: number | null;
        keyword_rank?: number | null;
        fused_score?: number;
        metadata?: Record<string, unknown>;
      }) => ({
        id: match.id,
        content: match.content,
        similarity: match.similarity,
        metadata: match.metadata,
        retrieval: {
          semanticRank: match.semantic_rank ?? null,
          keywordRank: match.keyword_rank ?? null,
          fusedScore: match.fused_score ?? 0,
        },
      })
    );

    return NextResponse.json({
      success: true,
      question: trimmedQuestion,
      answer,
      sources,
    });
  } catch (error) {
    console.error("Chat API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to generate chat response",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate the user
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

    // 2. Read optional document filter
    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get("documentId");

    if (documentId && !mongoose.Types.ObjectId.isValid(documentId)) {
      return NextResponse.json(
        { success: false, message: "Invalid document ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // 3. Find documents owned by the authenticated user
    const documentFilter: {
      userId: string;
      _id?: string;
    } = {
      userId: user.id,
    };

    if (documentId) {
      documentFilter._id = documentId;
    }

    const ownedDocuments = await Document.find(documentFilter)
      .select("_id")
      .lean();

    const ownedDocumentIds = ownedDocuments.map((doc) => doc._id);

    // 4. Retrieve chats only from owned documents
    const chats = await Chat.find({
      documentId: { $in: ownedDocumentIds },
    })
      .populate({
        path: "documentId",
        select: "originalName",
      })
      .sort({ updatedAt: -1 })
      .lean();

    // 5. Format response
    const formattedChats = chats.map((chat: any) => ({
      id: chat._id.toString(),
      title: chat.title,
      documentId: chat.documentId?._id?.toString() ?? chat.documentId?.toString(),
      documentName: chat.documentId?.originalName ?? "Unknown document",
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      chats: formattedChats,
    });
  } catch (error) {
    console.error("Get chats API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
