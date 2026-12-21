import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import { splitText } from "@/lib/chunk-text";
import { generateEmbedding } from "@/lib/embeddings";
import { supabase } from "@/lib/supabase";

const CHUNK_BATCH_SIZE = 100;
const EMBEDDING_BATCH_SIZE = 5;

export async function processDocument(
  documentId: string,
  userId: string
) {
  await connectDB();

  // Verify document ownership
  const document = await Document.findOne({
    _id: documentId,
    userId,
  });

  if (!document) {
    throw new Error("Document not found");
  }

  document.status = "processing";
  await document.save();

  try {
    const extractedText = document.extractedText?.trim();

    if (!extractedText) {
      throw new Error("Document has no extracted text");
    }

    // Split text into chunks
    const chunks = await splitText(extractedText);

    if (chunks.length === 0) {
      throw new Error("No chunks generated from document");
    }

    // Remove previous chunks belonging to this user and document
    const { error: deleteError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("user_id", userId);

    if (deleteError) throw deleteError;

    // Prepare chunk records
    const chunkRecords = chunks.map((chunk) => ({
      document_id: documentId,
      user_id: userId,
      content: chunk.content,
      metadata: {
        chunkIndex: chunk.index,
        startIndex: chunk.startIndex,
      },
    }));

    // Insert chunks in batches
    for (
      let i = 0;
      i < chunkRecords.length;
      i += CHUNK_BATCH_SIZE
    ) {
      const batch = chunkRecords.slice(
        i,
        i + CHUNK_BATCH_SIZE
      );

      const { error } = await supabase
        .from("document_chunks")
        .insert(batch);

      if (error) throw error;
    }

    // Fetch inserted chunks
    const { data: storedChunks, error: fetchError } =
      await supabase
        .from("document_chunks")
        .select("id, content")
        .eq("document_id", documentId)
        .eq("user_id", userId)
        .order("id", { ascending: true });

    if (fetchError) throw fetchError;

    if (
      !storedChunks ||
      storedChunks.length !== chunks.length
    ) {
      throw new Error("Stored chunk count does not match");
    }

    // Generate embeddings in batches
    let processedChunks = 0;

    for (
      let i = 0;
      i < storedChunks.length;
      i += EMBEDDING_BATCH_SIZE
    ) {
      const batch = storedChunks.slice(
        i,
        i + EMBEDDING_BATCH_SIZE
      );

      const results = await Promise.allSettled(
        batch.map(async (chunk) => {
          const embedding = await generateEmbedding(
            chunk.content,
            "RETRIEVAL_DOCUMENT"
          );

          const { error } = await supabase
            .from("document_chunks")
            .update({ embedding })
            .eq("id", chunk.id)
            .eq("document_id", documentId)
            .eq("user_id", userId);

          if (error) throw error;
        })
      );

      const failedResult = results.find(
        (result) => result.status === "rejected"
      );

      if (failedResult?.status === "rejected") {
        throw failedResult.reason;
      }

      processedChunks += batch.length;
    }

    // Mark document ready
    document.chunkCount = chunks.length;
    document.status = "ready";
    await document.save();

    return {
      success: true,
      totalChunks: chunks.length,
      processedChunks,
    };
  } catch (error) {
    console.error("Document processing failed:", error);

    // Clean up incomplete chunks
    const { error: cleanupError } = await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("user_id", userId);

    if (cleanupError) {
      console.error("Chunk cleanup failed:", cleanupError);
    }

    document.chunkCount = 0;
    document.status = "failed";
    await document.save();

    throw error;
  }
}