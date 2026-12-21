
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import { extractText } from "@/lib/document-parser";
import { processDocument } from "@/lib/process-document";
import { createClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

function sanitizeFilename(filename: string): string {
  return filename
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

async function validateFileSignature(
  file: File,
  extension: string
): Promise<boolean> {
  const buffer = await file.slice(0, 8).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (extension === ".pdf") {
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }

  if (extension === ".docx") {
    // DOCX files are ZIP archives.
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04
    );
  }

  if (extension === ".txt") {
    // Reject files that appear to contain binary data.
    const fullBuffer = await file.arrayBuffer();
    return !new Uint8Array(fullBuffer).includes(0);
  }

  return false;
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate user
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Read and validate uploaded file
    const formData = await request.formData();
    const uploadedFile = formData.get("file");

    if (!(uploadedFile instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No file uploaded" },
        { status: 400 }
      );
    }

    if (
      uploadedFile.size === 0 ||
      uploadedFile.size > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "File must be between 1 byte and 10 MB",
        },
        { status: 400 }
      );
    }

    const originalName = sanitizeFilename(uploadedFile.name);

    if (!originalName || originalName.length > 255) {
      return NextResponse.json(
        { success: false, message: "Invalid filename" },
        { status: 400 }
      );
    }

    const extension = originalName
      .slice(originalName.lastIndexOf("."))
      .toLowerCase();

    const expectedMimeType = ALLOWED_TYPES[extension];

    if (!expectedMimeType) {
      return NextResponse.json(
        { success: false, message: "Unsupported file type" },
        { status: 400 }
      );
    }

    // Do not trust the MIME type provided by the browser.
    const isValidSignature = await validateFileSignature(
      uploadedFile,
      extension
    );

    if (!isValidSignature) {
      return NextResponse.json(
        {
          success: false,
          message: "File content does not match the selected file type",
        },
        { status: 400 }
      );
    }

    // Use a normalized File for downstream parsing.
    const file = new File([uploadedFile], originalName, {
      type: expectedMimeType,
      lastModified: uploadedFile.lastModified,
    });

    // 3. Extract document text
    const extractedText = await extractText(file);

    if (!extractedText?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "No readable text found in document",
        },
        { status: 422 }
      );
    }

    // 4. Connect to MongoDB and create owned document
    await connectDB();

    const document = await Document.create({
      userId: user.id,
      filename: randomUUID(),
      originalName,
      mimeType: expectedMimeType,
      size: file.size,
      extractedText,
      status: "uploaded",
    });

    // 5. Process document and generate embeddings
    const processingResult = await processDocument(
      document._id.toString(),
      user.id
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
      {
        success: false,
        message: "Document upload failed",
      },
      { status: 500 }
    );
  }
}
