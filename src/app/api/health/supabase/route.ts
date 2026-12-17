
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { error } = await supabase
      .from("document_chunks")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: "Supabase connected successfully",
      vectorStore: "document_chunks",
    });
  } catch (error) {
    console.error("Supabase connection failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Supabase connection failed",
      },
      { status: 500 }
    );
  }
}
