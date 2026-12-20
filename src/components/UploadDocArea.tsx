import { FileText, Loader2, Plus, Search, Sparkles, Upload } from 'lucide-react';
import React, { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface UploadedDocument {
    id: string;
    originalName: string;
    mimeType: string;
    size: number;
    status: string;
    chunkCount: number;
    createdAt: string;
}

interface UploadAreaProps {
    setDocuments: Dispatch<SetStateAction<UploadedDocument[]>>;
    setIsLoadingDocuments: Dispatch<SetStateAction<boolean>>;
}

const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt"];

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const UploadDocArea = ({
    setIsLoadingDocuments, 
    setDocuments
}:UploadAreaProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isUploading, setIsUploading] = useState(false);
    const [uploadedDocument, setUploadedDocument] = useState<UploadedDocument | null>(null);

    const [isDragging, setIsDragging] = useState(false);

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

        toast.success("Document uploaded and processed successfully", {
            description: `${file.name} is ready to chat with.`,
        }); 
        } catch (error) {
        console.error("Upload error:", error);

        toast.error("Upload failed", {
            description:
            error instanceof Error
                ? error.message
                : "Something went wrong.",
        });
        await fetchDocuments();
        } finally {
        setIsUploading(false);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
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

    useEffect(() => {
        fetchDocuments();
    }, []);

    return (
        <section className="
            cyber-pattern
          ">

            <header className="py-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
                  <span>Workspace</span>
                  <span>/</span>
                  <span className="text-violet-400">Overview</span>
                </div>

                <h1 className="text-3xl font-semibold tracking-tight text-white">
                  Welcome to DocTalk AI
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  Your personal knowledge workspace. Upload documents,
                  ask questions and discover insights from your files.
                </p>
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}
                {isUploading ? "Processing..." : "Upload document"}
              </button>
            </header>

            <div className="max-w-3xl mx-auto pb-16">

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
                    ? "Uploading and processing your document..."
                    : "Upload your document"
                  }
                </h3>

                <p className="text-sm text-zinc-500 mb-5">
                  {isUploading
                    ? "Extracting text, creating chunks and generating embeddings. Please wait."
                    : "Drag and drop your file here, or browse"
                  }
                </p>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="bg-violet-600 hover:bg-violet-500 px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {isUploading ? "Processing document..." : "Choose a file"}
                </button>

                <p className="text-xs text-zinc-600 mt-4">
                  Maximum file size: 10 MB
                </p>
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
        </section>
    );
}

export default UploadDocArea;
