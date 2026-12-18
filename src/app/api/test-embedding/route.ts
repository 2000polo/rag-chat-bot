
import { NextResponse } from "next/server";
import { generateEmbedding } from "@/lib/embeddings";

export async function POST() {
  try {
    const text = "React is a JavaScript library for building user interfaces.";

    const embedding = await generateEmbedding(text);

    return NextResponse.json({
      success: true,
      dimensions: embedding.length,
      preview: embedding.slice(0, 5),
    });
  } catch (error) {
    console.error("Embedding generation failed:", error);

    return NextResponse.json(
      { success: false, message: "Embedding generation failed" },
      { status: 500 }
    );
  }
}
