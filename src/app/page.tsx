
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Upload,
  Sparkles,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface UploadedDocument {
  id: string;
  originalName: string;
  size: number;
  status: string;
}

interface UploadedDocument {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: string;
  chunkCount: number;
  createdAt: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedDocument, setUploadedDocument] = useState<UploadedDocument | null>(null);

  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);

  // function to upload a file
  const uploadFile = async (file?: File) => {
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error("Unsupported file format", {
        description: "Please select a PDF, DOCX or TXT file.",
      });
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      toast.error("Invalid file size", {
        description: "File must be between 1 byte and 10 MB.",
      });
      return;
    }

    setIsUploading(true);
    setUploadedDocument(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/document/upload", {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      console.log("Upload API status:", response.status);
      console.log("Upload API response:", result);

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || `Upload failed (${response.status})`
        );
      }
      setUploadedDocument(result.document);

      await fetchDocuments();

      toast.success("Document uploaded successfully", {
        description: `${file.name} is ready for processing.`,
      });
    } catch (error) {
      console.error("Upload error:", error);

      toast.error("Upload failed", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      });
    } finally {
      setIsUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };


  // function to fetch documents
  const fetchDocuments = async () => {
    try {
      setIsLoadingDocuments(true);
  
      const response = await fetch("/api/document");
      const result = await response.json();
  
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch documents");
      }
  
      setDocuments(result.documents);
    } catch (error) {
      console.error("Document fetching error:", error);
      toast.error("Unable to load documents");
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    uploadFile(event.target.files?.[0]);
  };

  const handleDrop = (
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    setIsDragging(false);

    uploadFile(event.dataTransfer.files?.[0]);
  };

  const formatFileSize = (bytes: number) => {
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  return (
    <main className="min-h-screen bg-[#09090b] text-white flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-zinc-800 p-5 flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-violet-600 p-2 rounded-xl">
            <BrainCircuit size={22} />
          </div>
          <span className="text-xl font-semibold">
            DocTalk AI
          </span>
        </div>

        <button className="flex items-center gap-3 bg-violet-600 hover:bg-violet-500 rounded-lg p-3 text-sm font-medium">
          <Plus size={18} />
          New conversation
        </button>

        <nav className="mt-8 space-y-2 text-sm">
          <p className="text-zinc-500 mb-3 uppercase text-xs">
            Workspace
          </p>

          <a className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800">
            <FileText size={18} />
            Documents
          </a>

          <a className="flex items-center gap-3 p-3 rounded-lg text-zinc-400 hover:bg-zinc-800">
            <MessageSquare size={18} />
            Conversations
          </a>
        </nav>

        <div className="mt-auto">
          <button className="flex items-center gap-3 p-3 text-zinc-400 text-sm">
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      {/* Main content */}
      <section className="flex-1 p-6 md:p-10">
        <header className="flex justify-between items-center mb-12">
          <div>
            <p className="text-sm text-zinc-400">
              Workspace / Documents
            </p>
            <h1 className="text-2xl font-semibold mt-2">
              Your documents
            </h1>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-2 bg-white text-black px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-zinc-200 disabled:opacity-50"
          >
            <Plus size={17} />
            Upload document
          </button>
        </header>

        <div className="max-w-3xl mx-auto mt-16">
          {/* Welcome section */}
          <div className="text-center mb-10">
            <div className="inline-flex p-4 rounded-2xl bg-violet-500/10 text-violet-400 mb-5">
              <Sparkles size={32} />
            </div>

            <h2 className="text-3xl font-semibold mb-3">
              Chat with your documents
            </h2>

            <p className="text-zinc-400 leading-relaxed">
              Upload your documents and let AI help you
              understand, explore and find information
              within them.
            </p>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Upload area */}
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border border-dashed rounded-2xl p-10 text-center bg-zinc-900/50 transition-colors ${
              isDragging
                ? "border-violet-500 bg-violet-500/10"
                : "border-zinc-700 hover:border-violet-500"
            }`}
          >
            <div className="inline-flex p-4 bg-zinc-800 rounded-xl mb-4">
              {isUploading ? (
                <Loader2
                  size={26}
                  className="text-violet-400 animate-spin"
                />
              ) : (
                <Upload
                  size={26}
                  className="text-violet-400"
                />
              )}
            </div>

            <h3 className="font-medium mb-2">
              {isUploading
                ? "Uploading your document..."
                : "Upload your document"}
            </h3>

            <p className="text-sm text-zinc-500 mb-5">
              {isUploading
                ? "Please wait while we process your file."
                : "Drag and drop your file here, or browse"}
            </p>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="bg-violet-600 hover:bg-violet-500 px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {isUploading ? "Uploading..." : "Choose a file"}
            </button>

            <p className="text-xs text-zinc-600 mt-4">
              Maximum file size: 10 MB
            </p>
          </div>

          {/* Uploaded document */}
          {/* Document list */}
          <div className="mt-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">
                Your documents
              </h3>

              <span className="text-xs text-zinc-500">
                {documents.length} documents
              </span>
            </div>

            {isLoadingDocuments ? (
              <p className="text-sm text-zinc-500">
                Loading documents...
              </p>
            ) : documents.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No documents uploaded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((document) => (
                  <div
                    key={document.id}
                    className="flex items-center gap-4 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50"
                  >
                    <FileText className="text-violet-400" size={24} />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {document.originalName}
                      </p>

                      <p className="text-xs text-zinc-500 mt-1">
                        {(document.size / 1024).toFixed(1)} KB
                      </p>
                    </div>

                    <span className="text-xs text-emerald-400 capitalize">
                      {document.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Supported formats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            {["PDF", "DOCX", "TXT"].map((format) => (
              <div
                key={format}
                className="border border-zinc-800 rounded-xl p-4 text-center"
              >
                <FileText
                  size={22}
                  className="mx-auto mb-2 text-zinc-500"
                />
                <span className="text-sm text-zinc-400">
                  {format}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <p className="text-xs text-zinc-600 flex items-center gap-2">
              <Search size={14} />
              Your documents will be searchable using AI
            </p>
          </div>
        </div>

        <footer className="mt-20 border-t border-zinc-800 pt-6 flex justify-between text-xs text-zinc-600">
          <span>
            DocTalk AI · Your personal knowledge assistant
          </span>
          <span className="flex items-center gap-1">
            Powered by AI <ArrowUpRight size={13} />
          </span>
        </footer>
      </section>
    </main>
  );
}
