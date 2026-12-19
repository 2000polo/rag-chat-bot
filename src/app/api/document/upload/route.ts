
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import { extractText } from "@/lib/document-parser";

import { processDocument } from "@/lib/process-document";

// export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No file uploaded" },
        { status: 400 }
      );
    }

    const allowedExtensions = [".pdf", ".docx", ".txt"];

    const extension = file.name
    .slice(file.name.lastIndexOf("."))
    .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
        return NextResponse.json(
            { success: false, message: "Unsupported file type" },
            { status: 400 }
        );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "File must be between 1 byte and 10 MB" },
        { status: 400 }
      );
    }

    const extractedText = await extractText(file);

    console.log("Extracted text:", extractedText);

    if (!extractedText.trim()) {
      return NextResponse.json(
        { success: false, message: "No readable text found in document" },
        { status: 422 }
      );
    }

    await connectDB();

    const document = await Document.create({
        filename: randomUUID(),
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        extractedText: extractedText,
        status: "uploaded",
    });

    const processingResult = await processDocument(
        document._id.toString()
    );

    return NextResponse.json(
        {
          success: true,
          message: "Document uploaded and processed successfully",
          document: {
            id: document._id.toString(),
            originalName: document.originalName,
            size: document.size,
            status: "ready",
            chunkCount: processingResult.totalChunks,
          },
          extractedTextLength: extractedText.length,
          processing: processingResult,
        },
        { status: 201 }
    );
    
  } catch (error) {
    console.error("Document upload failed:", error);

    return NextResponse.json(
      { success: false, message: "Document upload failed" },
      { status: 500 }
    );
  }
}

