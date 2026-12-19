
import { NextRequest, NextResponse } from "next/server";
import { generateEmbedding } from "@/lib/embeddings";
import { generateAnswer } from "@/lib/generate-answer";
import { supabase } from "@/lib/supabase";

import mongoose from "mongoose";
import Chat from "@/models/Chat";
import { connectDB } from "@/lib/db";

import "@/models/Document";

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

export async function GET(request: NextRequest) {
    try {
        const documentId =
            request.nextUrl.searchParams.get("documentId");
    
        // Validate document ID only when supplied
        if (
            documentId &&
            !mongoose.Types.ObjectId.isValid(documentId)
        ) {
            return NextResponse.json(
            {
                success: false,
                message: "Invalid document ID",
            },
            { status: 400 }
            );
        }
    
        await connectDB();
    
        // Optional document filter
        const filter = documentId
            ? { documentId }
            : {};
    
        // Fetch conversations and their document details
        const chats = await Chat.find(filter)
            .populate({
                path: "documentId",
                select: "originalName",
            })
            .sort({ updatedAt: -1, _id: -1 })
            .lean();
    
        const formattedChats = chats.map((chat) => {
            const document = chat.documentId as unknown as {
            _id: mongoose.Types.ObjectId;
            originalName: string;
            } | null;
    
            return {
                id: chat._id.toString(),
                title: chat.title,
                documentId: document?._id.toString() ?? "",
                documentName:
                    document?.originalName ?? "Unknown document",
                createdAt: chat.createdAt,
                updatedAt: chat.updatedAt,
            };
        });
    
        return NextResponse.json({
            success: true,
            totalChats: formattedChats.length,
            chats: formattedChats,
        });
    } catch (error) {
        console.error("Chat history fetching failed:", error);
    
        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch chat history",
            },
            { status: 500 }
        );
    }
}
  